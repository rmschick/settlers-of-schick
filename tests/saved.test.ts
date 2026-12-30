import { describe, expect, it } from 'vitest'
import { newGame, undo } from '../src/game/game'
import { parseGame, restoreGame } from '../src/game/saved'
import { rollMany, seeded } from './helpers'

const game = rollMany(newGame([2, 6, 7, 8], true), 25, seeded(4))
const broken = (change: object) => JSON.stringify({ ...game, ...change })

describe('acceptance 10: corrupt saved data opens a fresh game', () => {
  it.each([
    ['nothing saved', null],
    ['empty text', ''],
    ['text that is not JSON', '{oops'],
    ['a game cut short', JSON.stringify(game).slice(0, -20)],
    ['null', 'null'],
    ['a list', '[]'],
    ['the prototype format', '{"nums":[7],"bal":false,"deck":[],"ev":[],"hist":[]}'],
    ['another version', broken({ version: 2 })],
    ['no 7', broken({ nums: [2, 6, 8] })],
    ['a repeated number', broken({ nums: [2, 6, 7, 7, 8] })],
    ['an impossible number', broken({ nums: [2, 6, 7, 8, 13] })],
    ['a missing ship option', broken({ evenShip: undefined })],
    ['a missing deck', broken({ deck: undefined })],
    ['a die past 6', broken({ deck: [[7, 1]] })],
    ['a pair not in play', broken({ deck: [[1, 2]] })],
    ['an unknown ship face', broken({ shipBag: ['dragon'] })],
    ['a roll with no ship die', broken({ history: [[1, 6]] })],
    ['a history that is not a list', broken({ history: 'ship' })],
  ])('for %s', (_, saved) => {
    expect(parseGame(saved)).toBeNull()
    expect(restoreGame(saved)).toEqual(newGame())
  })
})

describe('a good save', () => {
  it('comes back exactly', () => {
    expect(restoreGame(JSON.stringify(game))).toEqual(game)
  })

  it('comes back after undoing past a shuffle', () => {
    let back = game
    for (let i = 0; i < 25; i++) back = undo(back)
    expect(back.deck.length).toBeGreaterThan(17)
    expect(restoreGame(JSON.stringify(back))).toEqual(back)
  })
})
