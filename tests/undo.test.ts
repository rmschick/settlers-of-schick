import { describe, expect, it } from 'vitest'
import { newGame, roll, undo } from '../src/game/game'
import { rollMany, seeded } from './helpers'

describe.each([
  ['random', false],
  ['evened out', true],
])('acceptance 4: undo then roll, %s ship die', (_, evenShip) => {
  const start = newGame(undefined, evenShip)

  it('returns the same three dice at every point in three decks', () => {
    const random = seeded(3)
    let game = start
    for (let i = 0; i < 34 * 3; i++) {
      game = roll(game, random)
      // A different random source proves the result comes from the saved dice.
      expect(roll(undo(game), seeded(999 + i))).toEqual(game)
    }
  })

  it('returns the same dice when the undone roll was the first of a new deck', () => {
    const before = rollMany(start, 34, seeded(8))
    expect(before.deck).toHaveLength(0)
    const after = roll(before, seeded(9))
    expect(after.deck).toHaveLength(33)
    expect(roll(undo(after), seeded(77)).history).toEqual(after.history)
  })

  it('repeats a whole game after undoing all of it', () => {
    const game = rollMany(start, 80, seeded(21))
    let back = game
    for (let i = 0; i < 80; i++) back = undo(back)
    expect(back.history).toHaveLength(0)
    expect(rollMany(back, 80, seeded(500))).toEqual(game)
  })
})

describe('undo and roll', () => {
  it('leaves an unrolled game alone', () => {
    const game = newGame()
    expect(undo(game)).toBe(game)
  })

  it('never change the game passed in', () => {
    const game = rollMany(newGame(), 5, seeded(2))
    const copy = structuredClone(game)
    roll(game, seeded(1))
    undo(game)
    expect(game).toEqual(copy)
  })
})
