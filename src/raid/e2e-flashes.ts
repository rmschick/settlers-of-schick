import type { Page } from '@playwright/test'

/** The window WCAG measures in, and the block of it that matters: about 10 degrees of a person's sight. */
export const SCREEN = { width: 1024, height: 768 }
const BLOCK = { width: 341, height: 256 }
const FRAMES_PER_SECOND = 60

/** What the measuring page remembers between pictures. */
type Meter = {
  /** Adds one picture, and gives the largest share of any block that is flashing too often. */
  add: (png: string) => Promise<number>
}
type MeterWindow = Window & { meter: Meter }

/**
 * Sets up a blank page that counts flashes the way WCAG 2.3.1 defines them. A flash is a pair of opposite
 * changes in brightness of at least 10%, where the darker side is below 80%. A pixel flashes too often when it
 * has more than three in one second.
 */
async function openMeter(page: Page, { width, height } = SCREEN) {
  await page.evaluate(
    ([width, height, blockWidth, blockHeight, second]) => {
      const LIMIT = 8 // Changes. Four flashes, the first number that is more than three.
      const size = width * height
      const canvas = new OffscreenCanvas(width, height)
      const context = canvas.getContext('2d', { willReadFrequently: true })
      if (!context) throw new Error('No canvas')
      const linear = Array.from({ length: 256 }, (_, value) => {
        const part = value / 255
        return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4
      })
      // For each pixel: the brightest or darkest point since it last turned, which way it is going,
      // and the pictures its last eight changes were in.
      const turn = new Float32Array(size)
      const way = new Int8Array(size)
      const changes = new Int32Array(size * LIMIT).fill(-1_000_000)
      const next = new Uint8Array(size)
      const sums = new Int32Array((width + 1) * (height + 1))
      let picture = 0

      const add = async (png: string) => {
        const image = await createImageBitmap(await (await fetch(`data:image/png;base64,${png}`)).blob())
        if (image.width !== width || image.height !== height) throw new Error('Wrong picture size')
        context.drawImage(image, 0, 0)
        const { data } = context.getImageData(0, 0, width, height)
        for (let i = 0; i < size; i++) {
          const light =
            0.2126 * linear[data[i * 4]!]! + 0.7152 * linear[data[i * 4 + 1]!]! + 0.0722 * linear[data[i * 4 + 2]!]!
          const from = turn[i]!
          if (picture === 0) turn[i] = light
          else if (way[i]! * (light - from) > 0) turn[i] = light
          else if (Math.abs(light - from) >= 0.1 && Math.min(light, from) < 0.8) {
            way[i] = light > from ? 1 : -1
            turn[i] = light
            changes[i * LIMIT + next[i]!] = picture
            next[i] = (next[i]! + 1) % LIMIT
          }
        }
        // Running totals, so any block can be added up in one step.
        for (let y = 0; y < height; y++) {
          let row = 0
          for (let x = 0; x < width; x++) {
            const i = y * width + x
            // The oldest of the last eight changes was less than a second ago.
            if (picture - changes[i * LIMIT + next[i]!]! < second) row++
            sums[(y + 1) * (width + 1) + x + 1] = sums[y * (width + 1) + x + 1]! + row
          }
        }
        let most = 0
        for (let y = blockHeight; y <= height; y++) {
          for (let x = blockWidth; x <= width; x++) {
            const at = (row: number, column: number) => sums[row * (width + 1) + column]!
            const total = at(y, x) - at(y - blockHeight, x) - at(y, x - blockWidth) + at(y - blockHeight, x - blockWidth)
            if (total > most) most = total
          }
        }
        picture++
        return most / (blockWidth * blockHeight)
      }
      ;(window as unknown as MeterWindow).meter = { add }
    },
    [width, height, BLOCK.width, BLOCK.height, FRAMES_PER_SECOND] as const,
  )
}

/**
 * Steps through part of the open raid, 60 pictures a second, and gives the largest share of any block that
 * flashed too often, with the moment it happened. Times are in seconds. The first second only fills the count.
 */
export async function worstFlashing(raid: Page, from: number, to: number, screen = SCREEN) {
  const meter = await raid.context().newPage()
  await openMeter(meter, screen)
  const animations = await raid.evaluateHandle(() => {
    const all = document.querySelector('.raid')?.getAnimations({ subtree: true }) ?? []
    for (const animation of all) animation.pause()
    return all
  })
  let worst = { share: 0, at: from }
  for (let frame = Math.round(from * FRAMES_PER_SECOND); frame <= to * FRAMES_PER_SECOND; frame++) {
    const at = frame / FRAMES_PER_SECOND
    await animations.evaluate((all, ms) => {
      for (const animation of all) animation.currentTime = ms
    }, at * 1000)
    const png = (await raid.screenshot({ scale: 'css' })).toString('base64')
    const share = await meter.evaluate((picture) => (window as unknown as MeterWindow).meter.add(picture), png)
    if (share > worst.share) worst = { share, at }
  }
  // If the raid had closed, the rest of the pictures would be of the table.
  if (!(await raid.locator('.raid-run').count())) throw new Error('The raid closed while it was being measured')
  await meter.close()
  return worst
}
