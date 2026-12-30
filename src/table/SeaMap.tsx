import { memo } from 'react'
import { RAIDERS, crewAt, type Figure } from '../art/crew'
import { TILES, type Tile } from '../art/tiles'
import { shipText } from '../game/text'
import type { Roll } from '../game/types'
import { voyage } from '../game/voyage'
import { Longship } from './Longship'

/** How dark the sea is and how bright the ship's lantern is, at each space. */
const DREAD = [0, 0, 0.08, 0.16, 0.26, 0.36, 0.46, 0.5]
const LANTERN = [0.6, 0.65, 0.7, 0.78, 0.86, 0.94, 1, 0.5]

/** The space where the town lights its torches. */
const TORCH_SPACE = 4
const TORCHES = [[1042, 158], [1136, 158], [1088, 128], [1088, 176]]
const FIRES = [[1052, 150, 0.9], [1088, 118, 1.15], [1124, 148, 1], [1070, 176, 0.75], [1108, 178, 0.8]]
const SMOKE = [[1080, 92, 1], [1104, 66, 1.25], [1066, 48, 1.4], [1118, 28, 1.6]]

const markerX = (space: number) => 64 + space * 128
const MARKERS = [0, 1, 2, 3, 4, 5, 6, 7]

/** The map: sea, town, route and the barbarian ship. It takes the history so it can skip redrawing while dice tumble. */
export const SeaMap = memo(function SeaMap({ history }: { history: Roll[] }) {
  const current = voyage(history)
  const { space, landed } = current
  return (
    <section className="map" aria-label="Barbarian ship">
      <Tiles />
      <svg className="map-ship" role="img" aria-label={shipText(current)} viewBox="0 0 1280 300">
        <MapPaints />
        <rect className="fade" x="-2300" y="-40" width="5880" height="380" fill="url(#dread)" style={{ opacity: DREAD[space] }} />
        <g className="fade" style={{ opacity: space >= TORCH_SPACE ? 1 : 0 }}>
          {TORCHES.map(([x, y]) => (
            <g key={`${x} ${y}`} transform={`translate(${x} ${y})`}>
              <circle r="13" fill="url(#blaze)" />
              <circle r="2.6" fill="#ffe39a" />
            </g>
          ))}
        </g>
        <Route space={space} />
        {landed && <ellipse cx="1088" cy="150" rx="150" ry="120" fill="url(#blaze)" />}
        <g className="ship" style={{ transform: `translate(${Math.max(88, markerX(space))}px, 2px)` }}>
          <g transform="translate(0 184) scale(1.28) translate(0 -184)">
            <Longship lantern={LANTERN[space] ?? 1}>
              {crewAt(space).map((figure, i) => (
                <g key={i} transform={figure.transform}>
                  <Barbarian figure={figure} />
                </g>
              ))}
              {landed &&
                RAIDERS.map((figure, i) => (
                  <g key={i} style={{ transform: figure.transform }}>
                    <Barbarian figure={figure} />
                  </g>
                ))}
            </Longship>
          </g>
        </g>
        {landed && <BurningTown />}
      </svg>
    </section>
  )
})

/** The dotted route and its eight markers. Reached markers are filled in. */
function Route({ space }: { space: number }) {
  return (
    <>
      <path
        d="M64 196 H1000"
        fill="none"
        stroke="#f6ecd9"
        strokeOpacity="0.55"
        strokeWidth="2.5"
        strokeDasharray="3 11"
        strokeLinecap="round"
      />
      {MARKERS.map((marker) => (
        <circle
          key={marker}
          cx={markerX(marker)}
          cy="196"
          r="7"
          fill={marker <= space ? '#f6ecd9' : '#174660'}
          stroke="#f6ecd9"
          strokeWidth="2"
        />
      ))}
    </>
  )
}

/** One swaying or jumping figure. */
function Barbarian({ figure }: { figure: Figure }) {
  return (
    <g style={{ animation: figure.animation }}>
      <path d={figure.path} fill="#060505" />
    </g>
  )
}

