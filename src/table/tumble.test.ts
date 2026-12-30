import { describe, expect, it } from 'vitest'
import { seeded } from '../seeded'
import type { Roll } from '../game/types'
import { TUMBLE_STEPS, dieTransform, spinFrame } from './tumble'

const result: Roll = [5, 3, 'politics']

/** The dice that show the real result in every frame from this many steps left. */
const settled = (left: number) => {
  const frames = Array.from({ length: 200 }, (_, i) => spinFrame(result, left, seeded(i + 1)))
  return {
    yellow: frames.every((f) => f.yellow === 5),
    red: frames.every((f) => f.red === 3),
    face: frames.every((f) => f.face === 'politics'),
  }
}

describe('the tumble', () => {
  it('settles the gate, then red, then yellow', () => {
    expect(settled(TUMBLE_STEPS)).toEqual({ yellow: false, red: false, face: false })
    expect(settled(8)).toEqual({ yellow: false, red: false, face: true })
    expect(settled(4)).toEqual({ yellow: false, red: true, face: true })
    expect(settled(0)).toEqual({ yellow: true, red: true, face: true })
  })

  it('leaves a settled die at the angle it keeps after the roll', () => {
    const spin = spinFrame(result, 1, seeded(1))
    expect(dieTransform('face', 4, spin)).toBe(dieTransform('face', 5, null))
    expect(dieTransform('yellow', 4, spin)).not.toBe(dieTransform('yellow', 5, null))
  })
})
