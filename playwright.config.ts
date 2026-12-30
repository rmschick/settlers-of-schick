import { defineConfig } from '@playwright/test'

// The same path the app has on GitHub Pages. The slash at the end matters.
const URL = 'http://localhost:4179/settlers-of-schick/'

/**
 * Browser tests. They run the production build in the installed Chrome, and in Playwright's WebKit,
 * the engine behind Safari on iPhones.
 *
 * Playwright is pinned to 1.64.1 in package.json. Its WebKit still has the layout fault behind
 * the covered header on iPhones: `min-height: min-content` doesn't grow a fixed height. In 1.65.2 and
 * 1.66.1 the fault is gone, so src/phones.e2e.ts would pass there even with the bug back.
 */
export default defineConfig({
  testDir: 'src',
  testMatch: '**/*.e2e.ts',
  fullyParallel: true,
  use: { baseURL: URL, viewport: { width: 1280, height: 720 } },
  projects: [
    { name: 'chrome', use: { browserName: 'chromium', channel: 'chrome' } },
    { name: 'webkit', use: { browserName: 'webkit' } },
  ],
  webServer: {
    command: 'npm run build && npm run preview -- --port 4179 --strictPort',
    url: URL,
  },
})
