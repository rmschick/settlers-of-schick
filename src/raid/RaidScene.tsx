import { useEffect, useRef, type ReactNode } from 'react'
import { EXTRA_WALL, FORT } from '../art/fort'
import { Barbarian, Flame, SmokePuff } from '../art/pieces'
import type { Shape } from '../art/shape'
import { ARROWS, CASTLE_FIRES, CASTLE_SMOKE, EMBERS, FLEET, HORDE } from '../art/raid'
import { Longship } from '../table/Longship'
import type { Raid } from './useRaid'
import './raid.css'

type RaidSceneProps = {
  /** Playing, or fading out after it ends. */
  phase: 'run' | 'out'
  /** What had keyboard focus before. It gets focus back when the scene closes. */
  returnFocus: Raid['returnFocus']
  onSkip: () => void
}

/** The full-screen raid. It covers the table, which must be inert while this is open. */
export function RaidScene({ phase, returnFocus, onSkip }: RaidSceneProps) {
  const scene = useRef<HTMLElement>(null)

  useEffect(() => {
    // Focus goes to the scene, not to Skip, so a key still held from Roll can't skip it.
    scene.current?.focus()
    return () => returnFocus?.focus()
  }, [returnFocus])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onSkip()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onSkip])

  return (
    <section
      ref={scene}
      className={phase === 'run' ? 'raid raid-run' : 'raid'}
      role="dialog"
      aria-modal="true"
      aria-label="The barbarians attack"
      tabIndex={-1}
    >
      <div className="raid-push">
        <div className="raid-shake">
          <RaidPicture playing={phase === 'run'} />
        </div>
      </div>
      <div className="raid-flash" aria-hidden="true" />
      <div className="raid-bar raid-bar-top" aria-hidden="true" />
      <h2 className="raid-title">The barbarians attack</h2>
      <div className="raid-bar raid-bar-bottom">
        <button type="button" className="raid-skip" onClick={onSkip}>
          Skip
        </button>
      </div>
    </section>
  )
}

/** The painting, from back to front. While it isn't playing, everything rests in its final place. */
function RaidPicture({ playing }: { playing: boolean }) {
  return (
    <svg className="raid-picture" aria-hidden="true" viewBox="0 0 1280 720">
      <RaidPaints />
      <Backdrop />
      <Castle playing={playing} />
      <LandingShip playing={playing} />
      {ARROWS.map(({ at, across, arc }) => (
        <g key={at} transform={at}>
          <g style={{ animation: playing ? across : 'none' }}>
            <g style={{ animation: playing ? arc : 'none' }}>
              <circle r="20" fill="url(#blaze)" />
              <path d="M-34 -9L0 -4V4Z" fill="#ff9d3d" fillOpacity="0.8" />
              <circle r="5" fill="#ffe9a8" />
            </g>
          </g>
        </g>
      ))}
      {EMBERS.map(({ x, y, r, animation }, i) => (
        <circle key={i} cx={x} cy={y} r={r} fill="#ffb14a" style={{ animation: playing ? animation : 'none' }} />
      ))}
    </svg>
  )
}

/** The painting is 1280 wide. These copies carry its backdrop past the sides of the widest window. */
const COPIES = [-3, -2, -1, 0, 1, 2, 3]

/** Repeats a strip of backdrop to both sides. Every other copy is mirrored, so the edges always meet. */
function Repeated({ y = 0, children }: { y?: number; children: ReactNode }) {
  return COPIES.map((copy) => (
    <g
      key={copy}
      transform={copy % 2 ? `translate(${(copy + 1) * 1280} ${y}) scale(-1 1)` : `translate(${copy * 1280} ${y})`}
    >
      {children}
    </g>
  ))
}

/** Heights of the extra clouds above the painting, and of the extra glints on the sea below it. */
const HIGHER_CLOUDS = [-280, -560, -840, -1120, -1400]
const NEARER_WAVES = [260, 520, 780, 1040, 1300]

/** Sky, red moon, hills, sea and the distant ships. The sky and sea run far past the painting. */
function Backdrop() {
  return (
    <>
      <rect className="raid-sky" x="-3840" y="-3000" width="8960" height="3440" fill="url(#fsky)" />
      <circle cx="400" cy="275" r="210" fill="url(#blaze)" />
      <circle cx="400" cy="275" r="104" fill="url(#fmoon)" />
      {[0, ...HIGHER_CLOUDS].map((y) => (
        <Repeated key={y} y={y}>
          <path
            d="M0 196 C120 168 200 206 330 184 C430 168 520 196 640 180 C520 214 420 200 330 212 C200 228 90 206 0 222Z M180 312 C300 292 380 322 540 300 C640 290 700 306 780 300 C660 330 560 322 470 330 C360 340 260 324 180 312Z M720 120 C860 96 980 130 1280 98 V136 C1080 160 900 140 720 120Z"
            fill="#1c0e20"
            fillOpacity="0.72"
          />
        </Repeated>
      ))}
      <Repeated>
        <path
          d="M0 440 V404 L70 372 L130 398 L214 350 L290 402 L372 380 L450 410 L560 384 L640 412 L740 350 L820 392 L900 330 L1010 388 L1100 340 L1200 384 L1280 350 V440Z"
          fill="#2c1322"
        />
      </Repeated>
      <rect className="raid-sea" x="-3840" y="436" width="8960" height="3000" fill="url(#fsea)" />
      {[0, ...NEARER_WAVES].map((y) => (
        <Repeated key={y} y={y}>
          <path
            d="M330 452 H480 M300 470 H440 M352 488 H520 M286 508 H420 M340 530 H470 M250 556 H380 M60 480 H150 M90 530 H230 M20 590 H190 M600 462 H700 M560 500 H650 M130 650 H330 M20 690 H180"
            fill="none"
            stroke="#ffb469"
            strokeOpacity={y ? 0.2 : 0.5}
            strokeWidth="3"
            strokeLinecap="round"
          />
        </Repeated>
      ))}
      <g className="raid-far">
        {FLEET.map((at) => (
          <g key={at} transform={at}>
            <path
              d="M-3 70h6v86h-6zM-42 82C-18 75 20 75 44 82C52 98 50 114 40 126C16 119-14 119-40 126C-32 112-32 96-42 82ZM-62 126C-60 146-50 152-34 154H34C50 152 62 140 70 114C80 146 62 180 34 184H-28C-52 182-66 156-67 130Z"
              fill="#150a12"
            />
          </g>
        ))}
      </g>
    </>
  )
}

