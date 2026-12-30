import { useCallback, useEffect, useRef, useState } from 'react'
import { prefersReducedMotion } from '../motion'
import type { Sound } from '../sound/Sound'

/** How long the scene plays before it closes by itself. */
const RAID_MS = 10_500

/** How long it takes to fade away, matching raid.css. */
const FADE_MS = 600

/** The open raid scene. */
export type Raid = {
  phase: 'run' | 'out'
  returnFocus: HTMLElement | null
}

/** Opens and closes the raid scene, with its sound. */
export function useRaid(sound: Sound) {
  const [raid, setRaid] = useState<Raid | null>(null)
  const timer = useRef<number | undefined>(undefined)

  useEffect(() => () => clearTimeout(timer.current), [])

  /** Ends the scene, whether it finished or was skipped. The timer is always for the current phase. */
  const end = useCallback(() => {
    setRaid((open) => (open ? { ...open, phase: 'out' } : null))
    sound.stop()
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setRaid(null), FADE_MS)
  }, [sound])

  /** Plays the raid. With reduced motion only the sound plays. */
  const start = useCallback(() => {
    sound.raid()
    if (prefersReducedMotion()) return
    const focused = document.activeElement
    setRaid({ phase: 'run', returnFocus: focused instanceof HTMLElement ? focused : null })
    clearTimeout(timer.current)
    timer.current = window.setTimeout(end, RAID_MS)
  }, [sound, end])

  /** Skips a playing scene. Once it is fading there is nothing left to skip. */
  const skip = useCallback(() => {
    if (raid?.phase === 'run') end()
  }, [raid, end])

  return { raid, start, skip }
}
