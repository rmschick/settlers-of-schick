const HEAD = 'M0 -23.500a3.400 3.400 0 1 1 0 6.800a3.400 3.400 0 1 1 0 -6.800z'
/** The three barbarian figures. */
export const FOLK = [
  HEAD + 'M-4 0L-2 -8L-4 -15Q0 -18 4 -15L7 -23L9.500 -22L5 -12L3 -8L4.500 0H1.500L0 -6L-1 0ZM6.500 -21L9.500 -33l1.500 .4L8 -20.500zM9 -34q8 0 7 7l-7.500 -1.500z',
  HEAD + 'M-4 0L-2.500 -8L-4 -15Q0 -18 4 -15L8 -14L8 -11.500L4 -11L3 -8L4.500 0H1.500L0 -6L-1 0ZM6 2L9 -34l1.300 .1L7.500 2zM8 -33L10 -41L11.800 -33zM-6 -15.500a5.200 5.200 0 1 1 0 10.400a5.200 5.200 0 1 1 0 -10.400z',
  HEAD + 'M-4 0L-2 -8L-3.500 -13L-9 -24L-6.500 -25L-2 -16.500Q0 -17.500 2 -16.500L6.500 -26L9 -25L4 -13L3 -8L4.500 0H1.500L0 -6L-1 0ZM7 -25L6 -38L9 -38.500L9 -25z'
]

/** Figures on deck at each space. At the town they are ashore, so none are left. */
const CREW = [1, 2, 3, 4, 6, 7, 9, 0]

/** Where each figure stands on deck, in the order they appear. */
const CREW_X = [36, -36, 12, -12, 49, -48, 24, -24, 0]

/** One figure in the map picture. */
export type Figure = { transform: string; path: string; animation: string }

const folk = (i: number) => FOLK[i % FOLK.length] ?? ''

/** The crew on deck. It grows as the ship gets closer, and starts jumping at space 4. */
export function crewAt(space: number): Figure[] {
  if (space === undefined) throw new Error('space is required')
  const move = space < 4 ? 'sway' : 'hop'
  const pace = space < 4 ? 0.9 : 0.62 - space * 0.05
  return CREW_X.slice(0, CREW[space]).map((x, i) => ({
    transform: `translate(${x} ${152 - (i % 2) * 2}) scale(1.08)`,
    path: folk(i),
    animation: `${move} ${pace + (i % 4) * 0.05}s ${(-i * 0.17).toFixed(2)}s ease-in-out infinite alternate`,
  }))
}

/** The raiders ashore after a landing. */
export const RAIDERS: Figure[] = CREW_X.map((_, i) => ({
  transform: `translate(${((1056 + i * 12.5 - 960) / 1.28).toFixed(1)}px, ${i % 2 ? 206 : 197}px) scale(0.92)`,
  path: folk(i),
  animation: `hop ${0.26 + (i % 4) * 0.05}s ${(-i * 0.13).toFixed(2)}s ease-in-out infinite alternate`,
}))
