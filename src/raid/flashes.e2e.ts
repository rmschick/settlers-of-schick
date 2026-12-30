import { expect, test, type Page } from '@playwright/test'
import { gameWith, openWith, ships } from '../e2e-helpers'
import { SCREEN, worstFlashing } from './e2e-flashes'

/** WCAG 2.3.1 allows a quarter of the block. We stay well below it. */
const WCAG_LIMIT = 0.25
const OUR_LIMIT = 0.15

/** Opens the raid with the clock stopped, so it can be stepped through slowly. */
async function openRaid(page: Page) {
  await page.setViewportSize(SCREEN)
  await page.clock.install()
  await openWith(page, gameWith(ships(7), [5, 3, 'ship']))
  await page.evaluate(() => document.fonts.ready)
  await page.clock.pauseAt(Date.now() + 60_000)
  await page.getByRole('button', { name: 'Watch the raid again' }).click()
  await expect(page.getByRole('dialog')).toBeVisible()
}

/** The message shows the number and the moment when a check fails. */
const describe = ({ share, at }: { share: number; at: number }) =>
  `${(share * 100).toFixed(1)}% of a block flashes too often at ${at.toFixed(2)} s`

test.describe('flashing', () => {
  test.describe.configure({ timeout: 120_000 })

  // The whole raid, in parts that run side by side. They overlap, because each needs a second to fill its count.
  for (const [from, to] of [[0, 3.4], [2.2, 5.6], [4.4, 7.8], [6.6, 10.5]] as const) {
    test(`the raid does not flash too much from ${from} to ${to} seconds`, async ({ page }) => {
      await openRaid(page)
      const worst = await worstFlashing(page, from, to)
      expect(worst.share, describe(worst)).toBeLessThanOrEqual(OUR_LIMIT)
      // A still or blank picture would measure nothing at all.
      expect(worst.share, describe(worst)).toBeGreaterThan(0)
    })
  }

  // Proof that the measuring works: the prototype's fast shakes go over the limit.
  for (const [name, from, to] of [['first', 2.8, 4.2], ['second', 6.2, 7.9]] as const) {
    test(`the old ${name} shake is caught`, async ({ page }) => {
      await openRaid(page)
      await page.addStyleTag({
        content: '.raid-run .raid-shake { animation: quake 0.35s 3s 3, quake 0.3s 6.3s 5 !important }',
      })
      const worst = await worstFlashing(page, from, to)
      expect(worst.share, describe(worst)).toBeGreaterThan(WCAG_LIMIT)
    })
  }
})
