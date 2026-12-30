import type { RandomInt } from '../game/types'
import { seeded } from '../seeded'

/** One painted path: outline, fill, stroke color and stroke width. */
export type Shape = { d: string; f: string; s: string; w: number }

/** One hex tile on the map. */
export type Tile = { at: string; fill: string; art: Shape[] }

type Terrain = 'sea' | 'forest' | 'rock' | 'field' | 'pasture' | 'clay' | 'town'

// The artwork below is copied from the prototype, short names and all.
const P = (d: string, f = 'none', s = 'none', w = 0): Shape => ({ d, f, s, w })
/** The item at a repeating position in a list. */
const cycle = <T,>(list: T[], i: number) => list[i % list.length] as T
const terrain: Record<Terrain, (q: RandomInt) => Shape[]> = {
  sea: (q) => {
    const wave = (c: string, n: number) => { let d = ''; for (let i = 0; i < n; i++) { const x = q(100) - 58, y = q(130) - 65, l = 8 + q(9); d += `M${x} ${y}q${l / 2} -5 ${l} 0t${l} 0`; } return P(d, 'none', c, 1.6); }
    return [wave('rgba(190,225,235,0.34)', 7), wave('rgba(5,25,40,0.4)', 7)]
  },
  forest: (q) => {
    const out: Shape[] = []
    for (let row = 0; row < 8; row++) {
      let dark = '', light = '', trunk = ''
      for (let i = 0; i < 8; i++) {
        const x = -66 + i * 18 + (row % 2) * 9 + q(7), y = -50 + row * 17 + q(6), s = 25 + q(9), w = s * 0.36
        dark += `M${x} ${y - s}L${x + w * 0.6} ${y - s * 0.45}H${x + w * 0.35}L${x + w} ${y}H${x}Z`
        light += `M${x} ${y - s}L${x - w * 0.6} ${y - s * 0.45}H${x - w * 0.35}L${x - w} ${y}H${x}Z`
        trunk += `M${x} ${y}v4`
      }
      out.push(P(trunk, 'none', '#2a1a0e', 2.5), P(light, cycle(['#5d7c3a', '#527236', '#496a35'], row)), P(dark, cycle(['#2c4722', '#263f20', '#21391d'], row)))
    }
    return out
  },
  rock: (q) => {
    const out: Shape[] = []
    ;([[-34, -8, 46, 50], [30, -12, 50, 54], [0, 22, 60, 66], [-44, 44, 40, 42], [42, 48, 44, 50], [-4, 70, 46, 40]] as [number, number, number, number][]).forEach(([x, y, w, h]) => {
      const t = y - h, k = q(7) - 3
      out.push(P(`M${x + k} ${t}L${x + w * 0.24} ${y - h * 0.5}L${x + w * 0.62} ${y}H${x + 6}L${x - 3} ${y - h * 0.45}Z`, '#4b4a48'))
      out.push(P(`M${x + k} ${t}L${x - w * 0.3} ${y - h * 0.46}L${x - w * 0.62} ${y}H${x + 6}L${x - 3} ${y - h * 0.45}Z`, '#a9a69a'))
      out.push(P(`M${x + k} ${t}L${x - w * 0.19} ${y - h * 0.66}L${x - w * 0.07} ${y - h * 0.72}L${x} ${y - h * 0.56}L${x + w * 0.07} ${y - h * 0.7}L${x + w * 0.16} ${y - h * 0.64}Z`, '#f3f1ea'))
    })
    return out
  },
  field: (q) => {
    const out: Shape[] = [], c = ['#d9a63f', '#c08c2c', '#e6bd5e', '#b17d27', '#d19a35']
    for (let i = 0; i < 6; i++) {
      const y = -72 + i * 25, e = y + 27
      out.push(P(`M-66 ${y + 12}Q-10 ${y - 12} 66 ${y + 6}V${e + 6}Q-10 ${e - 12} -66 ${e + 12}Z`, cycle(c, i)))
      let d = ''
      for (let k = 0; k < 26; k++) { const x = -62 + k * 5, m = y + 14 - 14 * Math.sin((x + 66) / 132 * Math.PI); d += `M${x} ${m + 17}l${2 + q(3)} -${8 + q(5)}`; }
      out.push(P(d, 'none', i % 2 ? '#8b5d18' : '#a2701f', 1.5))
    }
    return out
  },
  pasture: (q) => {
    const out: Shape[] = [], c = ['#a7b85c', '#93a84d', '#829a45', '#718b3d', '#637d36']
    for (let i = 0; i < 5; i++) {
      const y = -46 + i * 26, x = q(70) - 35
      out.push(P(`M-70 ${y + 18}Q${x} ${y - 22} 70 ${y + 14}V80H-70Z`, c[i]))
      let b = '', s = ''
      for (let k = 0; k < 6; k++) { const bx = -56 + k * 21 + q(9), by = y + 14 + q(8); b += `M${bx} ${by}a4 4 0 1 1 8 0a4 4 0 1 1 7 2h-15z`; s += `M${bx - 1} ${by + 3}h17`; }
      if (i % 2) out.push(P(b, '#3f5a29'), P(s, 'none', 'rgba(25,40,15,0.5)', 2))
    }
    return out
  },
  clay: (q) => {
    const out: Shape[] = [], c = [['#cf8a58', '#9c5430'], ['#bf7546', '#8a4526'], ['#b2683c', '#783a20']]
    ;([[-32, -14, 44], [34, -8, 46], [2, 18, 52], [-42, 44, 42], [40, 52, 46], [-4, 74, 50]] as [number, number, number][]).forEach(([x, y, w], i) => {
      const h = 62 + q(12), k = cycle(c, i)
      out.push(P(`M${x - w} ${y}Q${x - w * 0.3} ${y - h} ${x + w * 0.15} ${y - h * 0.5}Q${x + w * 0.75} ${y - h * 0.4} ${x + w} ${y}Z`, k[0]))
      out.push(P(`M${x + w * 0.08} ${y - h * 0.52}Q${x + w * 0.75} ${y - h * 0.4} ${x + w} ${y}H${x + w * 0.1}Q${x + w * 0.35} ${y - h * 0.25} ${x + w * 0.08} ${y - h * 0.52}Z`, k[1]))
      out.push(P(`M${x - w * 0.62} ${y - 12}q${w * 0.3} -7 ${w * 0.62} 0M${x - w * 0.4} ${y - 22}q${w * 0.2} -6 ${w * 0.42} 0`, 'none', 'rgba(90,40,18,0.6)', 1.6))
    })
    return out
  },
  town: (q) => terrain.pasture(q).concat([
    P('M-46 44 L46 44 L60 58 L-40 60Z', 'rgba(20,30,10,0.45)'),
    P('M-30 4h22v-20l11-13 11 13v20h20V-6l9-10 9 10v36h-82z', '#8f8878'),
    P('M-34 -2l12-15 12 15zM-10 -14l12-19 13 19zM22 -4l11-15 12 15z', '#a13a26'),
    P('M3 -33l12 19H3zM33 -19l12 15H33zM-22 -17l12 15h-12z', '#6f2115'),
    P('M-48 12h8v6h7v-6h8v6h7v-6h8v6h7v-6h8v6h7v-6h8v6h7v-6h8v6h7v34h-90z', '#cbc3b0'),
    P('M-56 0h7v6h6v-6h7v46h-20zM38 0h7v6h6v-6h7v46h-20z', '#ded7c6'),
    P('M-44 6h8v40h-8zM50 6h8v40h-8z', '#928a78'),
    P('M-9 46V32a9 9 0 0 1 18 0v14z', '#2a1a10'),
    P('M-32 28h10M-26 36h10M18 30h10M24 38h9M-51 20h5M43 24h5', 'none', '#8f8674', 2)
  ])
}

