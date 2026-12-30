import { useEffect, useRef } from 'react'
import { FORT } from '../art/fort'
import { Barbarian, Flame, SmokePuff } from '../art/pieces'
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
    <svg className="raid-picture" aria-hidden="true" viewBox="0 0 1280 720" preserveAspectRatio="xMidYMid slice">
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

/** Sky, red moon, hills, sea and the distant ships. */
function Backdrop() {
  return (
    <>
      <rect width="1280" height="440" fill="url(#fsky)" />
      <circle cx="400" cy="275" r="210" fill="url(#blaze)" />
      <circle cx="400" cy="275" r="104" fill="url(#fmoon)" />
      <path
        d="M0 196 C120 168 200 206 330 184 C430 168 520 196 640 180 C520 214 420 200 330 212 C200 228 90 206 0 222Z M180 312 C300 292 380 322 540 300 C640 290 700 306 780 300 C660 330 560 322 470 330 C360 340 260 324 180 312Z M720 120 C860 96 980 130 1280 98 V136 C1080 160 900 140 720 120Z"
        fill="#1c0e20"
        fillOpacity="0.72"
      />
      <path
        d="M0 440 V404 L70 372 L130 398 L214 350 L290 402 L372 380 L450 410 L560 384 L640 412 L740 350 L820 392 L900 330 L1010 388 L1100 340 L1200 384 L1280 350 V440Z"
        fill="#2c1322"
      />
      <rect y="436" width="1280" height="284" fill="url(#fsea)" />
      <path
        d="M330 452 H480 M300 470 H440 M352 488 H520 M286 508 H420 M340 530 H470 M250 556 H380 M60 480 H150 M90 530 H230 M20 590 H190 M600 462 H700 M560 500 H650 M130 650 H330 M20 690 H180"
        fill="none"
        stroke="#ffb469"
        strokeOpacity="0.5"
        strokeWidth="3"
        strokeLinecap="round"
      />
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

/** The castle on its hill, then the beach, glow, smoke and flames in front of it. */
function Castle({ playing }: { playing: boolean }) {
  return (
    <>
      <path d="M690 600 C740 520 800 500 880 492 L1280 470 V720 H620Z" fill="#170d12" />
      {FORT.map(({ d, f, s, w }, i) => (
        <path key={i} d={d} fill={f} stroke={s} strokeWidth={w} />
      ))}
      <path d="M360 720 C440 650 560 612 740 596 L1280 584 V720Z" fill="url(#fsand)" />
      <path
        d="M352 720 C436 646 556 606 742 592"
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
          <g style={{ animation: playing ? grow : 'none' }}>
            <g style={{ animation: playing ? animation : 'none' }}>
              <Flame />
            </g>
          </g>
        </g>
      ))}
    </>
  )
}

/** The ship that sails in, with the raiders who jump off it. */
function LandingShip({ playing }: { playing: boolean }) {
  return (
    <g className="raid-sail">
      <g transform="translate(400 604)">
        <g className="raid-bob">
          <g transform="scale(2.6) translate(0 -184)">
            <Longship lantern={1}>
              {HORDE.map(({ transform, path, run, animation }, i) => (
                <g key={i} style={{ transform, animation: playing ? run : 'none' }}>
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

/** Colors used only in this scene. The ship and fire colors come from the map. */
function RaidPaints() {
  return (
    <defs>
      <linearGradient id="fsky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#090c1d" />
        <stop offset="0.5" stopColor="#3d1730" />
        <stop offset="0.82" stopColor="#a23c1e" />
        <stop offset="1" stopColor="#e8913f" />
      </linearGradient>
      <linearGradient id="fsea" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#8a3b26" />
        <stop offset="0.25" stopColor="#3a1f30" />
        <stop offset="1" stopColor="#080d1a" />
      </linearGradient>
      <linearGradient id="fsand" x1="0" y1="0" x2="0" y2="1">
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
