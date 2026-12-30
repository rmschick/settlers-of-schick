import { readFile, readdir } from 'node:fs/promises'
import { expect, test as base, type BrowserContext, type Page } from '@playwright/test'
import { build, type Plugin } from 'vite'
import { BASE, startSite } from './e2e-site'
import { gameWith, KEY, rollButton, savedGame, ships } from './e2e-helpers'
import { listen, loudness } from './sound/e2e-listen'

/** Each test gets its own copy of the site, so it can switch it off or update it. */
const test = base.extend<{ site: Awaited<ReturnType<typeof startSite>> }>({
  // eslint-disable-next-line no-empty-pattern
  site: async ({}, provide) => {
    const site = await startSite('dist')
    await provide(site)
    await site.stop().catch(() => undefined)
  },
})

/** Skips a test outside Chrome, for the few that use its developer tools. */
const needsChrome = (browserName: string, why: string) => test.skip(browserName !== 'chromium', why)

/** Waits until the app is saved on the device. */
const saved = (page: Page) => page.evaluate(async () => void (await navigator.serviceWorker.ready))

/** Collects crashes, console errors and failed requests. */
function watchErrors(context: BrowserContext): string[] {
  const errors: string[] = []
  context.on('weberror', (error) => errors.push(error.error().message))
  context.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })
  return errors
}

/** Loads every font the app uses and says which ones really came through. */
const fontsLoaded = (page: Page) =>
  page.evaluate(async () => {
    await Promise.all([...document.fonts].map((font) => font.load()))
    return [...document.fonts].map((font) => `${font.family.replaceAll('"', '')} ${font.weight} ${font.status}`).sort()
  })
const ALL_FONTS = [
  'Alegreya Sans 400 loaded', 'Alegreya Sans 700 loaded', 'Alegreya Sans 800 loaded',
  'Cinzel 700 loaded', 'Cinzel 800 loaded',
]

/** Puts a game in storage without opening the network again. */
const store = (page: Page, key: string, value: string) =>
  page.evaluate(([k, v]) => localStorage.setItem(k, v), [key, value] as const)

test('acceptance 9: the browser finds everything it needs to install the app', async ({ page, site, browserName }) => {
  needsChrome(browserName, 'Only Chrome can report whether it would offer to install the app.')
  await page.goto(site.url)
  await saved(page)
  const devtools = await page.context().newCDPSession(page)
  const { errors, url, data } = await devtools.send('Page.getAppManifest')
  expect(errors).toEqual([])
  expect(url).toBe(`${site.url}manifest.webmanifest`)
  const { installabilityErrors } = await devtools.send('Page.getInstallabilityErrors')
  // Test windows are private ones, and those never offer to install.
  expect(installabilityErrors.map(({ errorId }) => errorId).filter((id) => id !== 'in-incognito')).toEqual([])

  const manifest = JSON.parse(data ?? '') as {
    id: string; start_url: string; scope: string; display: string
    icons: { src: string; sizes: string; purpose?: string }[]
  }
  expect(manifest).toMatchObject({ id: BASE, start_url: BASE, scope: BASE, display: 'standalone' })
  expect(manifest.icons.map(({ sizes, purpose = 'any' }) => `${purpose} ${sizes}`)).toEqual([
    'any 192x192', 'any 512x512', 'maskable 192x192', 'maskable 512x512',
  ])

  const linked = await page.evaluate(() =>
    [...document.querySelectorAll<HTMLLinkElement>('link[rel~="icon"], link[rel="apple-touch-icon"]')].map((link) => ({
      src: link.href,
      sizes: link.rel === 'apple-touch-icon' ? '180x180' : link.sizes.value,
    })),
  )
  expect(linked).toHaveLength(3)
  for (const { src, sizes } of [...linked, ...manifest.icons]) {
    const size = await page.evaluate(async (from) => {
      const image = new Image()
      image.src = from
      await image.decode()
      return `${image.naturalWidth}x${image.naturalHeight}`
    }, new URL(src, site.url).href)
    if (sizes !== 'any') expect(size).toBe(sizes)
  }
  expect(site.missing).toEqual([])
})

test('acceptance 9: after one visit, everything works with the network off', async ({ page, context, site, browserName }) => {
  needsChrome(browserName, 'Only Chrome lets a test clear its ordinary cache and keep the saved app.')
  const errors = watchErrors(context)
  await listen(page)
  await page.goto(site.url)
  await saved(page)
  // Without the browser's ordinary cache, only the app's own saved copy can answer.
  await (await context.newCDPSession(page)).send('Network.clearBrowserCache')
  await site.stop()
  await context.setOffline(true)

  // The page from that first visit still has everything, even fonts it hasn't shown yet.
  expect(await fontsLoaded(page)).toEqual(ALL_FONTS)

  await page.getByRole('button', { name: 'New game', exact: true }).click()
  await page.getByRole('button', { name: 'Start new game' }).click()
  await rollButton(page).click()
  await expect.poll(() => loudness(page)).toBeGreaterThan(0.02)
  const rolled = await savedGame(page)
  expect(rolled.history).toHaveLength(1)

  await page.reload()
  await expect(page.getByText(/^Barbarians land in/)).toBeVisible()
  expect(await savedGame(page)).toEqual(rolled)
  expect(await fontsLoaded(page)).toEqual(ALL_FONTS)

  await store(page, KEY, JSON.stringify(gameWith(ships(6), [5, 3, 'ship'])))
  await page.reload()
  await rollButton(page).click()
  await expect(page.getByRole('dialog', { name: 'The barbarians attack' })).toBeVisible()
  await expect.poll(() => loudness(page)).toBeGreaterThan(0.02)
  await page.getByRole('button', { name: 'Skip' }).click()
  await expect(page.getByRole('button', { name: 'Watch the raid again' })).toBeVisible()

  // Closing it and opening it again, still with no network.
  await page.close()
  const again = await context.newPage()
  await again.goto(site.url)
  await expect(again.getByRole('img', { name: 'The barbarians have landed' })).toBeVisible()
  expect(errors).toEqual([])
})

