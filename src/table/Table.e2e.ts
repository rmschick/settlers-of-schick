import { expect, test, type Page } from '@playwright/test'
import { newGame } from '../game/game'
import type { Face, Game, Roll } from '../game/types'

const KEY = 'settlers-of-schick'

/** The game in the browser's storage. */
const savedGame = (page: Page): Promise<Game> =>
  page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? 'null') as Game, KEY)

/** Opens the app on a given game. */
async function openWith(page: Page, game: Game) {
  await page.goto('/')
  await page.evaluate(([key, value]) => localStorage.setItem(key, value), [KEY, JSON.stringify(game)] as const)
  await page.reload()
}

/** A game with these rolls behind it, and the next roll already decided. */
const gameWith = (history: Roll[], [yellow, red, face]: Roll): Game => ({
  ...newGame(),
  deck: [[yellow, red]],
  shipBag: [face],
  history,
})

const rolls = (faces: Face[]): Roll[] => faces.map((face, i) => [1 + (i % 6), 4, face])
const ships = (count: number) => rolls(Array.from({ length: count }, () => 'ship' as const))

const rollButton = (page: Page) => page.getByRole('button', { name: 'Roll', exact: true })
const headline = (page: Page) => page.getByRole('heading', { level: 2 })
const stops = (page: Page) => page.getByRole('group', { name: /Earlier rolls/ }).getByRole('img')

/** Checks that the dice and total on screen are this roll. */
async function expectDice(page: Page, [yellow, red]: Roll) {
  await expect(page.getByRole('img', { name: `Red die: ${red}` })).toBeVisible()
  await expect(page.getByRole('img', { name: `Yellow die: ${yellow}` })).toBeVisible()
  await expect(page.locator('.total')).toHaveText(String(yellow + red))
}

test('opens on a fresh game', async ({ page }) => {
  await page.goto('/')
  await expect(headline(page)).toHaveText('Ready to roll')
  await expect(page.getByText('Barbarians land in 7 more ships')).toBeVisible()
  await expect(stops(page)).toHaveCount(0)
})

test('acceptance 5: refreshing during the animation shows the saved result', async ({ page }) => {
  await page.goto('/')
  for (let count = 1; count <= 3; count++) {
    await rollButton(page).click()
    await expect(headline(page)).toHaveText('Rolling')
    const saved = await savedGame(page)
    expect(saved.history).toHaveLength(count)
    // Proves the refresh really lands in the middle of the animation.
    expect(await headline(page).textContent()).toBe('Rolling')
    await page.reload()
    await expect(headline(page)).not.toHaveText(/Rolling|Ready/)
    await expectDice(page, saved.history.at(-1) as Roll)
    await expect(stops(page)).toHaveCount(count - 1)
    expect(await savedGame(page)).toEqual(saved)
  }
})

test('clicking Roll twice only rolls once', async ({ page }) => {
  await page.goto('/')
  await rollButton(page).dblclick()
  await expect(headline(page)).not.toHaveText(/Rolling|Ready/)
  expect((await savedGame(page)).history).toHaveLength(1)
})

test('undo then roll brings back the same dice', async ({ page }) => {
  await openWith(page, gameWith(ships(2), [5, 3, 'politics']))
  await rollButton(page).click()
  await expect(headline(page)).toHaveText('Blue, red 3, yellow 5')
  await expect(page.getByRole('img', { name: 'Ship die: Blue gate' })).toBeVisible()
  await expect(stops(page)).toHaveCount(2)
  const rolled = await savedGame(page)

  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(headline(page)).toHaveText('The ship advances')
  await expect(stops(page)).toHaveCount(1)
  await rollButton(page).click()
  await expect(headline(page)).toHaveText('Blue, red 3, yellow 5')
  expect(await savedGame(page)).toEqual(rolled)
})

