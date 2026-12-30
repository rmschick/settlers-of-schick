import { describe, expect, it } from 'vitest'
import { historyOf, ships } from './test-helpers'
import { voyage } from './voyage'

describe('voyage', () => {
  it('counts spaces from ships only', () => {
    expect(voyage([])).toEqual({ space: 0, shipsLeft: 7, attacks: 0, landed: false })
    expect(voyage(historyOf(['ship', 'trade', 'ship']))).toMatchObject({ space: 2, shipsLeft: 5 })
  })

  it('lands on the seventh ship and stays until the next roll', () => {
    expect(voyage(historyOf(ships(7)))).toEqual({ space: 7, shipsLeft: 0, attacks: 1, landed: true })
    expect(voyage(historyOf([...ships(7), 'trade']))).toMatchObject({ space: 0, landed: false })
    expect(voyage(historyOf(ships(8)))).toMatchObject({ space: 1, landed: false })
    expect(voyage(historyOf(ships(14)))).toMatchObject({ attacks: 2, landed: true })
  })
})
