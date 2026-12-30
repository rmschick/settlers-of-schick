import { useState } from 'react'
import { LOCKED_NUM, toggleNum } from '../game/numbers'
import './newgame.css'

/** The two rows of the honeycomb. */
const ROWS = [
  [3, 5, 7, 9, 11],
  [2, 4, 6, 8, 10, 12],
]

type NewGameProps = {
  /** The current game's choices, which the screen starts from. */
  nums: number[]
  evenShip: boolean
  onStart: (nums: number[], evenShip: boolean) => void
}

/** The screen for choosing numbers and starting over. Nothing changes until Start is pressed. */
export function NewGame({ nums, evenShip, onStart }: NewGameProps) {
  const [draft, setDraft] = useState(nums)
  const [even, setEven] = useState(evenShip)

  return (
    <main className="new-game">
      <div className="intro">
        <h2>Set up the next game</h2>
        <p>Tap a tile to put that number in or out of play. The hotter the color, the more often it comes up.</p>
      </div>
      <div className="honeycomb" role="group" aria-label="Numbers in play">
        {ROWS.map((row) => (
          <div key={row[0]} className="honeycomb-row">
            {row.map((num) => (
              <NumberTile
                key={num}
                num={num}
                on={draft.includes(num)}
                onClick={() => setDraft(toggleNum(draft, num))}
              />
            ))}
          </div>
        ))}
      </div>
      <p className="locked-note">7 is always in play.</p>
      <div className="start-row">
        <label className="ship-option">
          <input type="checkbox" checked={even} onChange={() => setEven(!even)} />
          <span>
            <strong>Even out the ship die</strong>
            <br />
            <span className="hint">Leave this off for a normal random ship die.</span>
          </span>
        </label>
        <div className="start">
          <button type="button" className="button-start" onClick={() => onStart(draft, even)}>
            Start new game
          </button>
          <p className="hint">This ends the current game.</p>
        </div>
      </div>
    </main>
  )
}

/** One number. Its color shows how common the number is, and it goes dark when out of play. */
function NumberTile({ num, on, onClick }: { num: number; on: boolean; onClick: () => void }) {
  const locked = num === LOCKED_NUM
  const state = locked ? 'always in play' : on ? 'in play' : 'out of play'
  // Numbers the same distance from 7 are equally common, so they share a color.
  const heat = `heat-${Math.abs(LOCKED_NUM - num)}`
  return (
    <button
      type="button"
      className={`tile ${on ? heat : 'tile-off'}`}
      aria-pressed={on}
      aria-label={`${num}, ${state}`}
      disabled={locked}
      onClick={onClick}
    >
      <span className="tile-face">
        {num}
        {locked && (
          <svg className="padlock" aria-hidden="true" viewBox="0 0 20 24">
            <path
              d="M5 10V7a5 5 0 0 1 10 0v3h2v13H3V10zM8 10h4V7a2 2 0 0 0-4 0z"
              fill="#ffffff"
              fillRule="evenodd"
            />
          </svg>
        )}
      </span>
    </button>
  )
}
