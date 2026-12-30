import { useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import type { Game } from './game/types'
import { voyage } from './game/voyage'
import { NewGame } from './newgame/NewGame'
import { RaidScene } from './raid/RaidScene'
import { useRaid } from './raid/useRaid'
import { Sound } from './sound/Sound'
import { SoundSwitch } from './sound/SoundSwitch'
import { loadSoundOn, saveSoundOn } from './storage'
import { Table } from './table/Table'
import { useGame } from './useGame'

type Screen = 'table' | 'new-game'

/** The whole app: the wooden table top, the header, the current screen and the raid over it. */
export function App() {
  const [soundOn, setSoundOn] = useState(loadSoundOn)
  const [sound] = useState(() => new Sound(soundOn))
  const [screen, setScreen] = useState<Screen>('table')
  // The dice settle in a timer, which needs the screen as it is then, not as it was at the click.
  const atTable = useRef(true)
  const headline = useRef<HTMLHeadingElement>(null)
  const { raid, start: startRaid, skip } = useRaid(sound)

  /** Plays what a settled roll calls for. Away from the table, nothing starts. */
  const onSettled = (rolled: Game) => {
    if (!atTable.current || rolled.history.at(-1)?.[2] !== 'ship') return
    const { landed, space } = voyage(rolled.history)
    if (landed) startRaid()
    else sound.advance(space)
  }
  const { game, spin, roll, undo, start } = useGame({ onRolled: () => sound.dice(), onSettled })

  const rollDice = () => {
    if (raid) return
    sound.wake()
    roll()
  }

  const replayRaid = () => {
    if (raid || spin) return
    sound.wake()
    startRaid()
  }

  const open = (next: Screen) => {
    if (next !== screen) sound.stop()
    atTable.current = next === 'table'
    setScreen(next)
  }

  const startGame = (nums: number[], evenShip: boolean) => {
    start(nums, evenShip)
    // The Start button is about to disappear, so keyboard focus moves to the table's headline.
    flushSync(() => open('table'))
    headline.current?.focus()
  }

  const flipSound = () => {
    sound.set(!soundOn)
    saveSoundOn(!soundOn)
    setSoundOn(!soundOn)
  }

  return (
    <>
      <div className="app" inert={raid !== null}>
        <WoodGrain />
        <header className="header">
          <h1>Settlers of Schick</h1>
          <div className="header-buttons">
            <ScreenButton label="Table" on={screen === 'table'} onClick={() => open('table')} />
            <ScreenButton label="New game" on={screen === 'new-game'} onClick={() => open('new-game')} />
            <SoundSwitch on={soundOn} onClick={flipSound} />
          </div>
        </header>
        {screen === 'table' ? (
          <Table
            game={game}
            spin={spin}
            roll={rollDice}
            undo={undo}
            replayRaid={replayRaid}
            raidOpen={raid !== null}
            headlineRef={headline}
          />
        ) : (
          <NewGame nums={game.nums} evenShip={game.evenShip} onStart={startGame} />
        )}
      </div>
      {raid && <RaidScene phase={raid.phase} returnFocus={raid.returnFocus} onSkip={skip} />}
    </>
  )
}

/** A header button that opens a screen. */
function ScreenButton({ label, on, onClick }: { label: string; on: boolean; onClick: () => void }) {
  return (
    <button type="button" className="header-button" aria-pressed={on} onClick={onClick}>
      {label}
    </button>
  )
}

/** The wood texture behind everything. */
function WoodGrain() {
  return (
    <svg className="grain" aria-hidden="true" width="100%" height="100%">
      <filter id="grain" x="0" y="0" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency="0.004 0.16" numOctaves="4" seed="8" />
        <feColorMatrix values="0 0 0 0 0.09  0 0 0 0 0.04  0 0 0 0 0.02  2.4 0 0 0 -0.95" />
      </filter>
      <rect width="100%" height="100%" filter="url(#grain)" />
    </svg>
  )
}
