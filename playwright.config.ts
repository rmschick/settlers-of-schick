import { defineConfig } from '@playwright/test'

const PORT = 4179

/** Browser tests. They run the production build in the installed Chrome. */
export default defineConfig({
  testDir: 'src',
  testMatch: '**/*.e2e.ts',
  fullyParallel: true,
  use: { baseURL: `http://localhost:${PORT}`, channel: 'chrome', viewport: { width: 1280, height: 720 } },
  webServer: {
    command: `npm run build && npm run preview -- --port ${PORT} --strictPort`,
    port: PORT,
  },
})
