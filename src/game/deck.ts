import type { Face, Pair, RandomInt } from './types'

const DIE = [1, 2, 3, 4, 5, 6]

/** The six faces of the ship/gate die. */
export const SHIP_DIE: readonly Face[] = ['ship', 'ship', 'ship', 'trade', 'politics', 'science']

/** Fisher-Yates shuffle. Returns a new array. */
export function shuffle<T>(items: readonly T[], random: RandomInt): T[] {
  if (!items) throw new Error('items is required')
  if (!random) throw new Error('random is required')
  const out = items.slice()
  for (let i = out.length - 1; i > 0; i--) {
    const j = random(i + 1)
    ;[out[i], out[j]] = [out[j] as T, out[i] as T]
  }
  return out
}

/** Every (yellow, red) pair whose total is in play, once each. */
export function buildDeck(nums: readonly number[]): Pair[] {
  if (!nums) throw new Error('nums is required')
  return DIE.flatMap((yellow) =>
    DIE.filter((red) => nums.includes(yellow + red)).map((red): Pair => [yellow, red]),
  )
}

/** One independent throw of the ship die. */
export function rollShipDie(random: RandomInt): Face {
  if (!random) throw new Error('random is required')
  return SHIP_DIE[random(SHIP_DIE.length)] as Face
}
