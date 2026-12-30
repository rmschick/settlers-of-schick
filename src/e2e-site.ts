import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { extname, join, normalize } from 'node:path'

/** The app's path on GitHub Pages. */
export const BASE = '/settlers-of-schick/'

const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
}

/**
 * A stand-in for GitHub Pages that tests can update or switch off. Like the real one, it serves nothing
 * outside the app's path, and lets browsers reuse files for ten minutes.
 */
export async function startSite(folder: string) {
  let served = folder
  const missing: string[] = []
  const answer = async (path: string) => {
    if (!path.startsWith(BASE)) return undefined
    const file = normalize(path.slice(BASE.length) || 'index.html')
    if (file.startsWith('..')) return undefined
    const body = await readFile(join(served, file)).catch(() => undefined)
    return body && { body, type: TYPES[extname(file)] ?? 'application/octet-stream' }
  }
  const server = createServer((request, response) => {
    const path = new URL(request.url ?? '/', 'http://localhost').pathname
    void answer(path).then((found) => {
      if (!found) missing.push(path)
      response.writeHead(found ? 200 : 404, found && { 'Content-Type': found.type, 'Cache-Control': 'max-age=600' })
      response.end(found?.body)
    })
  })
  await new Promise<void>((ready) => server.listen(0, 'localhost', ready))
  return {
    url: `http://localhost:${(server.address() as AddressInfo).port}${BASE}`,
    /** Paths someone asked for that don't exist. */
    missing,
    /** Replaces every file at once, as a new deploy does. */
    deploy: (next: string) => {
      served = next
    },
    /** Switches the site off, like losing the network. */
    stop: () =>
      new Promise<void>((done) => {
        server.close(() => done())
        server.closeAllConnections()
      }),
  }
}
