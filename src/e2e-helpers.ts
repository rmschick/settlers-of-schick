import type { Page } from '@playwright/test'
import type { Game } from './game/types'

/** Where the app keeps the game in the browser. */
export const KEY = 'settlers-of-schick'

/** The game in the browser's storage. */
export const savedGame = (page: Page): Promise<Game> =>
  page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? 'null') as Game, KEY)

/** Opens the app on a given game. */
export async function openWith(page: Page, game: Game) {
  await page.goto('/')
  await page.evaluate(([key, value]) => localStorage.setItem(key, value), [KEY, JSON.stringify(game)] as const)
  await page.reload()
}

/** The big Roll button. */
export const rollButton = (page: Page) => page.getByRole('button', { name: 'Roll', exact: true })
