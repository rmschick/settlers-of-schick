import type { Page } from '@playwright/test'
import { newGame } from './game/game'
import type { Face, Game, Roll } from './game/types'

/** Where the app keeps the game in the browser. */
export const KEY = 'settlers-of-schick'

/** iPhone windows as Safari leaves them with its toolbars showing. The last is a phone on its side. */
export const PHONES = [[430, 775], [393, 660], [390, 664], [375, 553], [932, 380]] as const

/** The key that moves to the next button. On a Mac, Safari's plain Tab passes over buttons, as macOS sets it. */
export const tabKey = (browserName: string) =>
  browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab'

/** The game in the browser's storage. */
export const savedGame = (page: Page): Promise<Game> =>
  page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? 'null') as Game, KEY)

/** Opens the app on a given game. */
export async function openWith(page: Page, game: Game) {
  await page.goto('./')
  await page.evaluate(([key, value]) => localStorage.setItem(key, value), [KEY, JSON.stringify(game)] as const)
  await page.reload()
}

/** The big Roll button. */
export const rollButton = (page: Page) => page.getByRole('button', { name: 'Roll', exact: true })

/** A game with these rolls behind it, and the next roll already decided. */
export const gameWith = (history: Roll[], [yellow, red, face]: Roll): Game => ({
  ...newGame(),
  deck: [[yellow, red]],
  shipBag: [face],
  history,
})

/** Rolls with these ship die faces. */
export const rolls = (faces: Face[]): Roll[] => faces.map((face, i) => [1 + (i % 6), 4, face])
/** A run of ships. */
export const ships = (count: number) => rolls(Array.from({ length: count }, () => 'ship' as const))