/** Builds a real second version. It differs only by a mark on the page. */
async function buildNextVersion(outDir: string) {
  const mark: Plugin = {
    name: 'next-version',
    transform: (code, id) =>
      id.endsWith('/src/main.tsx') ? `${code}\ndocument.documentElement.dataset.version = 'next'` : undefined,
  }
  await build({ plugins: [mark], build: { outDir, emptyOutDir: true }, logLevel: 'silent' })
}

test('an update waits for the app to close, and keeps the game and the sound setting', async ({ page, context, site }, info) => {
  const next = info.outputPath('next')
  await buildNextVersion(next)
  const files = async (folder: string) => (await readdir(`${folder}/assets`)).filter((name) => name.endsWith('.js'))
  expect(await files(next)).not.toEqual(await files('dist'))
  const errors = watchErrors(context)
  const version = (from: Page) => from.evaluate(() => document.documentElement.dataset.version ?? 'first')

  await page.goto(site.url)
  await saved(page)
  await page.getByRole('button', { name: 'Sound on' }).click()
  await store(page, KEY, JSON.stringify(gameWith([[2, 6, 'ship'], [4, 1, 'trade']], [5, 3, 'science'])))
  await page.reload()
  const before = await savedGame(page)
  // This mark disappears if anything reloads the page.
  await page.evaluate(() => Object.assign(window, { sameWindow: true }))

  site.deploy(next)
  await page.evaluate(async () => void (await (await navigator.serviceWorker.ready).update()))
  await expect
    .poll(() => page.evaluate(async () => (await navigator.serviceWorker.ready).waiting?.state))
    .toBe('installed')
  // Time for anything that wrongly hurries the update along.
  await page.waitForTimeout(1000)
  expect(await page.evaluate(() => 'sameWindow' in window)).toBe(true)
  expect(await version(page)).toBe('first')
  expect(await savedGame(page)).toEqual(before)

  // The open game plays on with the old files, though the site no longer has them.
  expect(await fontsLoaded(page)).toEqual(ALL_FONTS)
  await rollButton(page).click()
  await expect(page.getByRole('heading', { level: 2 })).toHaveText('Green, red 3, yellow 5')
  // A refresh, or a second window, is still the old version.
  await page.reload()
  expect(await version(page)).toBe('first')
  const second = await context.newPage()
  await second.goto(site.url)
  expect(await version(second)).toBe('first')
  const game = await savedGame(page)
  expect(game.history).toHaveLength(3)

  await second.close()
  await page.close()
  const relaunched = await context.newPage()
  await relaunched.goto(site.url)
  expect(await version(relaunched)).toBe('next')
  await expect(relaunched.getByRole('heading', { level: 2 })).toHaveText('Green, red 3, yellow 5')
  await expect(relaunched.getByRole('button', { name: 'Sound off' })).toBeVisible()
  expect(await savedGame(relaunched)).toEqual(game)
  expect(errors).toEqual([])
})

/** Ways a browser can turn down saving the app or keeping its data. */
const REFUSALS: Record<string, () => void> = {
  'says no': () => {
    navigator.storage.persist = () => Promise.resolve(false)
    navigator.serviceWorker.register = () => Promise.reject(new Error('Blocked'))
  },
  'fails': () => {
    navigator.storage.persisted = () => Promise.reject(new Error('Blocked'))
  },
  'has neither feature': () => {
    Object.defineProperty(Navigator.prototype, 'storage', { value: undefined })
    Object.defineProperty(Navigator.prototype, 'serviceWorker', { value: undefined })
  },
}
for (const [name, refuse] of Object.entries(REFUSALS)) {
  test(`play carries on quietly when the browser ${name}`, async ({ page, context }) => {
    const errors = watchErrors(context)
    await page.addInitScript(refuse)
    await page.goto('./')
    await rollButton(page).click()
    await expect(page.getByText(/^Barbarians land in/)).toBeVisible()
    await page.waitForTimeout(300)
    expect((await savedGame(page)).history).toHaveLength(1)
    expect(errors).toEqual([])
  })
}

test('the app asks the browser to keep its data', async ({ page }) => {
  await page.addInitScript(() => {
    navigator.storage.persisted = () => Promise.resolve(false)
    navigator.storage.persist = () => {
      Object.assign(window, { asked: true })
      return Promise.resolve(true)
    }
  })
  await page.goto('./')
  await expect.poll(() => page.evaluate(() => 'asked' in window)).toBe(true)
})

test('the page asks search engines not to list it, and the font licenses are there', async ({ page }) => {
  await page.goto('./')
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, nofollow')
  for (const font of ['alegreya-sans', 'cinzel']) {
    expect(await readFile(`dist/licenses/${font}.txt`, 'utf8')).toContain('SIL OPEN FONT LICENSE')
  }
})
