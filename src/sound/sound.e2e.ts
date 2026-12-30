import { expect, test, type Page } from '@playwright/test'
import { gameWith, openWith, rollButton, ships } from '../e2e-helpers'
import type { Game } from '../game/types'
import { listen, loudness, notes } from './e2e-listen'

const SILENT = 0.001
const soundSwitch = (page: Page) => page.getByRole('button', { name: /^Sound (on|off)$/ })
const headline = (page: Page) => page.getByRole('heading', { level: 2 })

/** Opens a game one roll away from the raid, with reduced motion so its sound plays over the open table. */
async function openForRaidSound(page: Page) {
  await listen(page)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await openWith(page, gameWith(ships(6), [5, 3, 'ship']))
}

/** Waits until the raid can be heard. */
const expectSound = (page: Page) => expect.poll(() => loudness(page)).toBeGreaterThan(0.02)

/** Checks that the sound is gone within half a second, give or take one screen update, and stays gone. */
async function expectFadedOut(page: Page) {
  await page.waitForTimeout(600)
  expect(await loudness(page)).toBeLessThan(SILENT)
  await page.waitForTimeout(700)
  expect(await loudness(page)).toBeLessThan(SILENT)
}

test('rolling makes the dice clatter', async ({ page }) => {
  await listen(page)
  await openWith(page, gameWith([], [5, 3, 'trade']))
  await rollButton(page).click()
  await expectSound(page)
  // Eleven clatters and three knocks. A gate adds nothing when the dice settle.
  await expect(headline(page)).toHaveText('Yellow, red 3, yellow 5')
  expect(await notes(page)).toBe(14)
})

test('sailing beats one drum per space, with a horn from space 4', async ({ page }) => {
  await listen(page)
  for (const [before, expected] of [[0, 2], [2, 6], [3, 8 + 3], [5, 12 + 3]] as const) {
    await openWith(page, gameWith(ships(before), [5, 3, 'ship']))
    await rollButton(page).click()
    await expect(headline(page)).toHaveText('The ship advances')
    // The dice, then two sounds per drumbeat and three per horn.
    await expect.poll(() => notes(page)).toBe(14 + expected)
  }
})

test('muting fades the sound out, and turning it back on does not bring it back', async ({ page }) => {
  await openForRaidSound(page)
  await rollButton(page).click()
  await expectSound(page)
  await soundSwitch(page).click()
  await expect(soundSwitch(page)).toHaveText('Sound off')
  await expectFadedOut(page)

  const played = await notes(page)
  await soundSwitch(page).click()
  await expect(soundSwitch(page)).toHaveText('Sound on')
  await page.waitForTimeout(800)
  expect(await loudness(page)).toBeLessThan(SILENT)
  expect(await notes(page)).toBe(played)
})

test('Skip fades the raid out', async ({ page }) => {
  await listen(page)
  await openWith(page, gameWith(ships(6), [5, 3, 'ship']))
  await rollButton(page).click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await expectSound(page)
  await page.getByRole('button', { name: 'Skip' }).click()
  await expectFadedOut(page)
})

test('with sound off the raid is silent, and turning it on later starts nothing', async ({ page }) => {
  await listen(page)
  await openWith(page, gameWith(ships(6), [5, 3, 'ship']))
  await soundSwitch(page).click()
  await rollButton(page).click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.waitForTimeout(1000)
  expect(await notes(page)).toBe(0)
  await page.getByRole('button', { name: 'Skip' }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)

  await soundSwitch(page).click()
  await page.waitForTimeout(800)
  expect(await notes(page)).toBe(0)
  expect(await loudness(page)).toBeLessThan(SILENT)
})

test('leaving the table and starting a new game stop the sound', async ({ page }) => {
  await openForRaidSound(page)
  await rollButton(page).click()
  await expectSound(page)
  await page.getByRole('button', { name: 'New game', exact: true }).click()
  await expectFadedOut(page)

  await page.getByRole('button', { name: 'Table', exact: true }).click()
  await page.getByRole('button', { name: 'Watch the raid again' }).click()
  await expectSound(page)
  await page.getByRole('button', { name: 'New game', exact: true }).click()
  await page.getByRole('button', { name: 'Start new game' }).click()
  await expect(headline(page)).toHaveText('Ready to roll')
  await expectFadedOut(page)
})

test('the sound setting survives a refresh and a new game', async ({ page }) => {
  await openWith(page, gameWith([], [5, 3, 'trade']))
  await soundSwitch(page).click()
  await page.getByRole('button', { name: 'New game', exact: true }).click()
  await page.getByRole('button', { name: 'Start new game' }).click()
  await page.reload()
  await expect(soundSwitch(page)).toHaveText('Sound off')
  await expect(soundSwitch(page)).toHaveAttribute('aria-pressed', 'false')
})

/** The loudest sample of a whole cue, rendered in one go instead of in real time. */
async function renderedPeak(page: Page, game: Game): Promise<number> {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.addInitScript(() => {
    window.AudioContext = function () {
      const offline = new OfflineAudioContext(2, 48_000 * 13, 48_000)
      Object.assign(window, { offline })
      return offline
    } as unknown as typeof AudioContext
  })
  await openWith(page, game)
  await rollButton(page).click()
  return page.evaluate(async () => {
    const { offline } = window as unknown as { offline: OfflineAudioContext }
    const sound = await offline.startRendering()
    let peak = 0
    for (let c = 0; c < sound.numberOfChannels; c++) {
      for (const sample of sound.getChannelData(c)) peak = Math.max(peak, Math.abs(sample))
    }
    return peak
  })
}

for (const [name, game] of [
  ['the raid', gameWith(ships(6), [5, 3, 'ship'])],
  ['the last ship before it', gameWith(ships(5), [5, 3, 'ship'])],
  ['the dice', gameWith([], [5, 3, 'trade'])],
] as const) {
  test(`${name} never clips`, async ({ page }) => {
    const peak = await renderedPeak(page, game)
    expect(peak).toBeGreaterThan(0.1)
    expect(peak).toBeLessThan(1)
  })
}
