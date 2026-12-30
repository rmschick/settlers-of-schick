import { expect, test, type Page } from '@playwright/test'
import { newGame } from '../game/game'
import type { Game, Roll } from '../game/types'
import { openWith, rollButton } from './e2e-helpers'

/** A full history track, then the longest result text: a gate and a 7 before the first attack. */
const LONGEST: Game = {
  ...newGame(),
  history: [...Array.from({ length: 40 }, (_, i): Roll => [1 + (i % 6), 4, i < 5 ? 'ship' : 'trade']), [3, 4, 'politics']],
}

/** Stands in for the Table, New game and sound buttons until steps 3 and 4 add them. */
async function addHeaderButtons(page: Page) {
  await page.locator('.header').evaluate((header) => {
    for (const width of [71, 106, 122]) {
      const button = document.createElement('div')
      button.style.cssText = `width: ${width}px; height: 44px`
      header.append(button)
    }
  })
}

/** How far the page can scroll each way. */
const overflow = (page: Page) =>
  page.evaluate(() => ({
    down: document.documentElement.scrollHeight - window.innerHeight,
    across: document.documentElement.scrollWidth - window.innerWidth,
  }))

/** Checks that the whole map picture is shown, with the same scale both ways. */
async function expectWholeMap(page: Page) {
  const map = await page.locator('.map-ship').evaluate((svg: SVGSVGElement) => {
    const { a: across, d: down } = svg.getScreenCTM() as DOMMatrix
    return { across, down, width: svg.clientWidth, height: svg.clientHeight }
  })
  expect(map.across).toBeCloseTo(map.down, 5)
  expect(1280 * map.across).toBeLessThanOrEqual(map.width + 1)
  expect(300 * map.down).toBeLessThanOrEqual(map.height + 1)
}

/** Checks the smallest button and the smallest text on the screen. */
async function expectReadable(page: Page) {
  const smallest = await page.evaluate(() => {
    const buttons = [...document.querySelectorAll('button')].map((b) => b.getBoundingClientRect().height)
    const texts = [...document.querySelectorAll('.app *')].filter((el) =>
      [...el.childNodes].some((node) => node.nodeType === Node.TEXT_NODE && node.textContent?.trim()),
    )
    return {
      button: Math.min(...buttons),
      text: Math.min(...texts.map((el) => parseFloat(getComputedStyle(el).fontSize))),
    }
  })
  expect(smallest.button).toBeGreaterThanOrEqual(44)
  expect(smallest.text).toBeGreaterThanOrEqual(16)
}

for (const [width, height] of [[1280, 585], [1366, 650], [1536, 730], [1280, 720], [1920, 950], [1920, 1080]] as const) {
  test(`the whole table fits at ${width} x ${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await openWith(page, LONGEST)
    await addHeaderButtons(page)
    await expect(page.getByText('The robber stays put until the first attack.').first()).toBeInViewport({ ratio: 1 })
    expect(await overflow(page)).toEqual({ down: 0, across: 0 })
    for (const part of ['.header', '.map', '.tray', '.result', '.button-undo', '.ships-left', '.history', '.strip']) {
      await expect(page.locator(part)).toBeInViewport({ ratio: 1 })
    }
    await expect(rollButton(page)).toBeInViewport({ ratio: 1 })
    await expectWholeMap(page)
    await expectReadable(page)
  })
}

for (const [width, height] of [[390, 844], [390, 664], [375, 553], [844, 390]] as const) {
  test(`Roll shows without scrolling on a ${width} x ${height} phone`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await openWith(page, LONGEST)
    await addHeaderButtons(page)
    await expect(rollButton(page)).toBeInViewport({ ratio: 1 })
    expect((await overflow(page)).across).toBe(0)
    await expectWholeMap(page)
    await expectReadable(page)
    await page.locator('.history').scrollIntoViewIfNeeded()
    // A scrolled page can stop a fraction of a pixel short.
    await expect(page.locator('.history')).toBeInViewport({ ratio: 0.99 })
  })
}

test('keeps the approved sizes when there is enough height', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 860 })
  await openWith(page, LONGEST)
  const height = (part: string) => page.locator(part).evaluate((el) => (el as HTMLElement).offsetHeight)
  expect(await height('.map')).toBe(300)
  expect(await height('.total')).toBe(160)
  expect(await height('.die-red')).toBe(136)
  expect(await height('.button-roll')).toBe(76)
})

test('the table grows on a large window, and the map keeps to about a third', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 })
  await openWith(page, LONGEST)
  const size = (part: string) =>
    page.locator(part).evaluate((el) => ({
      height: (el as HTMLElement).offsetHeight,
      text: parseFloat(getComputedStyle(el).fontSize),
    }))
  expect((await size('.die-red')).height).toBeGreaterThan(170)
  expect((await size('.total')).height).toBeGreaterThan(200)
  expect((await size('.button-roll')).height).toBeGreaterThan(90)
  expect((await size('.result p')).text).toBeGreaterThan(24)
  const map = (await size('.map')).height / 1080
  expect(map).toBeGreaterThan(0.3)
  expect(map).toBeLessThan(0.36)
})
