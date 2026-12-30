import type { Roll } from './types'

/** Ships needed to reach the town. */
export const VOYAGE_LENGTH = 7

/** Where the barbarian ship is. Always worked out from the rolls, so it can't drift from them. */
export type Voyage = {
  /** Spaces sailed, 0 to 7. It is 7 only while the ship is at the town. */
  space: number
  /** Ships still needed before the next landing. */
  shipsLeft: number
  /** Attacks so far, including the current one. */
  attacks: number
  /** True from the seventh ship until the next roll. */
  landed: boolean
}

/** Works out the barbarian ship's position from the rolls alone. */
export function voyage(history: readonly Roll[]): Voyage {
  if (!history) throw new Error('history is required')
  const ships = history.filter(([, , face]) => face === 'ship').length
  const landed = history.at(-1)?.[2] === 'ship' && ships % VOYAGE_LENGTH === 0
  const space = landed ? VOYAGE_LENGTH : ships % VOYAGE_LENGTH
  return {
    space,
    shipsLeft: VOYAGE_LENGTH - space,
    attacks: Math.floor(ships / VOYAGE_LENGTH),
    landed,
  }
}
