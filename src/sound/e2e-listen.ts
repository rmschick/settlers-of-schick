import type { Page } from '@playwright/test'

/** What the test page keeps about its sound. */
type Ear = { analyser?: AnalyserNode; notes: number }
type EarWindow = Window & { ear: Ear }

/** Taps the app's real audio output, so tests can hear it. Call it before opening the app. */
export async function listen(page: Page) {
  await page.addInitScript(() => {
    const ear: Ear = { notes: 0 }
    ;(window as unknown as EarWindow).ear = ear
    const connect = Reflect.get(AudioNode.prototype, 'connect') as (this: AudioNode, ...args: unknown[]) => AudioNode
    AudioNode.prototype.connect = function (this: AudioNode, ...args: unknown[]) {
      if (args[0] instanceof AudioDestinationNode) {
        ear.analyser = this.context.createAnalyser()
        ear.analyser.fftSize = 2048
        connect.call(this, ear.analyser)
      }
      return connect.apply(this, args)
    }
    const start = Reflect.get(AudioScheduledSourceNode.prototype, 'start') as (...args: unknown[]) => void
    for (const kind of [OscillatorNode, AudioBufferSourceNode]) {
      const own = (Object.getOwnPropertyDescriptor(kind.prototype, 'start')?.value ?? start) as typeof start
      kind.prototype.start = function (...args: unknown[]) {
        ear.notes++
        own.apply(this, args)
      }
    }
  })
}

/** The loudest sample of the last 40 milliseconds or so, from 0 to 1. */
export const loudness = (page: Page) =>
  page.evaluate(() => {
    const { analyser } = (window as unknown as EarWindow).ear
    if (!analyser) return 0
    const samples = new Float32Array(analyser.fftSize)
    analyser.getFloatTimeDomainData(samples)
    return samples.reduce((peak, sample) => Math.max(peak, Math.abs(sample)), 0)
  })

/** How many notes and knocks have been scheduled so far. */
export const notes = (page: Page) => page.evaluate(() => (window as unknown as EarWindow).ear.notes)
