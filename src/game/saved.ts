import { SHIP_DIE } from './deck'
import { newGame } from './game'
import { LOCKED_NUM, isTotal } from './numbers'
import type { Face, Game, Pair, Roll } from './types'

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null

const isDie = (value: unknown): value is number =>
  Number.isInteger(value) && (value as number) >= 1 && (value as number) <= 6

const isFace = (value: unknown): value is Face => SHIP_DIE.includes(value as Face)

/** Different totals from 2 to 12, with 7 among them. */
const isNums = (value: unknown): value is number[] =>
  Array.isArray(value) &&
  value.every(isTotal) &&
  value.includes(LOCKED_NUM) &&
  new Set(value).size === value.length

/** Two real dice whose total is in play. */
const isPair = (value: unknown, nums: number[]): value is Pair =>
  Array.isArray(value) &&
  value.length === 2 &&
  isDie(value[0]) &&
  isDie(value[1]) &&
  nums.includes(value[0] + value[1])

const isRoll = (value: unknown, nums: number[]): value is Roll =>
  Array.isArray(value) && value.length === 3 && isPair(value.slice(0, 2), nums) && isFace(value[2])

/** Checks every field, since saved data can be edited, cut short or from another version. */
function isGame(value: unknown): value is Game {
  if (!isRecord(value) || value.version !== 1) return false
  const { nums, evenShip, deck, shipBag, history } = value
  if (!isNums(nums) || typeof evenShip !== 'boolean') return false
  // The deck can be longer than one full deck after undoing past a shuffle.
  if (!Array.isArray(deck) || !deck.every((pair) => isPair(pair, nums))) return false
  if (!Array.isArray(shipBag) || !shipBag.every(isFace)) return false
  return Array.isArray(history) && history.every((entry) => isRoll(entry, nums))
}

/** Reads a saved game. Returns null when it is missing or invalid. */
export function parseGame(saved: string | null): Game | null {
  if (!saved) return null
  try {
    const value: unknown = JSON.parse(saved)
    return isGame(value) ? value : null
  } catch {
    return null
  }
}

/** The saved game, or a fresh one when there is nothing usable. */
export function restoreGame(saved: string | null): Game {
  return parseGame(saved) ?? newGame()
}
