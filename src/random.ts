import type { RandomInt } from './game/types'

const UINT32_RANGE = 2 ** 32

/**
 * Unbiased integer in [0, max) from the browser's crypto source.
 * Values past the last whole multiple of max are redrawn, so no result is favored.
 */
export const cryptoInt: RandomInt = (max) => {
  if (!max) throw new Error('max is required')
  const limit = Math.floor(UINT32_RANGE / max) * max
  const box = new Uint32Array(1)
  let value: number
  do {
    value = crypto.getRandomValues(box)[0] ?? limit
  } while (value >= limit)
  return value % max
}
