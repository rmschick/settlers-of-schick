import { expect, test } from '@playwright/test'
import { newGame } from './game/game'
import { KEY, rollButton, savedGame } from './e2e-helpers'

const game = newGame()

/** Saves that must not be trusted. */
const BAD_SAVES: Record<string, string> = {
  'text that is not JSON': '{oops',
  'an empty object': '{}',
  null: 'null',
  'another version': JSON.stringify({ ...game, version: 2 }),
  'a game without 7': JSON.stringify({ ...game, nums: [3, 4] }),
  'a die that cannot exist': JSON.stringify({ ...game, history: [[9, 9, 'ship']] }),
  'an unknown ship face': JSON.stringify({ ...game, history: [[3, 4, 'dragon']] }),
}

for (const [name, saved] of Object.entries(BAD_SAVES)) {
  test(`acceptance 10: opens a fresh game from ${name}`, async ({ page }) => {
    const crashes: Error[] = []
    page.on('pageerror', (error) => crashes.push(error))
    await page.goto('./')
    await page.evaluate(([key, value]) => localStorage.setItem(key, value), [KEY, saved] as const)
    await page.reload()
    await expect(page.getByRole('heading', { level: 2 })).toHaveText('Ready to roll')
    await rollButton(page).click()
    await expect(page.getByRole('status')).toHaveText(/^Total/)
    expect((await savedGame(page)).history).toHaveLength(1)
    expect(crashes).toEqual([])
  })
}
