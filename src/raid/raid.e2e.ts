import { expect, test, type Page } from '@playwright/test'
import { gameWith, openWith, rollButton, savedGame, ships, tabKey } from '../e2e-helpers'
import type { Game } from '../game/types'
import { listen, loudness, notes } from '../sound/e2e-listen'

/** One ship away from an attack. The roll after that is a gate. */
const SIX_SHIPS: Game = { ...gameWith(ships(6), [5, 3, 'ship']), deck: [[4, 4], [5, 3]], shipBag: ['trade', 'ship'] }

const raid = (page: Page) => page.getByRole('dialog', { name: 'The barbarians attack' })
const skip = (page: Page) => page.getByRole('button', { name: 'Skip' })
const replay = (page: Page) => page.getByRole('button', { name: 'Watch the raid again' })

/** The landed ship, the burning town and the replay button, with no raid in the way. */
async function expectBurningTown(page: Page) {
  await expect(raid(page)).toHaveCount(0)
  await expect(page.getByRole('img', { name: 'The barbarians have landed' })).toBeVisible()
  await expect(page.locator('.map-ship [style*="flick"]')).toHaveCount(5)
  await expect(replay(page)).toBeVisible()
}

/** Rolls the seventh ship and waits for the raid. */
async function rollAttack(page: Page) {
  await rollButton(page).click()
  await expect(raid(page)).toBeVisible()
}

/** Collects crashes, unhandled rejections and console errors. */
function watchErrors(page: Page): string[] {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })
  return errors
}

test('acceptance 6: the seventh ship opens the raid, and Skip leaves the town burning', async ({ page }) => {
  await openWith(page, SIX_SHIPS)
  await expect(replay(page)).toHaveCount(0)
  await rollAttack(page)
  await skip(page).click()
  await expectBurningTown(page)

  // The next roll starts a new voyage.
  await rollButton(page).click()
  await expect(page.getByText('Barbarians land in 7 more ships')).toBeVisible()
  await expect(replay(page)).toHaveCount(0)
})

test('acceptance 6: the raid closes by itself after 10.5 seconds', async ({ page }) => {
  await openWith(page, SIX_SHIPS)
  await rollAttack(page)
  const opened = Date.now()
  await expect(page.locator('.raid-run')).toHaveCount(0, { timeout: 15_000 })
  expect(Date.now() - opened).toBeGreaterThan(9_500)
  expect(Date.now() - opened).toBeLessThan(12_000)
  await expectBurningTown(page)
})

test('the raid takes focus, Escape skips it, and focus goes back', async ({ page, browserName }) => {
  await openWith(page, SIX_SHIPS)
  await rollButton(page).focus()
  await page.keyboard.press('Enter')
  await expect(raid(page)).toBeFocused()
  await page.keyboard.press('Escape')
  await expectBurningTown(page)
  await expect(rollButton(page)).toBeFocused()

  await replay(page).focus()
  await page.keyboard.press('Enter')
  await expect(raid(page)).toBeFocused()
  await page.keyboard.press(tabKey(browserName))
  await expect(skip(page)).toBeFocused()
  await page.keyboard.press('Enter')
  await expectBurningTown(page)
  await expect(replay(page)).toBeFocused()
})

test('Roll cannot be reached behind the raid', async ({ page, browserName }) => {
  await openWith(page, SIX_SHIPS)
  const box = await rollButton(page).boundingBox()
  if (!box) throw new Error('Roll is not on screen')
  await rollButton(page).focus()
  await page.keyboard.press('Enter')
  await expect(raid(page)).toBeVisible()

  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2)
  await page.keyboard.press('Enter')
  await page.keyboard.press('Space')
  for (let i = 0; i < 6; i++) {
    await page.keyboard.press(tabKey(browserName))
    expect(await page.evaluate(() => document.activeElement?.closest('.app'))).toBeNull()
  }
  // Even a click sent straight to the button does nothing.
  await page.locator('.button-roll').evaluate((button: HTMLElement) => button.click())
  await expect(raid(page)).toBeVisible()
  await page.waitForTimeout(1200)
  expect((await savedGame(page)).history).toHaveLength(7)
})

test('no raid or sound starts on the New game screen', async ({ page }) => {
  await listen(page)
  await openWith(page, SIX_SHIPS)
  await rollButton(page).click()
  await page.getByRole('button', { name: 'New game', exact: true }).click()
  const played = await notes(page)
  // Longer than the rest of the dice animation, plus the fade.
  await page.waitForTimeout(1500)
  await expect(raid(page)).toHaveCount(0)
  expect(await notes(page)).toBe(played)
  expect(await loudness(page)).toBeLessThan(0.001)

  await page.getByRole('button', { name: 'Table', exact: true }).click()
  await expectBurningTown(page)
  expect(await notes(page)).toBe(played)
  await replay(page).click()
  await expect(raid(page)).toBeVisible()
})

test('undo does not replay the raid, but rolling again does', async ({ page }) => {
  await listen(page)
  await openWith(page, SIX_SHIPS)
  await rollAttack(page)
  await skip(page).click()
  await expectBurningTown(page)
  const played = await notes(page)

  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(page.getByText('Barbarians land in 1 more ship')).toBeVisible()
  await page.waitForTimeout(300)
  await expect(raid(page)).toHaveCount(0)
  expect(await notes(page)).toBe(played)

  await rollAttack(page)
})

test('undoing the roll after an attack does not replay the raid', async ({ page }) => {
  await openWith(page, { ...gameWith([...ships(7), [4, 4, 'trade']], [5, 3, 'ship']) })
  await page.getByRole('button', { name: 'Undo' }).click()
  await expectBurningTown(page)
})

test('refreshing after an attack does not replay the raid', async ({ page }) => {
  await listen(page)
  await openWith(page, SIX_SHIPS)
  await rollAttack(page)
  await page.reload()
  await expectBurningTown(page)
  await page.waitForTimeout(300)
  await expect(raid(page)).toHaveCount(0)
  expect(await notes(page)).toBe(0)
})

test('with reduced motion the raid is heard and announced, but not shown', async ({ page }) => {
  await listen(page)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await openWith(page, SIX_SHIPS)
  await rollButton(page).click()
  await expectBurningTown(page)
  await expect(page.getByRole('status')).toHaveText(/^Total 8\. The barbarians attack\./)
  await expect.poll(() => loudness(page)).toBeGreaterThan(0.01)
})

/** Ways a browser can fail to give the app any sound. */
const NO_AUDIO: Record<string, () => void> = {
  'has no audio': () => Reflect.deleteProperty(window, 'AudioContext'),
  'refuses to create audio': () => {
    window.AudioContext = class {
      constructor() {
        throw new Error('No audio device')
      }
    } as unknown as typeof AudioContext
  },
  'keeps audio blocked': () => {
    Object.defineProperty(AudioContext.prototype, 'state', { get: () => 'suspended' })
    AudioContext.prototype.resume = () => Promise.reject(new Error('Not allowed'))
  },
}
for (const [name, breakAudio] of Object.entries(NO_AUDIO)) {
  test(`the raid still plays when the browser ${name}`, async ({ page }) => {
    const errors = watchErrors(page)
    await page.addInitScript(breakAudio)
    await openWith(page, SIX_SHIPS)
    await rollAttack(page)
    // Past the crash, where most of the sound is.
    await page.waitForTimeout(3500)
    await expect(raid(page)).toBeVisible()
    await skip(page).click()
    await expectBurningTown(page)
    await rollButton(page).click()
    await expect(page.getByText('Barbarians land in 7 more ships')).toBeVisible()
    expect(errors).toEqual([])
  })
}
