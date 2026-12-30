import { expect, test, type Page } from '@playwright/test'
import { newGame } from '../game/game'
import type { Game } from '../game/types'
import { openWith, rollButton, savedGame, tabKey } from '../e2e-helpers'

const PLAYED: Game = { ...newGame(), history: [[5, 3, 'politics'], [2, 2, 'ship'], [6, 1, 'trade']] }

const openScreen = (page: Page) => page.getByRole('button', { name: 'New game', exact: true }).click()
const tile = (page: Page, num: number) => page.getByRole('button', { name: new RegExp(`^${num}, `) })
const startButton = (page: Page) => page.getByRole('button', { name: 'Start new game' })
const shipOption = (page: Page) => page.getByRole('checkbox', { name: /Even out the ship die/ })

test('shows which numbers are in play', async ({ page }) => {
  await openWith(page, newGame())
  await openScreen(page)
  for (const num of [3, 4, 5, 6, 8, 9, 10, 11]) await expect(tile(page, num)).toHaveAccessibleName(`${num}, in play`)
  for (const num of [2, 12]) await expect(tile(page, num)).toHaveAccessibleName(`${num}, out of play`)
  await expect(shipOption(page)).not.toBeChecked()
})

test('acceptance 8: 7 cannot be turned off', async ({ page }) => {
  await openWith(page, newGame())
  await openScreen(page)
  await expect(tile(page, 7)).toBeDisabled()
  await expect(tile(page, 7)).toHaveAccessibleName('7, always in play')
  await tile(page, 7).click({ force: true })
  await expect(tile(page, 7)).toHaveAttribute('aria-pressed', 'true')

  // Even with everything else off, 7 is still there.
  for (const num of [3, 4, 5, 6, 8, 9, 10, 11]) await tile(page, num).click()
  await startButton(page).click()
  expect((await savedGame(page)).nums).toEqual([7])
  await rollButton(page).click()
  await expect(page.getByRole('status')).toHaveText(/^Total 7\./)
})

test('starts over with the chosen numbers and ship die', async ({ page }) => {
  await openWith(page, PLAYED)
  await openScreen(page)
  await tile(page, 2).click()
  await tile(page, 11).click()
  await shipOption(page).check()
  await startButton(page).click()

  await expect(page.getByRole('heading', { name: 'Ready to roll' })).toBeFocused()
  await expect(page.locator('.stop')).toHaveCount(0)
  await expect(page.getByText('Barbarians land in 7 more ships')).toBeVisible()
  const fresh = { ...newGame([2, 3, 4, 5, 6, 7, 8, 9, 10], true) }
  expect(await savedGame(page)).toEqual(fresh)

  // The next visit starts from these choices.
  await page.reload()
  await openScreen(page)
  await expect(tile(page, 2)).toHaveAccessibleName('2, in play')
  await expect(tile(page, 11)).toHaveAccessibleName('11, out of play')
  await expect(shipOption(page)).toBeChecked()
})

test('leaving without starting keeps the current game', async ({ page }) => {
  await openWith(page, PLAYED)
  await openScreen(page)
  await tile(page, 4).click()
  await page.getByRole('button', { name: 'Table', exact: true }).click()
  await expect(page.getByRole('heading', { level: 2 })).toHaveText('Yellow, red 1, yellow 6')
  expect(await savedGame(page)).toEqual(PLAYED)
})

test('a roll still tumbling does not land in the new game', async ({ page }) => {
  await openWith(page, PLAYED)
  await rollButton(page).click()
  await openScreen(page)
  await startButton(page).click()
  // Longer than the rest of the dice animation.
  await page.waitForTimeout(1200)
  await expect(page.getByRole('heading', { level: 2 })).toHaveText('Ready to roll')
  expect(await savedGame(page)).toEqual(newGame())
})

test('works by keyboard alone', async ({ page, browserName }) => {
  await openWith(page, newGame())
  await openScreen(page)
  // Past the sound switch, then onto the first tile.
  await page.keyboard.press(tabKey(browserName))
  await page.keyboard.press(tabKey(browserName))
  await expect(tile(page, 3)).toBeFocused()
  await page.keyboard.press('Space')
  await expect(tile(page, 3)).toHaveAccessibleName('3, out of play')
  await shipOption(page).focus()
  await page.keyboard.press('Space')
  await page.keyboard.press(tabKey(browserName))
  await expect(startButton(page)).toBeFocused()
  await page.keyboard.press('Enter')
  const { nums, evenShip, history } = await savedGame(page)
  expect({ nums, evenShip, history }).toEqual({ nums: [4, 5, 6, 7, 8, 9, 10, 11], evenShip: true, history: [] })
})

for (const [width, height] of [[1280, 585], [1366, 650], [1536, 730], [1280, 720], [1920, 950], [1920, 1080]] as const) {
  test(`fits at ${width} x ${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await openWith(page, newGame())
    await openScreen(page)
    await expect(startButton(page)).toBeInViewport({ ratio: 1 })
    expect(await page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight)).toBe(0)
  })
}

test('fits a phone without sideways scrolling', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await openWith(page, newGame())
  await openScreen(page)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390)
  await expect(startButton(page)).toBeInViewport({ ratio: 1 })
})