/** Lays out the three rows of tiles. The call order matters, because every tile shares one random source. */
function buildTiles(): Tile[] {
  const q = seeded(77), out: Tile[] = []
  const land: Record<string, Terrain> = { t8: 'forest', t9: 'rock', t10: 'field', m8: 'town', m9: 'clay', b8: 'pasture', b9: 'field', b10: 'forest' }
  // Sand and surf on every edge that meets the sea.
  const shore: Record<string, string> = { t8: 'M0 71L-61.5 35.5V-35.5', m8: 'M-61.5 35.5V-35.5', b8: 'M-61.5 35.5V-35.5L0 -71' }
  const beach = (key: string): Shape[] => {
    const d = shore[key]
    return d ? [P(d, 'none', '#d9bd82', 24), P(d, 'none', '#f3e4bd', 13), P(d, 'none', '#e8f3f2', 6)] : []
  }
  const add = (key: string, x: number, y: number) => { const kind = land[key] || 'sea'; out.push({ at: `translate(${x} ${y})`, fill: `url(#t-${kind === 'town' ? 'pasture' : kind === 'sea' && key[0] !== 'm' ? 'deep' : kind})`, art: terrain[kind](q).concat(beach(key)) }); }
  for (let i = 0; i <= 10; i++) { add('t' + i, i * 128, 39); add('b' + i, i * 128, 261); }
  for (let i = 0; i < 10; i++) add('m' + i, 64 + i * 128, 150)
  return out
}

/** Extra tiles on each side of the map, enough for a very wide, short window. */
const EXTRA_COLUMNS = 17
const EXTRA_LAND: Terrain[] = ['forest', 'field', 'rock', 'pasture', 'clay']

/**
 * Sea to the left of the map and land to the right, for when the map is shorter than the window is wide.
 * It has its own random source, so the original tiles stay exactly as approved.
 */
function buildExtraTiles(): Tile[] {
  const q = seeded(53)
  const tile = (kind: Terrain, paint: string, x: number, y: number): Tile => ({
    at: `translate(${x} ${y})`,
    fill: `url(#t-${paint})`,
    art: terrain[kind](q),
  })
  // Neighbors always differ, because touching tiles are never a multiple of five apart in the list.
  const land = (step: number, x: number, y: number) => {
    const kind = cycle(EXTRA_LAND, step)
    return tile(kind, kind, x, y)
  }
  return Array.from({ length: EXTRA_COLUMNS }, (_, i) => {
    const left = -(i + 1) * 128
    const right = (i + 11) * 128
    return [
      tile('sea', 'deep', left, 39),
      tile('sea', 'sea', left + 64, 150),
      tile('sea', 'deep', left, 261),
      land(i * 2 + 4, right, 39),
      land(i * 2 + 3, right - 64, 150),
      land(i * 2 + 6, right, 261),
    ]
  }).flat()
}

/** Every tile on the map, painted once when the app loads. */
export const TILES = [...buildTiles(), ...buildExtraTiles()]
