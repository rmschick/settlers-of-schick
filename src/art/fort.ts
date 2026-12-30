import { P, type Shape } from './shape'

// Copied from the prototype, short names and all.

/** The tools for painting stonework. Each call adds to one list of shapes. */
function mason() {
  const out: Shape[] = []
  // Battlements: n merlons across the top of a block.
  const block = (x: number, y: number, w: number, h: number, n: number, f: string) => {
    const m = w / (2 * n - 1); let d = `M${x} ${y + h}V${y}`
    for (let i = 0; i < n; i++) d += `h${m}v${i < n - 1 ? 12 : 0}${i < n - 1 ? `h${m}v-12` : ''}`
    out.push(P(d + `V${y + h}Z`, f))
  }
  const courses = (x: number, y: number, w: number, h: number) => { let d = ''; for (let k = 0; k < h / 17 - 1; k++) for (let i = 0; i < w / 34; i++) { const cx = x + 6 + i * 34 + (k % 2) * 13; if (cx + 15 < x + w) d += `M${cx} ${y + 26 + k * 17}h15`; } out.push(P(d, 'none', 'rgba(15,8,12,0.4)', 2)); }
  const tower = (x: number, y: number, w: number, base: number, roof: number) => {
    block(x, y, w, base - y, 4, '#8d6858'); block(x + w * 0.55, y, w * 0.45, base - y, 2, '#46343a')
    courses(x, y, w, base - y)
    if (roof) out.push(P(`M${x - 7} ${y + 3}L${x + w / 2} ${y - roof}L${x + w + 7} ${y + 3}Z`, '#8c2f22'), P(`M${x + w / 2} ${y - roof}L${x + w + 7} ${y + 3}H${x + w * 0.56}Z`, '#4a1719'))
    out.push(P(`M${x + w * 0.3} ${y + 62}v-17a7 7 0 0 1 14 0v17z`, '#ffc961'))
  }
  return { out, block, courses, tower }
}

/** The castle in the raid scene. */
export const FORT = (() => {
  const { out, block, courses, tower } = mason()
  tower(1010, 228, 112, 600, 92)
  block(800, 452, 440, 148, 14, '#6d5250'); courses(800, 452, 440, 148)
  tower(752, 384, 82, 606, 66); tower(1196, 372, 84, 600, 70); tower(914, 366, 112, 604, 0)
  out.push(P('M944 604v-62a26 26 0 0 1 52 0v62z', '#1a0c0c'), P('M953 604v-66M970 604v-80M987 604v-66M944 552h52M944 578h52', 'none', '#7a5135', 4))
  out.push(P('M970 354v-62', 'none', '#1a0c0c', 5), P('M972 294l50 12l-50 16z', '#c23a28'))
  return out
})()

/**
 * More wall and towers to the right of the castle, for windows wider than the painting.
 * It starts behind the castle's last tower and uses the same stones.
 */
export const EXTRA_WALL = (() => {
  const { out, block, courses, tower } = mason()
  const merlons = 100
  const width = (440 / 27) * (2 * merlons - 1)
  block(1240, 452, width, 148, merlons, '#6d5250')
  courses(1240, 452, width, 148)
  for (let x = 1690; x < 1240 + width - 100; x += 500) tower(x, 384, 84, 600, 70)
  return out
})()
