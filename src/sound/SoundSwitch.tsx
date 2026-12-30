const WAVES = 'M13.5 7.5a4 4 0 0 1 0 5M15.8 5a7.5 7.5 0 0 1 0 10'
const CROSS = 'M13.5 7.5l4.5 5M18 7.5l-4.5 5'

/** The header button that turns sound on and off. */
export function SoundSwitch({ on, onClick }: { on: boolean; onClick: () => void }) {
  return (
    <button type="button" className="header-button sound-switch" aria-pressed={on} onClick={onClick}>
      <svg
        aria-hidden="true"
        width="20"
        height="20"
        viewBox="0 0 20 20"
        fill="none"
        stroke="#f6ecd9"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M3 7.5h3L10.5 4v12L6 12.5H3z" fill="#f6ecd9" />
        <path d={on ? WAVES : CROSS} />
      </svg>
      {on ? 'Sound on' : 'Sound off'}
    </button>
  )
}
