import type { RandomInt } from './game/types'

/**
 * A repeatable random source, copied from the prototype.
 * The artwork uses it so the map looks the same every time, and tests use it for steady results.
 * Never use it for rolls.
 */
export function seeded(start: number): RandomInt {
  if (!start) throw new Error('start is required')
  let seed = start
  return (max) => {
    seed = (seed * 48271) % 2147483647
    return Math.floor((seed / 2147483647) * max)
  }
}
