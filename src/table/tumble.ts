import { rollShipDie } from '../game/deck'
import type { Face, RandomInt, Roll } from '../game/types'

/** How many times the dice change before the last one settles. */
export const TUMBLE_STEPS = 12

/** Time between changes, in milliseconds. */
export const TUMBLE_MS = 80

/** The step count at which each die settles: gate first, then red, then yellow. */
const SETTLES_AT = { face: 8, red: 4, yellow: 0 }

/** Which die, for picking its tilt. */
export type DieKind = keyof typeof SETTLES_AT

/** What the dice show partway through a roll. */
export type Spin = { yellow: number; red: number; face: Face; left: number }

/** The dice to show with some steps left. Settled dice already show the real result. */
export function spinFrame([yellow, red, face]: Roll, left: number, random: RandomInt): Spin {
  if (left === undefined) throw new Error('left is required')
  if (!random) throw new Error('random is required')
  return {
    yellow: left > SETTLES_AT.yellow ? 1 + random(6) : yellow,
    red: left > SETTLES_AT.red ? 1 + random(6) : red,
    face: left > SETTLES_AT.face ? rollShipDie(random) : face,
    left,
  }
}

const TILT = { yellow: 1, red: 2, face: 3 }

/** Tumbling dice bounce and turn. Settled dice rest at a slightly different angle each roll. */
export function dieTransform(die: DieKind, rolls: number, spin: Spin | null): string {
  if (!die) throw new Error('die is required')
  if (rolls === undefined) throw new Error('rolls is required')
  const k = TILT[die]
  if (spin && spin.left > SETTLES_AT[die]) {
    return `translateY(${-(spin.left % 3) * 9}px) rotate(${(spin.left * 47 + k * 60) % 360}deg)`
  }
  const turn = rolls + (spin ? 1 : 0)
  return `rotate(${((turn * 37 * k) % 13) - 6}deg)`
}
