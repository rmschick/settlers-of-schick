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

const SOUND_KEY = 'settlers-of-schick-sound'

/** Whether sound is on. It is unless someone turned it off. */
export function loadSoundOn(): boolean {
  try {
    return localStorage.getItem(SOUND_KEY) !== 'off'
  } catch {
    return true
  }
}

/** Remembers the sound setting. It is kept apart from the game, so a new game doesn't change it. */
export function saveSoundOn(on: boolean): void {
  if (on === undefined) throw new Error('on is required')
  try {
    localStorage.setItem(SOUND_KEY, on ? 'on' : 'off')
  } catch {
    // Storage is blocked. The setting lasts until the page closes.
  }
}
