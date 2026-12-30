import { roll } from './game'
import type { Face, Game, RandomInt, Roll } from './types'

/** A repeatable random source, copied from the prototype. */
export const seeded = (start: number): RandomInt => {
  let seed = start
  return (max) => {
    seed = (seed * 48271) % 2147483647
    return Math.floor((seed / 2147483647) * max)
  }
}

/** Rolls a game several times. */
export function rollMany(game: Game, times: number, random: RandomInt): Game {
  let next = game
  for (let i = 0; i < times; i++) next = roll(next, random)
  return next
}

/** The number of times a total appears in each deck. */
export const share = (total: number): number => 6 - Math.abs(7 - total)

/** A history of the given ship die faces, all with the same number dice. */
export const historyOf = (faces: Face[], yellow = 2, red = 3): Roll[] =>
  faces.map((face) => [yellow, red, face])

/** A run of ship faces. */
export const ships = (count: number): Face[] => Array.from({ length: count }, () => 'ship')
