import { readFileSync } from 'node:fs'
import react from '@vitejs/plugin-react'
import type { Plugin } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vitest/config'

/** Ships each font's license with the site, which the licenses ask for. */
function fontLicenses(): Plugin {
  return {
    name: 'font-licenses',
    apply: 'build',
    generateBundle() {
      for (const font of ['alegreya-sans', 'cinzel']) {
        const source = readFileSync(new URL(`node_modules/@fontsource/${font}/LICENSE`, import.meta.url), 'utf8')
        this.emitFile({ type: 'asset', fileName: `licenses/${font}.txt`, source })
      }
    },
  }
}

export default defineConfig({
  // Where GitHub Pages serves the app. Every path is built from this.
  base: '/settlers-of-schick/',
  plugins: [
    react(),
    fontLicenses(),
    VitePWA({
      // A new version waits until every window of the app is closed. Nothing here ever tells it to hurry.
      registerType: 'prompt',
      // src/offline.ts does this, so a browser that refuses causes no errors.
      injectRegister: false,
      manifest: {
        id: '/settlers-of-schick/',
        name: 'Settlers of Schick',
        short_name: 'Settlers',
        description: "Dice for our family's Catan: Cities & Knights nights.",
        lang: 'en',
        display: 'standalone',
        theme_color: '#2c190e',
        background_color: '#2c190e',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-maskable-192.png', sizes: '192x192', type: 'image/png', purpose: 'maskable' },
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{html,js,css,woff2,svg}', 'icon-32.png', 'apple-touch-icon.png'],
        navigateFallbackDenylist: [/\/licenses\//],
        // Covers the page that is open on the very first visit. Later versions still wait their turn.
        clientsClaim: true,
        inlineWorkboxRuntime: true,
      },
    }),
  ],
  test: { include: ['src/**/*.test.ts'] },
})
