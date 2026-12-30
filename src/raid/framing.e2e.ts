import { expect, test, type Page } from '@playwright/test'
import { gameWith, openWith, PHONES, ships } from '../e2e-helpers'

const SIZES = [[1280, 585], [1366, 650], [1536, 730], [1920, 1080], [390, 844], [844, 390]] as const

/** Opens the raid and stops its picture, so it can be moved to any moment. */
async function openRaid(page: Page, width: number, height: number) {
  await page.setViewportSize({ width, height })
  await openWith(page, gameWith(ships(7), [5, 3, 'ship']))
  await page.evaluate(() => document.fonts.ready)
  await page.getByRole('button', { name: 'Watch the raid again' }).click()
  await expect(page.getByRole('dialog')).toBeVisible()
}

/** Holds every animation in the scene at this many seconds. */
const holdAt = (page: Page, seconds: number) =>
  page.getByRole('dialog').evaluate((scene, ms) => {
    for (const animation of scene.getAnimations({ subtree: true })) {
      animation.pause()
      animation.currentTime = ms
    }
  }, seconds * 1000)

/** Where everything is on screen. */
const measure = (page: Page) =>
  page.evaluate(() => {
    /** The smallest box around everything that matches. */
    const around = (selector: string) => {
      const boxes = [...document.querySelectorAll(selector)].map((el) => el.getBoundingClientRect())
      return {
        count: boxes.length,
        left: Math.min(...boxes.map((b) => b.left)),
        right: Math.max(...boxes.map((b) => b.right)),
        top: Math.min(...boxes.map((b) => b.top)),
        bottom: Math.max(...boxes.map((b) => b.bottom)),
      }
    }
    // The words themselves, since the heading's own box is as wide as the window.
    const words = document.createRange()
    words.selectNodeContents(document.querySelector('.raid-title') as Element)
    const { left, right, top, bottom } = words.getBoundingClientRect()
    const scale = (document.querySelector('.raid-picture') as SVGSVGElement).getScreenCTM() as DOMMatrix
    return {
      title: { left, right, top, bottom },
      // The ship without its raiders, who are ashore by now.
      ship: around('.raid-ship > :not(.raid-raider)'),
      raiders: around('.raid-raider'),
      castle: around('.raid-castle > *, .raid-flame'),
      sky: around('.raid-sky'),
      sea: around('.raid-sea'),
      sand: around('.raid-sand'),
      topBar: around('.raid-bar-top'),
      bottomBar: around('.raid-bar-bottom'),
      skip: around('.raid-skip'),
      stretch: scale.a / scale.d,
    }
  })

type Box = { left: number; right: number; top: number; bottom: number }
const overlap = (a: Box, b: Box) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom

for (const [width, height] of [...SIZES, ...PHONES]) {
  test(`the raid shows everything at ${width} x ${height}`, async ({ page }) => {
    await openRaid(page, width, height)
    // Near the end, then at the very end of the slow zoom.
    for (const seconds of [9, 10.45]) {
      await holdAt(page, seconds)
      const at = await measure(page)
      expect(at.raiders.count).toBe(16)
      for (const part of [at.ship, at.raiders, at.castle]) {
        expect(part.left).toBeGreaterThanOrEqual(0)
        expect(part.right).toBeLessThanOrEqual(width)
        expect(part.top).toBeGreaterThanOrEqual(at.topBar.bottom)
        expect(part.bottom).toBeLessThanOrEqual(at.bottomBar.top)
        expect(overlap(at.title, part)).toBe(false)
      }
      // Sand shows under the raiders' feet.
      expect(at.sand.top).toBeLessThan(at.raiders.bottom)
      expect(at.bottomBar.top - at.raiders.bottom).toBeGreaterThan(3)
      expect(at.title.top).toBeGreaterThanOrEqual(at.topBar.bottom)
      expect(at.title.left).toBeGreaterThanOrEqual(0)
      expect(at.title.right).toBeLessThanOrEqual(width)
      expect(at.stretch).toBeCloseTo(1, 5)
    }
  })

  test(`the raid has slim bars and Skip fits at ${width} x ${height}`, async ({ page }) => {
    await openRaid(page, width, height)
    await holdAt(page, 9)
    const { topBar, bottomBar, skip } = await measure(page)
    expect(topBar.bottom).toBeLessThanOrEqual(height * 0.08)
    expect(height - bottomBar.top).toBeLessThanOrEqual(Math.max(height * 0.12, 57))
    expect(skip.bottom - skip.top).toBeGreaterThanOrEqual(44)
    expect(skip.top).toBeGreaterThanOrEqual(bottomBar.top)
    expect(skip.bottom).toBeLessThanOrEqual(bottomBar.bottom)
  })
}

test('no edge of the raid ever shows', async ({ page }) => {
  // The approved size, then very wide, very short and very tall windows.
  for (const [width, height] of [...SIZES, [1280, 860], [3440, 1000], [2560, 520], [320, 900]] as const) {
    await openRaid(page, width, height)
    // Sailing in, both crashes in the middle of a shake, and the end of the zoom.
    for (const seconds of [0.1, 1.5, 3.07, 3.14, 6.36, 6.42, 10.45]) {
      await holdAt(page, seconds)
      const { sky, sea, sand } = await measure(page)
      for (const part of [sky, sea]) {
        expect(part.left).toBeLessThan(0)
        expect(part.right).toBeGreaterThan(width)
      }
      expect(sky.top).toBeLessThan(0)
      expect(sky.bottom).toBeGreaterThan(sea.top)
      expect(sea.bottom).toBeGreaterThan(height)
      expect(sand.right).toBeGreaterThan(width)
      expect(sand.bottom).toBeGreaterThan(height)
    }
    await page.keyboard.press('Escape')
  }
})

test('the title never passes over the ship or castle as it lands', async ({ page }) => {
  for (const [width, height] of SIZES) {
    await openRaid(page, width, height)
    for (const seconds of [0.95, 1.1, 1.3, 1.6]) {
      await holdAt(page, seconds)
      const { title, ship, castle } = await measure(page)
      expect(title.bottom).toBeLessThanOrEqual(castle.top)
      expect(overlap(title, ship)).toBe(false)
    }
  }
})
