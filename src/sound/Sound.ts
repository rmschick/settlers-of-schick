/* eslint-disable no-restricted-properties -- Math.random only roughens the noise. It never touches a roll. */

type Cue = {
  /** Where every note of the cue goes. */
  bus: GainNode
  /** The last step before the output, echo included, so a fade silences everything. */
  fader: GainNode
}

/** How long Skip and mute take to fade a cue out. */
const FADE_SECONDS = 0.5

/**
 * Every sound in the app, made with Web Audio. Copied from the prototype.
 * One cue plays at a time. If audio is missing or blocked, every method quietly does nothing.
 */
export class Sound {
  private on: boolean
  private ctx: AudioContext | null = null
  private cue: Cue | null = null
  private out!: DynamicsCompressorNode
  private noise!: AudioBuffer
  private echo!: AudioBuffer

  constructor(on: boolean) {
    if (on === undefined) throw new Error('on is required')
    this.on = on
  }

  /** Gets audio ready. Call it from a click, because browsers block audio before one. */
  wake(): void {
    if (!this.on) return
    try {
      if (!this.ctx) this.build(new AudioContext())
      // A refused resume leaves the app silent, which is fine.
      if (this.ctx?.state !== 'running') this.ctx?.resume().catch(() => undefined)
    } catch {
      this.ctx = null
    }
  }

  /** Turns sound on or off. Off fades out what is playing. On waits for the next cue. */
  set(on: boolean): void {
    if (on === undefined) throw new Error('on is required')
    if (!on) this.stop()
    this.on = on
    if (on) this.wake()
  }

  /** Fades out the current cue. */
  stop(): void {
    if (!this.cue || !this.ctx) return
    const { fader } = this.cue
    this.cue = null
    // While audio is held back the clock stands still, so a fade would only play later.
    if (this.ctx.state !== 'running') {
      fader.disconnect()
      return
    }
    const t = this.ctx.currentTime
    fader.gain.setValueAtTime(1, t)
    fader.gain.linearRampToValueAtTime(0, t + FADE_SECONDS)
    setTimeout(() => fader.disconnect(), 600)
  }

  /** Wooden clatter, then a knock as each die settles. */
  dice(): void {
    this.play((t) => {
      for (let i = 0; i < 11; i++) this.hiss(t + i * 0.075 + Math.random() * 0.03, 0.05, 'bandpass', 1500 + Math.random() * 1600, 0.75)
      for (const d of [0.32, 0.64, 0.96]) this.hiss(t + d, 0.09, 'bandpass', 620, 2.2)
    })
  }

  /** One drumbeat per space sailed. From space 4 a horn answers. */
  advance(space: number): void {
    if (!space) throw new Error('space is required')
    this.play((t) => {
      const gap = 0.44 - space * 0.035
      for (let i = 0; i < space; i++) this.drum(t + i * gap, 0.35 + space * 0.07)
      if (space >= 4) this.brass(t + space * gap, 1.5, space === 6 ? 87.3 : 73.4, 0.2, 1)
    })
  }

  /** The whole raid, in time with the scene. */
  raid(): void {
    this.play((t) => {
      this.warHorns(t)
      this.warDrums(t)
      // Hull on sand, then the gate.
      for (const d of [3, 6.3]) {
        this.drum(t + d, 1)
        this.drum(t + d + 0.05, 1)
        this.hiss(t + d, 1.3, 'lowpass', 500, 0.8)
      }
      this.trumpets(t)
      this.fire(t)
    })
  }

  /** Two calls across the water, and a last one over the burning castle. */
  private warHorns(t: number): void {
    for (const f of [73.4, 110]) this.brass(t + 0.1, 1.5, f, 0.17, 1)
    for (const f of [87.3, 130.8, 174.6]) this.brass(t + 1.7, 1.5, f, 0.17, 1)
    this.brass(t + 7.4, 2.6, 73.4, 0.2, 1)
    this.brass(t + 7.4, 2.6, 146.8, 0.15, 1)
  }

  /** War drums that quicken the whole way through. */
  private warDrums(t: number): void {
    let at = 0.2
    let gap = 0.8
    for (let i = 0; at < 9.4; i++) {
      this.drum(t + at, i % 4 ? 0.5 : 0.85)
      at += gap
      gap = Math.max(0.17, gap * 0.955)
    }
  }

  /** Trumpets for the charge, in D minor. */
  private trumpets(t: number): void {
    const notes = [
      [3.4, 0.24, 293.7], [3.66, 0.24, 293.7], [3.92, 0.7, 349.2], [4.7, 0.24, 349.2], [4.96, 0.24, 392],
      [5.22, 1, 440], [6.6, 0.24, 440], [6.86, 0.24, 392], [7.12, 0.24, 440], [7.38, 1.7, 587.3],
    ] as const
    for (const [d, len, f] of notes) {
      this.brass(t + d, len, f, 0.11, 3)
      this.brass(t + d, len, f / 2, 0.09, 2)
    }
  }