/** Smoke and flames over the town after a landing. */
function BurningTown() {
  return (
    <>
      {SMOKE.map(([x, y, scale], i) => (
        <g key={i} transform={`translate(${x} ${y}) scale(${scale})`}>
          <g style={{ animation: `smoke ${2.4 + i * 0.5}s ease-in-out infinite alternate` }}>
            <path
              d="M-14 0a14 14 0 0 1 8 -17a15 15 0 0 1 25 5a11 11 0 0 1 -3 20h-20a10 10 0 0 1 -10 -8z"
              fill="#1c1513"
              fillOpacity={0.62 - i * 0.12}
            />
          </g>
        </g>
      ))}
      {FIRES.map(([x, y, scale], i) => (
        <g key={i} transform={`translate(${x} ${y}) scale(${scale})`}>
          <g style={{ animation: `flick ${0.24 + i * 0.04}s ease-in-out infinite alternate` }}>
            <path
              d="M0 0C-12 -3 -12 -15 -5 -22C-4 -17 -2 -16 -1 -19C-1 -27 2 -33 6 -37C6 -28 13 -22 12 -12C11 -4 6 0 0 0Z"
              fill="#e2571b"
            />
            <path d="M1 0C-6 -2 -6 -10 -1 -14C0 -11 2 -12 3 -19C7 -14 9 -3 1 0Z" fill="#ffd257" />
          </g>
        </g>
      ))}
    </>
  )
}

/** The hex tiles. They never change, so they are drawn once. */
const Tiles = memo(function Tiles() {
  return (
    <svg className="map-tiles" aria-hidden="true" viewBox="0 0 1280 300">
      <TilePaints />
      {TILES.map((tile) => (
        <HexTile key={tile.at} tile={tile} />
      ))}
    </svg>
  )
})

/** One hex tile with a lit top edge and a shaded bottom edge. */
function HexTile({ tile }: { tile: Tile }) {
  return (
    <g transform={tile.at}>
      <g clipPath="url(#hx)">
        <rect x="-64" y="-73" width="128" height="146" fill={tile.fill} />
        {tile.art.map(({ d, f, s, w }, i) => (
          <path key={i} d={d} fill={f} stroke={s} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" />
        ))}
        <path d="M-60 34 V-35 L0 -69.5 L60 -35" fill="none" stroke="#ffffff" strokeOpacity="0.28" strokeWidth="2.5" />
        <path d="M60 -35 V35 L0 69.5 L-60 35" fill="none" stroke="#000000" strokeOpacity="0.4" strokeWidth="3" />
      </g>
    </g>
  )
}

const TILE_COLORS = {
  sea: ['#2f6f8c', '#174660'],
  deep: ['#245a78', '#113850'],
  forest: ['#4c6b34', '#26401f'],
  field: ['#e0b04a', '#a87222'],
  pasture: ['#a3b558', '#64823a'],
  clay: ['#c47a4a', '#7d3d22'],
  rock: ['#a5a294', '#5d5c57'],
}

/** The hex outline and the base color of each kind of tile. */
function TilePaints() {
  return (
    <defs>
      <clipPath id="hx">
        <path d="M0 -71 L61.5 -35.5 V35.5 L0 71 L-61.5 35.5 V-35.5Z" />
      </clipPath>
      {Object.entries(TILE_COLORS).map(([kind, [from, to]]) => (
        <linearGradient key={kind} id={`t-${kind}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={from} />
          <stop offset="1" stopColor={to} />
        </linearGradient>
      ))}
    </defs>
  )
}

/** Shared colors for the ship, the darkness, the lantern and the fires. */
function MapPaints() {
  return (
    <defs>
      <linearGradient id="hull" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#3b2a20" />
        <stop offset="1" stopColor="#0e0805" />
      </linearGradient>
      <linearGradient id="sail" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#efe2c4" />
        <stop offset="0.5" stopColor="#d9c69d" />
        <stop offset="1" stopColor="#a48f68" />
      </linearGradient>
      <linearGradient id="dread" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="1280" y2="0">
        <stop offset="0" stopColor="#0b0408" />
        <stop offset="0.75" stopColor="#2a0a0c" />
        <stop offset="1" stopColor="#2a0a0c" stopOpacity="0.5" />
      </linearGradient>
      <radialGradient id="lantern">
        <stop offset="0" stopColor="#ffd98a" />
        <stop offset="0.55" stopColor="#f29a38" stopOpacity="0.92" />
        <stop offset="1" stopColor="#d9601c" stopOpacity="0" />
      </radialGradient>
      <radialGradient id="blaze">
        <stop offset="0" stopColor="#ffb347" stopOpacity="0.75" />
        <stop offset="0.5" stopColor="#e2571b" stopOpacity="0.35" />
        <stop offset="1" stopColor="#e2571b" stopOpacity="0" />
      </radialGradient>
    </defs>
  )
}
