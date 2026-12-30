import { seeded } from '../seeded'
import { FOLK } from './crew'

// Positions and timing copied from the prototype. Delays are in seconds from the start of the scene.
const q = seeded(41)

/** The sixteen raiders who run ashore. */
export const HORDE = Array.from({ length: 16 }, (_, i) => {
  const x = 640 + i * 27 + q(14)
  const y = 598 + ((i * 37) % 38)
  return {
    transform: `translate(${((x - 400) / 2.6).toFixed(1)}px, ${(184 + (y - 604) / 2.6).toFixed(1)}px) scale(${(0.88 + (y - 598) / 200).toFixed(2)})`,
    path: FOLK[i % FOLK.length] ?? '',
    run: `run${i} 2.2s ${(3.2 + i * 0.14).toFixed(2)}s ease-in-out backwards`,
    animation: `hop ${0.24 + (i % 4) * 0.05}s ${(-i * 0.13).toFixed(2)}s ease-in-out infinite alternate`,
  }
})

/** Fires that catch on the castle, one after another. */
export const CASTLE_FIRES = (
  [[793, 392, 2.2], [866, 456, 1.7], [970, 372, 2.4], [1066, 232, 2.8], [1140, 454, 2], [1238, 380, 2.3], [900, 596, 1.8], [1050, 456, 1.6], [1180, 600, 2.1]] as const
).map(([x, y, scale], i) => ({
  at: `translate(${x} ${y}) scale(${scale})`,
  grow: `grow 0.7s ${(4.7 + i * 0.28).toFixed(2)}s ease-out backwards`,
  animation: `flick ${0.22 + i * 0.03}s ease-in-out infinite alternate`,
}))

/** Smoke that rises once the castle burns. */
export const CASTLE_SMOKE = (
  [[800, 310, 3], [980, 280, 3.6], [1080, 150, 4.4], [1240, 290, 3.4], [1010, 90, 5], [1170, 60, 5.4]] as const
).map(([x, y, scale], i) => ({
  at: `translate(${x} ${y}) scale(${scale})`,
  opacity: 0.6 - i * 0.05,
  animation: `dawn 1.6s ${(5.2 + i * 0.3).toFixed(1)}s backwards, smoke ${3 + i * 0.4}s ease-in-out infinite alternate`,
}))

/** Fire arrows, each landing on the castle. */
export const ARROWS = (
  [[793, 398], [842, 470], [900, 455], [958, 380], [1012, 470], [1062, 250], [1110, 460], [1160, 470], [1230, 390], [880, 560], [1040, 540], [1130, 560]] as const
).map(([x, y], i) => {
  const timing = `1.15s ${(3.5 + i * 0.19).toFixed(2)}s`
  return {
    at: `translate(${x} ${y})`,
    across: `shotx ${timing} linear backwards`,
    arc: `shoty ${timing} ease-in-out backwards`,
  }
})

/** Embers that drift up from the fire. */
export const EMBERS = Array.from({ length: 26 }, () => ({
  x: 640 + q(620),
  y: 250 + q(360),
  r: 1.5 + q(3),
  animation: `ember ${2 + q(20) / 10}s ${(4.6 + q(30) / 10).toFixed(1)}s linear infinite backwards`,
}))

/** Two more ships on the horizon. */
export const FLEET = ['translate(120 366) scale(0.52)', 'translate(596 386) scale(0.38)']