/** Where the sea meets the sand. It carries on past the bottom of the painting. */
const SHORE = 'M700 3400 C640 1700 680 1390 620 1240 C560 1090 400 1045 330 940 C270 850 290 781 360 720 C440 650 560 612 740 596'

/** Ripples in the sand below the painting, which only tall windows show. */
const DUNES =
  'M520 800 C640 770 760 790 880 772 M960 850 C1080 822 1200 846 1330 820 M620 930 C760 900 880 925 1010 900 M860 1030 C1000 1000 1140 1030 1290 1000 M760 1130 C900 1100 1020 1125 1160 1105 M900 1240 C1040 1210 1180 1236 1330 1205'

/** The castle on its hill, then the beach, glow, smoke and flames in front of it. */
function Castle({ playing }: { playing: boolean }) {
  return (
    <>
      <path d="M690 600 C740 520 800 500 880 492 L1280 470 H5120 V720 H620Z" fill="#170d12" />
      <Stonework shapes={EXTRA_WALL} />
      <g className="raid-castle">
        <Stonework shapes={FORT} />
      </g>
      <path className="raid-sand" d={`${SHORE} L1280 584 H5120 V3400Z`} fill="url(#fsand)" />
      <path d={DUNES} fill="none" stroke="#7a4a2e" strokeOpacity="0.5" strokeWidth="5" strokeLinecap="round" />
      <path
        d={SHORE}
        transform="translate(0 -4)"
        fill="none"
        stroke="#ffd9a3"
        strokeOpacity="0.6"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <ellipse className="raid-glow" cx="1000" cy="430" rx="470" ry="330" fill="url(#blaze)" />
      {CASTLE_SMOKE.map(({ at, opacity, animation }) => (
        <g key={at} transform={at}>
          <g style={{ animation: playing ? animation : 'none' }}>
            <SmokePuff color="#120a0e" opacity={opacity} />
          </g>
        </g>
      ))}
      {CASTLE_FIRES.map(({ at, grow, animation }) => (
        <g key={at} transform={at}>
          <g className="raid-flame" style={{ animation: playing ? grow : 'none' }}>
            <g style={{ animation: playing ? animation : 'none' }}>
              <Flame />
            </g>
          </g>
        </g>
      ))}
    </>
  )
}

/** Painted stones. */
function Stonework({ shapes }: { shapes: Shape[] }) {
  return shapes.map(({ d, f, s, w }, i) => <path key={i} d={d} fill={f} stroke={s} strokeWidth={w} />)
}

/** The ship that sails in, with the raiders who jump off it. */
function LandingShip({ playing }: { playing: boolean }) {
  return (
    <g className="raid-sail">
      <g transform="translate(400 604)">
        <g className="raid-bob">
          <g className="raid-ship" transform="scale(2.6) translate(0 -184)">
            <Longship lantern={1}>
              {HORDE.map(({ transform, path, run, animation }, i) => (
                <g key={i} className="raid-raider" style={{ transform, animation: playing ? run : 'none' }}>
                  <Barbarian figure={{ path, animation: playing ? animation : 'none' }} />
                </g>
              ))}
            </Longship>
          </g>
        </g>
      </g>
    </g>
  )
}

/** Colors used only in this scene. The ship and fire colors come from the map. Past the painting, the end colors carry on. */
function RaidPaints() {
  return (
    <defs>
      <linearGradient id="fsky" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="440">
        <stop offset="0" stopColor="#090c1d" />
        <stop offset="0.5" stopColor="#3d1730" />
        <stop offset="0.82" stopColor="#a23c1e" />
        <stop offset="1" stopColor="#e8913f" />
      </linearGradient>
      <linearGradient id="fsea" gradientUnits="userSpaceOnUse" x1="0" y1="436" x2="0" y2="720">
        <stop offset="0" stopColor="#8a3b26" />
        <stop offset="0.25" stopColor="#3a1f30" />
        <stop offset="1" stopColor="#080d1a" />
      </linearGradient>
      <linearGradient id="fsand" gradientUnits="userSpaceOnUse" x1="0" y1="584" x2="0" y2="720">
        <stop offset="0" stopColor="#7a4a2e" />
        <stop offset="1" stopColor="#20110d" />
      </linearGradient>
      <radialGradient id="fmoon" cx="0.4" cy="0.35">
        <stop offset="0" stopColor="#ffe2ae" />
        <stop offset="1" stopColor="#ec8a46" />
      </radialGradient>
    </defs>
  )
}
