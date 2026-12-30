import { expect, test, type Page } from '@playwright/test'
import { gameWith, openWith, ships } from '../e2e-helpers'
import { measureFlashing, type Picture, type Screen } from './e2e-flashes'

/** WCAG 2.3.1 allows a quarter of the block, in a 1024 x 768 window. There we stay well below it. */
const WCAG_LIMIT = 0.25
const OUR_LIMIT = 0.15
const WCAG_SCREEN = { width: 1024, height: 768 }

/** Bigger windows, where the same block holds less of the scene. They stay under WCAG's own limit. */
const BIG_SCREENS = [
  { width: 1366, height: 650 },
  { width: 1536, height: 730 },
  { width: 1920, height: 1080 },
]

/** Opens the raid with the clock stopped, so it can be stepped through slowly. */
async function openRaid(page: Page, screen: Screen, css?: string) {
  await page.setViewportSize(screen)
  await page.clock.install()
  await openWith(page, gameWith(ships(7), [5, 3, 'ship']))
  await page.evaluate(async () => void (await document.fonts.ready))
  await page.clock.pauseAt(Date.now() + 60_000)
  await page.getByRole('button', { name: 'Watch the raid again' }).click()
  await expect(page.getByRole('dialog')).toBeVisible()
  if (css) await page.addStyleTag({ content: css })
}

/** The worst moment, by brightness or by red. */
const worst = (pictures: Picture[], kind: 'bright' | 'red') =>
  pictures.reduce((most, picture) => (picture[kind] > most[kind] ? picture : most))

/** Checks both kinds of flashing. The message gives the number and the moment. */
function expectCalm(pictures: Picture[], limit: number) {
  for (const kind of ['bright', 'red'] as const) {
    const { at, [kind]: share } = worst(pictures, kind)
    expect(share, `${kind}: ${(share * 100).toFixed(1)}% of a block at ${at.toFixed(2)} s`).toBeLessThan(limit)
  }
  // A still or blank picture would measure nothing at all.
  expect(worst(pictures, 'bright').bright).toBeGreaterThan(0)
}

test.describe('flashing', () => {
  test.describe.configure({ timeout: 240_000 })
  // Taking hundreds of pictures in WebKit takes GitHub's machine over ten minutes. Run it on your own computer.
  test.skip(({ browserName }) => browserName === 'webkit' && Boolean(process.env.CI), 'Too slow in WebKit on CI')

  // The whole raid, in parts that run side by side. They overlap, because each needs a second to fill its count.
  for (const [from, to] of [[0, 3.4], [2.2, 5.6], [4.4, 7.8], [6.6, 10.5]] as const) {
    test(`the raid stays under our limit from ${from} to ${to} seconds`, async ({ page }) => {
      await openRaid(page, WCAG_SCREEN)
      expectCalm(await measureFlashing(page, from, to), OUR_LIMIT)
    })
  }

  // Only the moments that measured highest, because big pictures are slow.
  for (const screen of BIG_SCREENS) {
    for (const [name, from, to] of [['sailing in', 0.5, 1.9], ['first shake', 2.9, 4.15], ['second shake', 6.2, 7.75]] as const) {
      test(`the ${name} stays under the WCAG limit at ${screen.width} x ${screen.height}`, async ({ page }) => {
        await openRaid(page, screen)
        expectCalm(await measureFlashing(page, from, to), WCAG_LIMIT)
      })
    }
  }

  // Proof that the measuring works: what we replaced goes over the limit, and so does a blinking red.
  const OLD_SHAKES = '.raid-run .raid-shake { animation: quake 0.35s 3s 3, quake 0.3s 6.3s 5 !important }'
  const OLD_SHIP = `@keyframes old { from { transform: translate(-900px, 0) } }
    .raid-run .raid-sail { animation: old 3.1s cubic-bezier(0.2, 0.55, 0.4, 1) backwards !important }`
  const BLINKING_RED = `@keyframes blink { 0%, 49% { opacity: 0 } 50%, 100% { opacity: 1 } }
    .raid-run .raid-flash { background: #ff0000; animation: blink 0.2s infinite !important }`
  for (const [name, kind, screen, css, from, to] of [
    ['old first shake', 'bright', WCAG_SCREEN, OLD_SHAKES, 2.9, 4.15],
    ['old second shake', 'bright', WCAG_SCREEN, OLD_SHAKES, 6.2, 7.75],
    ['old ship, in a big window,', 'bright', BIG_SCREENS[2]!, OLD_SHIP, 0.5, 1.9],
    ['blinking red', 'red', WCAG_SCREEN, BLINKING_RED, 0, 1.3],
  ] as const) {
    test(`the ${name} is caught`, async ({ page }) => {
      await openRaid(page, screen, css)
      expect(worst(await measureFlashing(page, from, to), kind)[kind]).toBeGreaterThan(WCAG_LIMIT)
    })
  }
})
