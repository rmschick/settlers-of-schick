import type { Figure } from './crew'

/** One swaying or jumping barbarian. */
export function Barbarian({ figure }: { figure: Pick<Figure, 'path' | 'animation'> }) {
  return (
    <g style={{ animation: figure.animation }}>
      <path d={figure.path} fill="#060505" />
    </g>
  )
}

/** One flame. The table's burning town and the raid scene share it. */
export function Flame() {
  return (
    <>
      <path
        d="M0 0C-12 -3 -12 -15 -5 -22C-4 -17 -2 -16 -1 -19C-1 -27 2 -33 6 -37C6 -28 13 -22 12 -12C11 -4 6 0 0 0Z"
        fill="#e2571b"
      />
      <path d="M1 0C-6 -2 -6 -10 -1 -14C0 -11 2 -12 3 -19C7 -14 9 -3 1 0Z" fill="#ffd257" />
    </>
  )
}

/** One puff of smoke. */
export function SmokePuff({ color, opacity }: { color: string; opacity: number }) {
  return (
    <path
      d="M-14 0a14 14 0 0 1 8 -17a15 15 0 0 1 25 5a11 11 0 0 1 -3 20h-20a10 10 0 0 1 -10 -8z"
      fill={color}
      fillOpacity={opacity}
    />
  )
}
