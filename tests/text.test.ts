import { describe, expect, it } from 'vitest'
import { resultText, shipText } from '../src/game/text'
import type { Face } from '../src/game/types'
import { voyage } from '../src/game/voyage'
import { historyOf } from './helpers'

const ships = (count: number): Face[] => Array.from({ length: count }, () => 'ship')

describe('voyage', () => {
  it('counts spaces from ships only', () => {
    expect(voyage([])).toEqual({ space: 0, shipsLeft: 7, attacks: 0, landed: false })
    expect(voyage(historyOf(['ship', 'trade', 'ship']))).toMatchObject({ space: 2, shipsLeft: 5 })
  })

  it('lands on the seventh ship and stays until the next roll', () => {
    expect(voyage(historyOf(ships(7)))).toEqual({ space: 7, shipsLeft: 0, attacks: 1, landed: true })
    expect(voyage(historyOf([...ships(7), 'trade']))).toMatchObject({ space: 0, landed: false })
    expect(voyage(historyOf(ships(8)))).toMatchObject({ space: 1, landed: false })
    expect(voyage(historyOf(ships(14)))).toMatchObject({ attacks: 2, landed: true })
  })

  it('says how many ships are left', () => {
    expect(shipText(voyage([]))).toBe('Barbarians land in 7 more ships')
    expect(shipText(voyage(historyOf(ships(6))))).toBe('Barbarians land in 1 more ship')
    expect(shipText(voyage(historyOf(ships(7))))).toBe('The barbarians have landed')
  })
})

describe('resultText', () => {
  it('invites the first roll', () => {
    expect(resultText([])).toEqual({ headline: 'Ready to roll', detail: 'The first roll starts the game.' })
  })

  it.each([
    [1, 'level 1 or higher'],
    [2, 'level 1 or higher'],
    [3, 'level 2 or higher'],
    [5, 'level 4 or higher'],
    [6, 'level 5'],
  ])('asks for the right city level on red %i', (red, level) => {
    expect(resultText([[3, red, 'politics']])).toEqual({
      headline: `Blue, red ${red}, yellow 3`,
      detail: `Take a progress card if you have Politics ${level}.`,
    })
  })

  it('names each gate and its track', () => {
    expect(resultText([[4, 4, 'trade']])).toMatchObject({ headline: 'Yellow, red 4, yellow 4' })
    expect(resultText([[4, 4, 'trade']]).detail).toContain('Trade level 3')
    expect(resultText([[4, 4, 'science']])).toMatchObject({ headline: 'Green, red 4, yellow 4' })
    expect(resultText([[4, 4, 'science']]).detail).toContain('Science level 3')
  })

  it('describes a ship moving and landing', () => {
    expect(resultText(historyOf(ships(6)))).toEqual({
      headline: 'The ship advances',
      detail: 'Move the barbarians one space closer.',
    })
    expect(resultText(historyOf(ships(7)))).toEqual({
      headline: 'The barbarians attack',
      detail: 'Settle the battle before anything else. The next ship starts a new voyage.',
    })
  })

  it('holds the robber until the first attack', () => {
    const stays = ' The robber stays put until the first attack.'
    const moves = ' Then move the robber.'
    expect(resultText(historyOf(ships(6), 3, 4)).detail.endsWith(stays)).toBe(true)
    expect(resultText(historyOf(ships(7), 3, 4)).detail.endsWith(moves)).toBe(true)
    expect(resultText(historyOf([...ships(7), 'trade'], 3, 4)).detail.endsWith(moves)).toBe(true)
    expect(resultText(historyOf(ships(8))).detail).not.toContain('robber')
  })
})
