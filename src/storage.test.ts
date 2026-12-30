import { afterEach, describe, expect, it, vi } from 'vitest'
import { newGame, roll } from './game/game'
import { seeded } from './seeded'
import { loadGame, saveGame } from './storage'

afterEach(() => vi.unstubAllGlobals())

/** Stands in for the browser's storage. */
function fakeStorage(): void {
  const items = new Map<string, string>()
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value),
  })
}

describe('storage', () => {
  it('brings back the saved game', () => {
    fakeStorage()
    const game = roll(newGame(), seeded(6))
    saveGame(game)
    expect(loadGame()).toEqual(game)
  })

  it('starts fresh when nothing is saved', () => {
    fakeStorage()
    expect(loadGame()).toEqual(newGame())
  })

  it('keeps going when storage is blocked', () => {
    const blocked = () => {
      throw new Error('blocked')
    }
    vi.stubGlobal('localStorage', { getItem: blocked, setItem: blocked })
    expect(() => saveGame(newGame())).not.toThrow()
    expect(loadGame()).toEqual(newGame())
  })
})
