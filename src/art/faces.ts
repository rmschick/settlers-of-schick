import type { Face } from '../game/types'

const SHIP = 'M47 8h6v7c12 0 24-1 35-4c5 16 4 31-6 43c-10-4-19-5-29-5v13h41c0 18-10 30-26 30H32C16 92 6 80 6 62h41V49c-10 0-19 1-29 5c5-14 4-28-3-43c11 3 21 4 32 4z'
const GATE = 'M8 10h18v13h12V10h24v13h12V10h18v82H64V68a14 14 0 0 0-28 0v24H8z'

/** How one side of the ship/gate die is drawn and named. */
export type FaceArt = {
  /** The accessible name, so color is never the only clue. */
  name: string
  icon: string
  /** Icon color on the big die. */
  dieColor: string
  /** Chip and dot color on the history track. */
  chipColor: string
}

/** Artwork for each side of the ship/gate die. */
export const FACES: Record<Face, FaceArt> = {
  ship: { name: 'Black ship', icon: SHIP, dieColor: '#17171a', chipColor: '#17171a' },
  trade: { name: 'Yellow gate', icon: GATE, dieColor: '#e2a713', chipColor: '#a87408' },
  politics: { name: 'Blue gate', icon: GATE, dieColor: '#2456a6', chipColor: '#2456a6' },
  science: { name: 'Green gate', icon: GATE, dieColor: '#2f7336', chipColor: '#2f7336' },
}
