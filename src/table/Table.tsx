import type { Ref } from 'react'
import { resultText, shipText } from '../game/text'
import { voyage } from '../game/voyage'
import type { GameControls } from '../useGame'
import { HistoryTrack } from './HistoryTrack'
import { SeaMap } from './SeaMap'
import { Tray } from './Tray'
import './table.css'

type TableProps = Pick<GameControls, 'game' | 'spin' | 'roll' | 'undo'> & {
  /** Plays the raid scene once more. */
  replayRaid: () => void
  /** True while the raid covers the table. */
  raidOpen: boolean
  /** Lets the app move keyboard focus here when a new game starts. */
  headlineRef: Ref<HTMLHeadingElement>
}

/** The main screen: map, dice, result, buttons and earlier rolls. */
export function Table({ game, spin, roll, undo, replayRaid, raidOpen, headlineRef }: TableProps) {
  const { history } = game
  const last = history.at(-1)
  const current = voyage(history)
  const { headline, detail } = spin ? { headline: 'Rolling', detail: '' } : resultText(history)
  // Held back during the raid, so it is read out when people can hear it.
  const announcement = spin || raidOpen || !last ? '' : `Total ${last[0] + last[1]}. ${headline}. ${detail}`

  return (
    <>
      <SeaMap history={history} />
      <main className="play">
        <Tray last={last} rolls={history.length} spin={spin} />
        <div className="controls">
          <div className="result">
            <h2 ref={headlineRef} tabIndex={-1}>
              {headline}
            </h2>
            <p>{detail}</p>
          </div>
          <div className="buttons">
            <button type="button" className="button-roll" onClick={roll}>
              Roll
            </button>
            <button type="button" className="button-undo" onClick={undo}>
              Undo
            </button>
          </div>
          <div className="ships-left">{shipText(current)}</div>
          {current.landed && (
            <button type="button" className="button-replay" onClick={replayRaid}>
              Watch the raid again
            </button>
          )}
          {/* Read out once the dice settle, instead of every number they pass through. */}
          <p role="status" className="visually-hidden">
            {announcement}
          </p>
        </div>
      </main>
      <HistoryTrack history={history} />
    </>
  )
}
