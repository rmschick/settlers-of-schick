import { describe, expect, it } from 'vitest'
import { buildDeck, shuffle } from '../src/game/deck'
import { newGame, roll } from '../src/game/game'
import type { Game } from '../src/game/types'
import { cryptoInt } from '../src/random'
import { rollMany, seeded, share } from './helpers'

/** Rolls whole decks one at a time and returns the totals of each. Keeps history short for speed. */
function rollDecks(nums: number[], decks: number, seed: number): number[][] {
  const random = seeded(seed)
  const size = nums.reduce((sum, total) => sum + share(total), 0)
  let game: Game = newGame(nums)
  return Array.from({ length: decks }, () => {
    game = rollMany({ ...game, history: [] }, size, random)
    expect(game.deck).toHaveLength(0)
    return game.history.map(([yellow, red]) => yellow + red)
  })
}

const ALL = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]

describe('acceptance 1: every total comes up exactly its share', () => {
  it.each([
    ['the default totals', [3, 4, 5, 6, 7, 8, 9, 10, 11]],
    ['every total', ALL],
    ['only 7', [7]],
    ['the rare ends', [2, 7, 12]],
    ['an uneven mix', [4, 6, 7, 9, 12]],
  ])('over 1,000 decks with %s', (_, nums) => {
    const wrong = rollDecks(nums, 1000, 29).filter((deck) =>
      ALL.some((total) => deck.filter((t) => t === total).length !== (nums.includes(total) ? share(total) : 0)),
    )
    expect(wrong).toHaveLength(0)
  })

  it('has 34 different pairs by default', () => {
    const deck = buildDeck(newGame().nums)
    expect(deck).toHaveLength(34)
    expect(new Set(deck.map(String)).size).toBe(34)
  })
})

describe('acceptance 2: back to back 3s', () => {
  it('do occur, but a third 3 never appears in the same deck', () => {
    const decks = rollDecks([3, 4, 5, 6, 7, 8, 9, 10, 11], 1000, 7)
    const inARow = decks.filter((deck) => deck.some((total, i) => total === 3 && deck[i + 1] === 3))
    expect(inARow.length).toBeGreaterThan(0)
    expect(Math.max(...decks.map((deck) => deck.filter((total) => total === 3).length))).toBe(2)
  })
})

describe('acceptance 3: the ship die', () => {
  it('is within 1 point of half ships over 100,000 random rolls', () => {
    const random = seeded(41)
    let game = newGame()
    let ships = 0
    for (let i = 0; i < 100_000; i++) {
      game = roll({ ...game, history: [] }, random)
      if (game.history[0]?.[2] === 'ship') ships++
    }
    expect(Math.abs(ships / 100_000 - 0.5)).toBeLessThan(0.01)
  })

  it('gives exactly 3 ships and one of each gate in every 6 when evened out', () => {
    const faces = rollMany(newGame(undefined, true), 1200, seeded(13)).history.map(([, , face]) => face)
    for (let i = 0; i < faces.length; i += 6) {
      expect(faces.slice(i, i + 6).sort()).toEqual(['politics', 'science', 'ship', 'ship', 'ship', 'trade'])
    }
  })
})

describe('randomness', () => {
  it('shuffles every order about equally often', () => {
    const random = seeded(5)
    const counts = new Map<string, number>()
    for (let i = 0; i < 60_000; i++) {
      const order = shuffle(['a', 'b', 'c'], random).join('')
      counts.set(order, (counts.get(order) ?? 0) + 1)
    }
    expect(counts.size).toBe(6)
    for (const count of counts.values()) expect(Math.abs(count - 10_000)).toBeLessThan(500)
  })

  it('draws whole numbers in range from crypto', () => {
    const seen = new Set(Array.from({ length: 2000 }, () => cryptoInt(6)))
    expect([...seen].sort()).toEqual([0, 1, 2, 3, 4, 5])
  })

  it('redraws crypto values that would favor low numbers', () => {
    const original = crypto.getRandomValues.bind(crypto)
    const values = [2 ** 32 - 1, 8]
    crypto.getRandomValues = ((box: Uint32Array) => {
      box[0] = values.shift() ?? 0
      return box
    }) as typeof crypto.getRandomValues
    try {
      expect(cryptoInt(6)).toBe(2)
      expect(values).toHaveLength(0)
    } finally {
      crypto.getRandomValues = original
    }
  })
})