  /** Fire arrows, then the blaze. */
  private fire(t: number): void {
    for (let k = 0; k < 12; k++) this.hiss(t + 3.5 + k * 0.19, 0.5, 'bandpass', 1100 + k * 90, 0.14)
    for (let k = 0; k < 60; k++) this.hiss(t + 4.8 + Math.random() * 5.2, 0.04, 'highpass', 1800, 0.1 + Math.random() * 0.12)
    this.hiss(t + 4.8, 5.4, 'lowpass', 420, 0.3)
  }

  /** Builds the shared parts: the output, the noise and the echo. */
  private build(ctx: AudioContext): void {
    this.ctx = ctx
    this.out = ctx.createDynamicsCompressor()
    this.out.threshold.value = -16
    this.out.ratio.value = 6
    const master = ctx.createGain()
    master.gain.value = 0.72
    this.out.connect(master)
    master.connect(ctx.destination)
    // One second of noise for drum skins, dice and fire.
    this.noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
    const n = this.noise.getChannelData(0)
    for (let i = 0; i < n.length; i++) n[i] = Math.random() * 2 - 1
    // A decaying noise tail gives the horns a valley to echo in.
    const len = ctx.sampleRate * 2.4
    this.echo = ctx.createBuffer(2, len, ctx.sampleRate)
    for (let c = 0; c < 2; c++) {
      const t = this.echo.getChannelData(c)
      for (let i = 0; i < len; i++) t[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3)
    }
  }

  /** Stops the last cue and starts a new one. The score gets the start time. */
  private play(score: (start: number) => void): void {
    this.stop()
    if (!this.on || !this.ctx) return
    try {
      this.cue = this.begin(this.ctx)
      score(this.ctx.currentTime + 0.03)
    } catch {
      this.stop()
    }
  }

  /** Each cue gets its own echo and fader, so stopping it leaves nothing ringing. */
  private begin(ctx: AudioContext): Cue {
    const bus = ctx.createGain()
    const fader = ctx.createGain()
    const hall = ctx.createConvolver()
    const wet = ctx.createGain()
    hall.buffer = this.echo
    wet.gain.value = 0.35
    bus.connect(fader)
    bus.connect(hall)
    hall.connect(wet)
    wet.connect(fader)
    fader.connect(this.out)
    return { bus, fader }
  }

  /** The parts a note needs. Only called while a cue is starting. */
  private parts(): { ctx: AudioContext; bus: GainNode } {
    if (!this.ctx) throw new Error('No audio')
    if (!this.cue) throw new Error('No cue')
    return { ctx: this.ctx, bus: this.cue.bus }
  }

  /** A volume curve: a quick rise, then a long fall. */
  private env(t: number, peak: number, attack: number, dur: number): GainNode {
    const { ctx, bus } = this.parts()
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(peak, t + attack)
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    g.connect(bus)
    return g
  }

  /** A burst of filtered noise. */
  private hiss(t: number, dur: number, type: BiquadFilterType, freq: number, peak: number): void {
    const { ctx } = this.parts()
    const s = ctx.createBufferSource()
    const f = ctx.createBiquadFilter()
    s.buffer = this.noise
    s.loop = true
    f.type = type
    f.frequency.value = freq
    s.connect(f)
    f.connect(this.env(t, peak, 0.004, dur))
    s.start(t, Math.random() * 0.9)
    s.stop(t + dur)
  }

  /** One drum hit. */
  private drum(t: number, vol: number): void {
    const { ctx } = this.parts()
    const o = ctx.createOscillator()
    o.frequency.setValueAtTime(128, t)
    o.frequency.exponentialRampToValueAtTime(44, t + 0.16)
    o.connect(this.env(t, vol, 0.005, 0.62))
    o.start(t)
    o.stop(t + 0.65)
    this.hiss(t, 0.09, 'lowpass', 900, vol * 0.5)
  }

  /** Brass: detuned saws whose filter opens as the note swells. bright: 1 = war horn, 3 = trumpet. */
  private brass(t: number, dur: number, freq: number, vol: number, bright: number): void {
    const { ctx, bus } = this.parts()
    const f = ctx.createBiquadFilter()
    const g = ctx.createGain()
    const soft = bright > 1 ? 0.05 : 0.22
    f.type = 'lowpass'
    f.Q.value = 1.4
    f.frequency.setValueAtTime(freq * 1.5, t)
    f.frequency.linearRampToValueAtTime(freq * (3 + 2 * bright), t + soft * 2)
    f.frequency.linearRampToValueAtTime(freq * 2, t + dur)
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(vol, t + soft)
    g.gain.setValueAtTime(vol * 0.85, t + dur * 0.7)
    g.gain.linearRampToValueAtTime(0, t + dur)
    f.connect(g)
    g.connect(bus)
    for (const k of [0.996, 1, 1.005]) {
      const o = ctx.createOscillator()
      o.type = 'sawtooth'
      o.frequency.setValueAtTime(freq * k * 0.93, t)
      o.frequency.exponentialRampToValueAtTime(freq * k, t + soft)
      o.connect(f)
      o.start(t)
      o.stop(t + dur + 0.05)
    }
  }
}
