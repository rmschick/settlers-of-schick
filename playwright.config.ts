import { defineConfig } from '@playwright/test'

// The same path the app has on GitHub Pages. The slash at the end matters.
const URL = 'http://localhost:4179/settlers-of-schick/'

/** Browser tests. They run the production build in the installed Chrome. */
export default defineConfig({
  testDir: 'src',
  testMatch: '**/*.e2e.ts',
  fullyParallel: true,
  use: { baseURL: URL, channel: 'chrome', viewport: { width: 1280, height: 720 } },
  webServer: {
    command: 'npm run build && npm run preview -- --port 4179 --strictPort',
    url: URL,
  },
})
