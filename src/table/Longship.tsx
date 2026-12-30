import type { ReactNode } from 'react'

const SHIELDS = [-32, -16, 0, 16, 32]

type LongshipProps = {
  /** Lantern brightness, 0 to 1. */
  lantern: number
  /** The people. They are drawn behind the hull, so they look like they stand in the ship. */
  children: ReactNode
}

/** The barbarian ship. Its colors come from the map's shared paints. */
export function Longship({ lantern, children }: LongshipProps) {
  return (
    <>
      <path d="M-70 180 C-30 194 44 194 72 176 C44 186 -20 186 -70 180Z" fill="#dcebef" fillOpacity="0.55" />
      <path d="M-3 58 h6 v98 h-6z" fill="#20130b" />
      <g transform="translate(0 -4) translate(0 78) scale(1 0.86) translate(0 -78)">
        <path
          d="M-42 82 C-18 75 20 75 44 82 C52 98 50 114 40 126 C16 119 -14 119 -40 126 C-32 112 -32 96 -42 82Z"
          fill="url(#sail)"
        />
        <path
          d="M-28 79 C-19 94 -19 108 -26 122 L-13 120.5 C-6 106 -6 92 -14 77Z M2 76.5 C9 92 9 106 2 120.5 L16 121.5 C24 108 24 92 17 77.5Z M31 79.5 C39 94 38 110 30 123 L40 126 C50 114 52 98 44 82Z"
          fill="#8e2219"
        />
      </g>
      <path d="M-46 75 H47" stroke="#20130b" strokeWidth="5" strokeLinecap="round" />
      <path d="M2 66 V55 L24 60 L2 65" fill="#8e1f18" />
      <ellipse className="fade" cx="1" cy="138" rx="68" ry="33" fill="url(#lantern)" style={{ opacity: lantern }} />
      {children}
      <path
        d="M-62 126 C-60 146 -50 152 -34 154 H34 C50 152 62 140 70 114 C69 108 75 106 77 111 C80 146 62 180 34 184 H-28 C-52 182 -66 156 -67 130 C-68 122 -62 120 -62 126Z"
        fill="url(#hull)"
        stroke="#0b0603"
        strokeWidth="1"
      />
      <path d="M-55 160 C-30 166 34 166 62 156 M-46 171 C-24 176 28 176 50 169" fill="none" stroke="#000000" strokeWidth="2" />
      {SHIELDS.map((x, i) => (
        <circle key={x} cx={x} cy="158" r="7" fill={i % 2 ? '#8a7a5c' : '#7c2018'} stroke="#0e0805" strokeWidth="2" />
      ))}
    </>
  )
}
