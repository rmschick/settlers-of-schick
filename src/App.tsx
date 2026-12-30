import { useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { NewGame } from './newgame/NewGame'
import { Table } from './table/Table'
import { useGame } from './useGame'

type Screen = 'table' | 'new-game'

/** The whole app: the wooden table top, the header and the current screen. */
export function App() {
  const { game, spin, roll, undo, start } = useGame()
  const [screen, setScreen] = useState<Screen>('table')
  const headline = useRef<HTMLHeadingElement>(null)

  const startGame = (nums: number[], evenShip: boolean) => {
    start(nums, evenShip)
    // The Start button is about to disappear, so keyboard focus moves to the table's headline.
    flushSync(() => setScreen('table'))
    headline.current?.focus()
  }

  return (
    <div className="app">
      <WoodGrain />
      <header className="header">
        <h1>Settlers of Schick</h1>
        <ScreenButton label="Table" on={screen === 'table'} onClick={() => setScreen('table')} />
        <ScreenButton label="New game" on={screen === 'new-game'} onClick={() => setScreen('new-game')} />
      </header>
      {screen === 'table' ? (
        <Table game={game} spin={spin} roll={roll} undo={undo} headlineRef={headline} />
      ) : (
        <NewGame nums={game.nums} evenShip={game.evenShip} onStart={startGame} />
      )}
    </div>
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
