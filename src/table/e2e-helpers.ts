import type { Page } from '@playwright/test'
import type { Game } from '../game/types'

/** Where the app keeps the game in the browser. */
export const KEY = 'settlers-of-schick'

/** Opens the app on a given game. */
export async function openWith(page: Page, game: Game) {
  await page.goto('/')
  await page.evaluate(([key, value]) => localStorage.setItem(key, value), [KEY, JSON.stringify(game)] as const)
  await page.reload()
}

/** The big Roll button. */
export const rollButton = (page: Page) => page.getByRole('button', { name: 'Roll', exact: true })