test('the seventh ship lands, stays after a refresh, and leaves on the next roll', async ({ page }) => {
  await openWith(page, { ...gameWith(ships(6), [5, 3, 'ship']), deck: [[4, 4], [5, 3]], shipBag: ['trade', 'ship'] })
  await expect(page.locator('.ships-left')).toHaveText('Barbarians land in 1 more ship')
  await rollButton(page).click()
  await expect(headline(page)).toHaveText('The barbarians attack')
  await expect(page.getByRole('img', { name: 'The barbarians have landed' })).toBeVisible()
  await page.reload()
  await expect(headline(page)).toHaveText('The barbarians attack')
  await rollButton(page).click()
  await expect(headline(page)).toHaveText('Yellow, red 4, yellow 4')
  await expect(page.locator('.ships-left')).toHaveText('Barbarians land in 7 more ships')
})

test('announces the result once the dice settle', async ({ page }) => {
  await openWith(page, gameWith([], [3, 4, 'science']))
  await rollButton(page).click()
  await expect(page.getByRole('status')).toHaveText('')
  await expect(page.getByRole('status')).toHaveText(
    'Total 7. Green, red 4, yellow 3. Take a progress card if you have Science level 3 or higher. The robber stays put until the first attack.',
  )
})

test.describe('history track', () => {
  const position = (page: Page) => page.locator('.strip').evaluate((el) => Math.round(el.scrollLeft))

  test('shows the roll before the current one at the right end', async ({ page }) => {
    await openWith(page, { ...newGame(), history: [[2, 3, 'trade'], [6, 5, 'ship'], [1, 4, 'science']] })
    const [older, newer] = [stops(page).nth(1), stops(page).nth(0)]
    await expect(stops(page)).toHaveCount(2)
    await expect(newer).toHaveAccessibleName('Black ship, red 5, yellow 6')
    await expect(older).toHaveAccessibleName('Yellow gate, red 3, yellow 2')
    expect((await newer.boundingBox())?.x).toBeGreaterThan((await older.boundingBox())?.x ?? Infinity)
  })

  test('scrolls by button, wheel and keyboard, and returns when a roll joins', async ({ page }) => {
    await openWith(page, gameWith(rolls(Array.from({ length: 30 }, () => 'trade' as const)), [5, 3, 'politics']))
    expect(await position(page)).toBe(0)

    await page.getByRole('button', { name: 'Scroll to older rolls' }).click()
    await expect.poll(() => position(page)).toBeLessThan(-500)
    await page.getByRole('button', { name: 'Scroll to newer rolls' }).click()
    await expect.poll(() => position(page)).toBe(0)

    await page.locator('.strip').hover()
    await page.mouse.wheel(0, -300)
    await expect.poll(() => position(page)).toBe(-300)
    await page.mouse.wheel(0, 300)
    await expect.poll(() => position(page)).toBe(0)

    await page.locator('.strip').focus()
    await page.keyboard.press('ArrowLeft')
    await expect.poll(() => position(page)).toBeLessThan(0)

    await rollButton(page).click()
    await expect(stops(page)).toHaveCount(30)
    await expect.poll(() => position(page)).toBe(0)
  })
})

test('with reduced motion the dice settle at once', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await openWith(page, gameWith([], [5, 3, 'politics']))
  await rollButton(page).click()
  expect(await headline(page).textContent()).toBe('Blue, red 3, yellow 5')
})

test('keeps playing when storage is blocked', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get: () => {
        throw new Error('blocked')
      },
    })
  })
  await page.goto('/')
  await rollButton(page).click()
  await expect(headline(page)).not.toHaveText(/Rolling|Ready/)
  await rollButton(page).click()
  await expect(stops(page)).toHaveCount(1)
})

test('fits a laptop and a phone', async ({ page }) => {
  await openWith(page, { ...newGame(), history: ships(20) })
  await expect(rollButton(page)).toBeInViewport({ ratio: 1 })
  await page.setViewportSize({ width: 390, height: 844 })
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390)
  await expect(rollButton(page)).toBeInViewport({ ratio: 1 })
})
