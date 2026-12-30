import type { JSHandle, Page } from '@playwright/test'

/** The block of the window that matters to WCAG: about 10 degrees of a person's sight. */
const BLOCK = { width: 341, height: 256 }
const FRAMES_PER_SECOND = 60

/** The size of the window the raid plays in. */
export type Screen = { width: number; height: number }

/** The largest share of any block that has flashed too often in the last second, by brightness and by red. */
type Shares = { bright: number; red: number }

/** One picture of the raid, with its time in seconds. */
export type Picture = Shares & { at: number }

/** Adds one picture to the count. */
type Add = (png: string) => Promise<Shares>

/**
 * Sets up a blank page that counts flashes the way WCAG 2.3.1 defines them. A flash is a pair of opposite
 * changes, and a pixel flashes too often when it has more than three in one second.
 *
 * - Brightness: each change is at least 10%, and its darker side is below 80%.
 * - Red: each change is to or from a saturated red, where R / (R + G + B) is at least 0.8, and moves more
 *   than 0.2 on the CIE 1976 color chart.
 */
const openMeter = (page: Page, { width, height }: Screen): Promise<JSHandle<Add>> =>
  page.evaluateHandle(
    ([width, height, blockWidth, blockHeight, second]) => {
      const LIMIT = 8 // Changes. Four flashes, the first number that is more than three.
      const size = width * height
      const context = new OffscreenCanvas(width, height).getContext('2d', { willReadFrequently: true })
      if (!context) throw new Error('No canvas')
      const linear = Float32Array.from({ length: 256 }, (_, value) => {
        const part = value / 255
        return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4
      })

      /** Remembers which pictures each pixel's last eight changes were in, and finds the worst block. */
      const counter = () => {
        const changes = new Int32Array(size * LIMIT).fill(-1_000_000)
        const next = new Uint8Array(size)
        const sums = new Int32Array((width + 1) * (height + 1))
        return {
          change: (i: number, picture: number) => {
            changes[i * LIMIT + next[i]!] = picture
            next[i] = (next[i]! + 1) % LIMIT
          },
          worst: (picture: number) => {
            // Running totals, so any block can be added up in one step.
            const line = width + 1
            let most = 0
            for (let y = 1; y <= height; y++) {
              let row = 0
              for (let x = 1; x <= width; x++) {
                const i = (y - 1) * width + x - 1
                // The oldest of the last eight changes was less than a second ago.
                if (picture - changes[i * LIMIT + next[i]!]! < second) row++
                const here = y * line + x
                sums[here] = sums[here - line]! + row
                if (y < blockHeight || x < blockWidth) continue
                const above = here - blockHeight * line
                const total = sums[here] - sums[above]! - sums[here - blockWidth]! + sums[above - blockWidth]!
                if (total > most) most = total
              }
            }
            return most / (blockWidth * blockHeight)
          },
        }
      }

      // Brightness: the brightest or darkest point since the pixel last turned, and which way it is going.
      const bright = counter()
      const peak = new Float32Array(size)
      const way = new Int8Array(size)
      // Red: the color at the last turn, and the color furthest from it since. Each is a point on the chart.
      const red = counter()
      const [turnU, turnV, farU, farV] = [0, 1, 2, 3].map(() => new Float32Array(size)) as [
        Float32Array, Float32Array, Float32Array, Float32Array,
      ]
      const farIsRed = new Uint8Array(size)
      const seen = new Uint32Array(size)
      let picture = 0

      return async (png: string) => {
        const image = await createImageBitmap(await (await fetch(`data:image/png;base64,${png}`)).blob())
        if (image.width !== width || image.height !== height) throw new Error('Wrong picture size')
        context.drawImage(image, 0, 0)
        const pixels = new Uint32Array(context.getImageData(0, 0, width, height).data.buffer)
        for (let i = 0; i < size; i++) {
          const pixel = pixels[i]!
          // Nothing can change where the color hasn't.
          if (picture > 0 && pixel === seen[i]) continue
          seen[i] = pixel
          const r = linear[pixel & 255]!
          const g = linear[(pixel >> 8) & 255]!
          const b = linear[(pixel >> 16) & 255]!

          const light = 0.2126 * r + 0.7152 * g + 0.0722 * b
          const from = peak[i]!
          if (picture === 0 || way[i]! * (light - from) > 0) peak[i] = light
          else if (Math.abs(light - from) >= 0.1 && Math.min(light, from) < 0.8) {
            way[i] = light > from ? 1 : -1
            peak[i] = light
            bright.change(i, picture)
          }

          // Black has no color of its own, so it counts as gray.
          const sum = r + g + b
          const x = 0.4124 * r + 0.3576 * g + 0.1805 * b
          const z = 0.0193 * r + 0.1192 * g + 0.9505 * b
          const under = x + 15 * light + 3 * z
          const u = sum ? (4 * x) / under : 0.1978
          const v = sum ? (9 * light) / under : 0.4683
          const isRed = sum > 0 && r / sum >= 0.8 ? 1 : 0
          if (picture === 0) {
            turnU[i] = farU[i] = u
            turnV[i] = farV[i] = v
            farIsRed[i] = isRed
          } else if ((isRed || farIsRed[i]) && Math.hypot(u - farU[i]!, v - farV[i]!) > 0.2) {
            turnU[i] = farU[i]!
            turnV[i] = farV[i]!
            farU[i] = u
            farV[i] = v
            farIsRed[i] = isRed
            red.change(i, picture)
          } else if (Math.hypot(u - turnU[i]!, v - turnV[i]!) > Math.hypot(farU[i]! - turnU[i]!, farV[i]! - turnV[i]!)) {
            farU[i] = u
            farV[i] = v
            farIsRed[i] = isRed
          }
        }
        const shares = { bright: bright.worst(picture), red: red.worst(picture) }
        picture++
        return shares
      }
    },
    [width, height, BLOCK.width, BLOCK.height, FRAMES_PER_SECOND] as const,
  )

