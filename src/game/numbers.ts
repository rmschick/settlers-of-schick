/** The total that is always in play. */
export const LOCKED_NUM = 7

/** Totals in play unless someone changes them. */
export const DEFAULT_NUMS: readonly number[] = [3, 4, 5, 6, 7, 8, 9, 10, 11]

/** True for a total two dice can make. */
export function isTotal(value: unknown): value is number {
  return Number.isInteger(value) && (value as number) >= 2 && (value as number) <= 12
}

/** Sorts the totals, drops repeats and impossible ones, and makes sure 7 is there. */
export function normalizeNums(nums: readonly number[]): number[] {
  if (!nums) throw new Error('nums is required')
  return [...new Set([...nums.filter(isTotal), LOCKED_NUM])].sort((a, b) => a - b)
}

/** Puts a total in or out of play. 7 never changes. */
export function toggleNum(nums: readonly number[], num: number): number[] {
  if (!nums) throw new Error('nums is required')
  if (!num) throw new Error('num is required')
  const next = nums.includes(num) ? nums.filter((n) => n !== num) : [...nums, num]
  return normalizeNums(next)
}
