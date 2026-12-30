import { restoreGame } from './game/saved'
import type { Game } from './game/types'

const GAME_KEY = 'settlers-of-schick'

/** The saved game, or a fresh one when nothing usable is saved or storage is blocked. */
export function loadGame(): Game {
  try {
    return restoreGame(localStorage.getItem(GAME_KEY))
  } catch {
    return restoreGame(null)
  }
}

/** Saves the game. If storage is blocked, play carries on in memory. */
export function saveGame(game: Game): void {
  if (!game) throw new Error('game is required')
  try {
    localStorage.setItem(GAME_KEY, JSON.stringify(game))
  } catch {
    // Storage is blocked or full. The game still works until the page closes.
  }
}
