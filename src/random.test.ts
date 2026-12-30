import { describe, expect, it } from 'vitest'
import { cryptoInt } from './random'

describe('randomness', () => {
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
