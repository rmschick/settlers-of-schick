// Draws the app icon and saves every size in public/. Run it with `npm run icons` after changing the picture.
import { mkdir, writeFile } from 'node:fs/promises'
import { URL } from 'node:url'
import { chromium } from '@playwright/test'

const OUT = new URL('../public/', import.meta.url)

const PAINTS = `<defs>
<linearGradient id="sea" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3f8bab"/><stop offset="1" stop-color="#174660"/></linearGradient>
<linearGradient id="hull" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3b2a20"/><stop offset="1" stop-color="#0e0805"/></linearGradient>
</defs>`

// The map's longship, with the small lines left out and the rest made bolder so it reads at 32 pixels.
const SHIP = `<path d="M-6 58h13v98h-13z" fill="#20130b"/>
<path d="M5 64V42L36 53Z" fill="#c0392b"/>
<path d="M-50 74C-20 66 22 66 52 74C61 94 59 114 47 128C18 120-16 120-47 128C-37 112-38 92-50 74Z" fill="#f6ecd9"/>
<path d="M-31 70C-20 88-20 107-28 123L-11 121.500C-3 105-3 86-12 68.500ZM10 68.500C19 86 19 105 11 121.500L28 123C37 107 37 88 28 70Z" fill="#a32a1f"/>
<path d="M-54 72H56" stroke="#20130b" stroke-width="8" stroke-linecap="round"/>
<path d="M-62 126C-60 146-50 150-34 152H34C50 150 60 138 67 112C68 102 79 102 81 111C84 148 64 182 34 186H-28C-54 184-70 158-73 130C-74 119-62 117-62 126Z" fill="url(#hull)"/>
<g stroke="#0e0805" stroke-width="3"><circle cx="-28" cy="160" r="11" fill="#a32a1f"/><circle cx="1" cy="160" r="11" fill="#e0b04a"/><circle cx="30" cy="160" r="11" fill="#a32a1f"/></g>`

const LONG_WAVE = 'M-84 184C-56 196-28 180 0 190C28 200 58 180 90 188'
const SHORT_WAVE = 'M-50 187C-34 194-16 184 2 190C20 196 38 185 55 189'

/** The ship and the water at its keel, at a scale. */
const scene = (scale, wave, y = 262) => `<g transform="translate(256 ${y}) scale(${scale}) translate(-3 -116)">
<path d="${wave}" fill="none" stroke="#cfe6ee" stroke-width="8" stroke-linecap="round"/>
${SHIP}</g>`

const svg = (body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">${PAINTS}\n${body}\n</svg>\n`

const HEX = 'M256 12 L467 134 V378 L256 500 L45 378 V134Z'
/** One sea tile with a sandy rim and nothing around it. For browser tabs and Windows. */
const tile = svg(`<path d="${HEX}" fill="url(#sea)" stroke="#e4d3b6" stroke-width="22" stroke-linejoin="round"/>
${scene(2.2, SHORT_WAVE, 250)}`)

/** Sea to every edge. Phones cut their own shape out of it, so the ship stays inside the middle 80%. */
const full = (scale) =>
  svg(`<path d="M0 0H512V512H0Z" fill="url(#sea)"/>
<path d="M256 -40 L512 108 V404 L256 552 L0 404 V108Z" fill="none" stroke="#0e3247" stroke-opacity="0.45" stroke-width="10"/>
${scene(scale, LONG_WAVE)}`)

const PICTURES = [
  ['icon-32.png', 32, tile],
  ['icon-192.png', 192, tile],
  ['icon-512.png', 512, tile],
  ['icon-maskable-192.png', 192, full(2)],
  ['icon-maskable-512.png', 512, full(2)],
  ['apple-touch-icon.png', 180, full(2.35)],
]

await mkdir(OUT, { recursive: true })
await writeFile(new URL('icon.svg', OUT), tile)
const browser = await chromium.launch({ channel: 'chrome' })
const page = await browser.newPage()
for (const [name, size, picture] of PICTURES) {
  await page.setViewportSize({ width: size, height: size })
  await page.setContent(`<style>body{margin:0}svg{display:block;width:${size}px;height:${size}px}</style>${picture}`)
  await writeFile(new URL(name, OUT), await page.screenshot({ omitBackground: true }))
}
await browser.close()
