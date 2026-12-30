import { memo, useEffect, useLayoutEffect, useRef } from 'react'
import { FACES } from '../art/faces'
import type { Roll } from '../game/types'
import { prefersReducedMotion } from '../motion'

/** Width of one stop, which is how far the strip moves when a roll joins it. */
const STOP_WIDTH = 144

/** The strip of earlier rolls. The newest is at the right end, one roll behind the dice. */
export const HistoryTrack = memo(function HistoryTrack({ history }: { history: Roll[] }) {
  const strip = useRef<HTMLDivElement>(null)
  useSlideIn(strip, history.length)
  useWheelScroll(strip)

  const scroll = (direction: -1 | 1) => {
    const el = strip.current
    if (!el) return
    el.scrollBy({ left: direction * el.clientWidth * 0.8, behavior: prefersReducedMotion() ? 'auto' : 'smooth' })
  }

  return (
    <footer className="history">
      <ScrollButton label="Scroll to older rolls" arrow="M13 3L6 10L13 17" onClick={() => scroll(-1)} />
      <div ref={strip} className="strip" tabIndex={0} role="group" aria-label="Earlier rolls, newest on the right">
        {history
          .slice(0, -1)
          .map((entry, i) => <Stop key={i} roll={entry} />)
          .reverse()}
      </div>
      <ScrollButton label="Scroll to newer rolls" arrow="M7 3L14 10L7 17" onClick={() => scroll(1)} />
    </footer>
  )
})

type StripRef = React.RefObject<HTMLDivElement | null>

/** Returns to the newest end when the rolls change, and slides a new one in from the right. */
function useSlideIn(strip: StripRef, rolls: number) {
  const before = useRef(rolls)
  useLayoutEffect(() => {
    const added = rolls > before.current
    const changed = rolls !== before.current
    before.current = rolls
    if (!strip.current || !changed) return
    strip.current.scrollTo({ left: 0, behavior: 'instant' })
    if (!added || prefersReducedMotion()) return
    for (const stop of strip.current.children) {
      stop.animate([{ transform: `translateX(${STOP_WIDTH}px)` }, { transform: 'none' }], {
        duration: 450,
        easing: 'ease-out',
      })
    }
  }, [strip, rolls])
}

/** Lets a normal mouse wheel scroll the strip sideways. */
function useWheelScroll(strip: StripRef) {
  useEffect(() => {
    const el = strip.current
    if (!el) return
    const onWheel = (event: WheelEvent) => {
      if (Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return
      const start = el.scrollLeft
      el.scrollBy({ left: event.deltaY, behavior: 'instant' })
      // At either end the page scrolls as usual.
      if (el.scrollLeft !== start) event.preventDefault()
    }
    // React's own wheel handler can't stop the page from scrolling too.
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [strip])
}

/** One earlier roll: gate, red and yellow, with a dot on the dotted line. */
function Stop({ roll: [yellow, red, face] }: { roll: Roll }) {
  const { name, icon, chipColor } = FACES[face]
  const ship = face === 'ship'
  return (
    <div role="img" aria-label={`${name}, red ${red}, yellow ${yellow}`} className="stop">
      <div className="chips">
        <span className="chip" style={{ background: ship ? '#eadfc6' : chipColor }}>
          <svg aria-hidden="true" viewBox="0 0 100 100">
            <path d={icon} fill={ship ? '#17171a' : '#ffffff'} fillRule="evenodd" />
          </svg>
        </span>
        <span className="chip chip-red">{red}</span>
        <span className="chip chip-yellow">{yellow}</span>
      </div>
      <div className="line" aria-hidden="true">
        <span className="dot" style={{ background: chipColor }} />
      </div>
    </div>
  )
}

/** An arrow button at one end of the strip. */
function ScrollButton({ label, arrow, onClick }: { label: string; arrow: string; onClick: () => void }) {
  return (
    <button type="button" className="button-scroll" aria-label={label} onClick={onClick}>
      <svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20">
        <path d={arrow} fill="none" stroke="#f6ecd9" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  )
}
