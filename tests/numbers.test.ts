import { describe, expect, it } from 'vitest'
import { newGame } from '../src/game/game'
import { DEFAULT_NUMS, toggleNum } from '../src/game/numbers'

describe('acceptance 8: 7 cannot be turned off', () => {
  it('ignores a toggle of 7', () => {
    expect(toggleNum(DEFAULT_NUMS, 7)).toEqual(DEFAULT_NUMS)
  })

  it('keeps 7 when every other number is off', () => {
    expect(DEFAULT_NUMS.reduce<number[]>((nums, n) => toggleNum(nums, n), [...DEFAULT_NUMS])).toEqual([7])
  })

  it('puts 7 back when a game is started without it', () => {
    expect(newGame([4, 5]).nums).toEqual([4, 5, 7])
  })
})

describe('toggleNum', () => {
  it('adds and removes a number, in order', () => {
    const added = toggleNum(DEFAULT_NUMS, 2)
    expect(added).toEqual([2, ...DEFAULT_NUMS])
    expect(toggleNum(added, 2)).toEqual(DEFAULT_NUMS)
  })

  it('ignores a total two dice cannot make', () => {
    expect(toggleNum(DEFAULT_NUMS, 13)).toEqual(DEFAULT_NUMS)
  })
})