/** Takes pictures of a page. Chrome has a much faster way, with the same result. */
async function camera(page: Page): Promise<() => Promise<string>> {
  if (page.context().browser()?.browserType().name() !== 'chromium') {
    return async () => (await page.screenshot({ scale: 'css' })).toString('base64')
  }
  const devtools = await page.context().newCDPSession(page)
  return async () => (await devtools.send('Page.captureScreenshot', { format: 'png', optimizeForSpeed: true })).data
}

/**
 * Steps through part of the open raid, 60 pictures a second, and measures the flashing at each one.
 * Times are in seconds. The first second only fills the count.
 */
export async function measureFlashing(raid: Page, from: number, to: number): Promise<Picture[]> {
  const screen = raid.viewportSize()
  if (!screen) throw new Error('The raid needs a window size')
  const page = await raid.context().newPage()
  const meter = await openMeter(page, screen)
  const takePicture = await camera(raid)
  const animations = await raid.evaluateHandle(() => {
    const all = document.querySelector('.raid')?.getAnimations({ subtree: true }) ?? []
    for (const animation of all) animation.pause()
    return all
  })
  const pictures: Picture[] = []
  for (let frame = Math.round(from * FRAMES_PER_SECOND); frame <= to * FRAMES_PER_SECOND; frame++) {
    const at = frame / FRAMES_PER_SECOND
    await animations.evaluate((all, ms) => {
      for (const animation of all) animation.currentTime = ms
    }, at * 1000)
    pictures.push({ at, ...(await meter.evaluate((add, png) => add(png), await takePicture())) })
  }
  // If the raid had closed, the rest of the pictures would be of the table.
  if (!(await raid.locator('.raid-run').count())) throw new Error('The raid closed while it was being measured')
  await page.close()
  return pictures
}
