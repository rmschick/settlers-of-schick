import { Table } from './table/Table'
import { useGame } from './useGame'

/** The whole app: the wooden table top, the header and the current screen. */
export function App() {
  const controls = useGame()
  return (
    <div className="app">
      <WoodGrain />
      <header className="header">
        <h1>Settlers of Schick</h1>
      </header>
      <Table {...controls} />
    </div>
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
