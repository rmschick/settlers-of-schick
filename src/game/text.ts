import type { Face, Roll } from './types'
import { voyage, type Voyage } from './voyage'

/** What the table says after a roll: the result, then what players should do. */
export type ResultText = { headline: string; detail: string }

const GATES: Record<Exclude<Face, 'ship'>, { color: string; track: string }> = {
  trade: { color: 'Yellow', track: 'Trade' },
  politics: { color: 'Blue', track: 'Politics' },
  science: { color: 'Green', track: 'Science' },
}
const TOP_LEVEL = 5

/** The city level a red die asks for, such as "Politics level 2 or higher". */
function levelText(track: string, red: number): string {
  const level = Math.max(1, red - 1)
  return `${track} level ${level}${level < TOP_LEVEL ? ' or higher' : ''}`
}

/** What the ship/gate die means, before any robber note. */
function faceText([yellow, red, face]: Roll, landed: boolean): ResultText {
  if (face !== 'ship') {
    const { color, track } = GATES[face]
    return {
      headline: `${color}, red ${red}, yellow ${yellow}`,
      detail: `Take a progress card if you have ${levelText(track, red)}.`,
    }
  }
  if (landed) {
    return {
      headline: 'The barbarians attack',
      detail: 'Settle the battle before anything else. The next ship starts a new voyage.',
    }
  }
  return { headline: 'The ship advances', detail: 'Move the barbarians one space closer.' }
}

/** The robber note for a total of 7, or nothing. */
function robberText([yellow, red]: Roll, attacks: number): string {
  if (yellow + red !== 7) return ''
  return attacks > 0 ? ' Then move the robber.' : ' The robber stays put until the first attack.'
}

/** The headline and detail for the latest roll. */
export function resultText(history: readonly Roll[]): ResultText {
  if (!history) throw new Error('history is required')
  const last = history.at(-1)
  if (!last) return { headline: 'Ready to roll', detail: 'The first roll starts the game.' }
  const { attacks, landed } = voyage(history)
  const { headline, detail } = faceText(last, landed)
  return { headline, detail: detail + robberText(last, attacks) }
}

/** How far the barbarians are from landing. */
export function shipText(current: Voyage): string {
  if (!current) throw new Error('current is required')
  const { landed, shipsLeft } = current
  if (landed) return 'The barbarians have landed'
  return `Barbarians land in ${shipsLeft} more ${shipsLeft === 1 ? 'ship' : 'ships'}`
}
