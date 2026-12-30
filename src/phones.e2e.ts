import { expect, test, type Page } from '@playwright/test'
import { newGame } from './game/game'
import type { Game, Roll } from './game/types'
import { gameWith, openWith, PHONES, ships } from './e2e-helpers'

/** Enough rolls that the strip scrolls at every size. The last one gives the longest result text. */
const LONG_GAME: Game = {
  ...newGame(),
  history: [...Array.from({ length: 40 }, (_, i): Roll => [1 + (i % 6), 4, i < 5 ? 'ship' : 'trade']), [3, 4, 'politics']],
}
/** The tallest table: an attack, which adds "Watch the raid again". */
const LANDED: Game = { ...newGame(), history: [...LONG_GAME.history, [2, 2, 'ship'], [3, 4, 'ship']] }

test.use({ hasTouch: true, isMobile: true })

const headerButton = (page: Page, name: string | RegExp) =>
  page.locator('.header').getByRole('button', { name, exact: true })

/**
 * Scrolls the page itself, as a finger would. Playwright's own scrolling also moves boxes that people
 * can't scroll, such as the app when it cuts off its overflow, and that would hide the bug.
 */
const scrollPage = (page: Page, top: number) =>
  page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), top)

/** Checks that all of an element is inside the window, give or take a rounded pixel. */
async function expectFullyShown(page: Page, selector: string) {
  const { box, width, height } = await page.locator(selector).evaluate((el) => {
    const { left, right, top, bottom } = el.getBoundingClientRect()
    return { box: { left, right, top, bottom }, width: window.innerWidth, height: window.innerHeight }
  })
  expect(box.left, `${selector} left`).toBeGreaterThanOrEqual(-1)
  expect(box.top, `${selector} top`).toBeGreaterThanOrEqual(-1)
  expect(box.right, `${selector} right`).toBeLessThanOrEqual(width + 1)
  expect(box.bottom, `${selector} bottom`).toBeLessThanOrEqual(height + 1)
}

/** Checks that the header holds its title and buttons, that they all show, and that nothing covers them. */
async function expectClearHeader(page: Page) {
  // On a slow machine the page can finish loading before the app has drawn anything.
  await expect(page.locator('.header')).toBeVisible()
  const found = await page.evaluate(() => {
    const header = document.querySelector('.header') as HTMLElement
    const edge = header.getBoundingClientRect()
    const inside = [...header.querySelectorAll('h1, button')].map((el) => ({ el, box: el.getBoundingClientRect() }))
    const buttons = inside.filter(({ el }) => el.tagName === 'BUTTON')
    const problems: string[] = []
    for (const { el, box } of inside) {
      const name = el.textContent ?? ''
      if (box.top < edge.top - 1 || box.bottom > edge.bottom + 1) problems.push(`${name} spills out of the header`)
      if (box.left < 0 || box.top < 0 || box.right > innerWidth || box.bottom > innerHeight) problems.push(`${name} is off screen`)
    }
    for (const { el, box } of buttons) {
      // The middle and just inside each edge, where something laid over part of the button would show up.
      for (const [x, y] of [[0.5, 0.5], [0.5, 0.06], [0.5, 0.94], [0.06, 0.5], [0.94, 0.5]] as const) {
        const hit = document.elementFromPoint(box.left + box.width * x, box.top + box.height * y)
        if (!hit || !el.contains(hit)) problems.push(`${el.textContent} is covered at ${x}, ${y} by ${hit?.outerHTML.slice(0, 60)}`)
      }
    }
    for (const other of (header.parentElement as HTMLElement).children) {
      // The wood texture lies behind everything on purpose.
      if (other === header || other.classList.contains('grain')) continue
      if (other.getBoundingClientRect().top < edge.bottom - 1) problems.push(`${other.className} overlaps the header`)
    }
    return { problems, buttons: buttons.length }
  })
  expect(found).toEqual({ problems: [], buttons: 3 })
}

/**
 * Taps the middle of a header button by its place on screen, and checks that the finger lands on it.
 * WebKit moves a tap to the nearest button, so a covered one can still respond here.
 */
async function tapMiddle(page: Page, name: string | RegExp) {
  const button = headerButton(page, name)
  const box = await button.boundingBox()
  if (!box) throw new Error(`${name} is not on screen`)
  await button.evaluate((el) => {
    const note = (event: Event) => el.toggleAttribute('data-touched', el.contains(event.target as Node))
    document.addEventListener('touchstart', note, { capture: true, once: true })
  })
  await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2)
  // Found by the mark alone, since the tap may have changed the button's name.
  await expect(page.locator('.header [data-touched]'), `the finger lands on ${name}`).toHaveCount(1)
  await page.locator('.header [data-touched]').evaluate((el) => el.removeAttribute('data-touched'))
}

for (const [width, height] of PHONES) {
  test.describe(`on a ${width} x ${height} phone`, () => {
    test.use({ viewport: { width, height } })

    test('nothing covers the header, on either screen', async ({ page }) => {
      for (const game of [newGame(), LONG_GAME, LANDED]) {
        await openWith(page, game)
        await expectClearHeader(page)
        await headerButton(page, 'New game').evaluate((button: HTMLElement) => button.click())
        await expect(page.locator('.new-game')).toBeVisible()
        await expectClearHeader(page)
      }
    })

    test('every header button takes a tap', async ({ page }) => {
      await openWith(page, LANDED)
      await tapMiddle(page, /^Sound/)
      await expect(headerButton(page, 'Sound off')).toBeVisible()
      await tapMiddle(page, 'New game')
      await expect(page.locator('.new-game')).toBeVisible()
      await tapMiddle(page, /^Sound/)
      await expect(headerButton(page, 'Sound on')).toBeVisible()
      await tapMiddle(page, 'Table')
      await expect(page.locator('.map')).toBeVisible()
    })

    test('Roll shows without scrolling, and the whole history track can be scrolled to', async ({ page }) => {
      for (const game of [newGame(), LONG_GAME, LANDED]) {
        await openWith(page, game)
        await expectFullyShown(page, '.button-roll')
        await scrollPage(page, 100_000)
        await expectFullyShown(page, '.history')
        await expectFullyShown(page, '.strip')
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
      }
      // The oldest roll, at the far end of the strip.
      await page.locator('.strip').evaluate((el) => el.scrollTo({ left: -100_000, behavior: 'instant' }))
      await expectFullyShown(page, '.stop:last-child')
    })

    test('the whole New game screen can be scrolled to', async ({ page }) => {
      await openWith(page, LONG_GAME)
      await headerButton(page, 'New game').evaluate((button: HTMLElement) => button.click())
      await scrollPage(page, 100_000)
      await expectFullyShown(page, '.button-start')
      await expectFullyShown(page, '.start .hint')
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
    })

    test('the raid fills the window and Skip takes a tap', async ({ page }) => {
      await openWith(page, gameWith(ships(7), [5, 3, 'trade']))
      await page.getByRole('button', { name: 'Watch the raid again' }).tap()
      await expect(page.locator('.raid-run')).toBeVisible()
      const raid = await page.locator('.raid').boundingBox()
      expect(raid).toEqual({ x: 0, y: 0, width, height })
      // It lands oversized, then settles into place.
      await expect(() => expectFullyShown(page, '.raid-title')).toPass({ timeout: 5000 })
      await expectFullyShown(page, '.raid-skip')
      await page.getByRole('button', { name: 'Skip' }).tap()
      await expect(page.getByRole('dialog')).toHaveCount(0)
      // Reaching the replay button scrolled the page down.
      await scrollPage(page, 0)
      await expectClearHeader(page)
    })
  })
}
