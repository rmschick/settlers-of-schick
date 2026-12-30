import { FACES } from '../art/faces'
import type { Face, Roll } from '../game/types'
import { dieTransform, type Spin } from './tumble'

/** Which of the nine spots are filled for each number. */
const PIPS: Record<number, number[]> = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
}
const SPOTS = [0, 1, 2, 3, 4, 5, 6, 7, 8]

type TrayProps = {
  /** The latest roll, or undefined before the first one. */
  last: Roll | undefined
  /** Rolls so far, which sets the resting angles. */
  rolls: number
  spin: Spin | null
}

/** The felt tray with the total and the three dice: gate, red, yellow. */
export function Tray({ last, rolls, spin }: TrayProps) {
  const [yellow, red, face] = spin ? [spin.yellow, spin.red, spin.face] : (last ?? [1, 1, 'ship'])
  const state = spin ? 'rolling' : last ? null : 'not rolled yet'
  const total = spin ?? last ? yellow + red : '–'

  return (
    <div className="tray">
      <div className="felt">
        <div className="total">{total}</div>
        <div className="dice">
          <ShipDie face={face} label={state ?? FACES[face].name} transform={dieTransform('face', rolls, spin)} />
          <NumberDie color="red" value={red} label={`Red die: ${state ?? red}`} transform={dieTransform('red', rolls, spin)} />
          <NumberDie
            color="yellow"
            value={yellow}
            label={`Yellow die: ${state ?? yellow}`}
            transform={dieTransform('yellow', rolls, spin)}
          />
        </div>
      </div>
    </div>
  )
}

/** The die with three ships and three city gates. */
function ShipDie({ face, label, transform }: { face: Face; label: string; transform: string }) {
  const { icon, dieColor } = FACES[face]
  return (
    <div role="img" aria-label={`Ship die: ${label}`} className="die die-ship" style={{ transform }}>
      <svg aria-hidden="true" viewBox="0 0 100 100">
        <path d={icon} fill={dieColor} fillRule="evenodd" stroke="#1b130c" strokeWidth="2.5" strokeLinejoin="round" />
      </svg>
    </div>
  )
}

type NumberDieProps = { color: 'red' | 'yellow'; value: number; label: string; transform: string }

/** A numbered die with pips. */
function NumberDie({ color, value, label, transform }: NumberDieProps) {
  return (
    <div role="img" aria-label={label} className={`die die-${color}`} style={{ transform }}>
      {SPOTS.map((spot) => (
        <span key={spot} className={PIPS[value]?.includes(spot) ? 'pip' : undefined} />
      ))}
    </div>
  )
}
