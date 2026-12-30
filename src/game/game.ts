import { SHIP_DIE, buildDeck, rollShipDie, shuffle } from './deck'
import { DEFAULT_NUMS, normalizeNums } from './numbers'
import type { Face, Game, Pair, RandomInt } from './types'

/** A fresh game with nothing rolled. */
export function newGame(nums: readonly number[] = DEFAULT_NUMS, evenShip = false): Game {
  return { version: 1, nums: normalizeNums(nums), evenShip, deck: [], shipBag: [], history: [] }
}

/** The pairs to draw from. A new deck is shuffled only once the old one is empty. */
function readyDeck(game: Game, random: RandomInt): Pair[] {
  return game.deck.length > 0 ? game.deck.slice() : shuffle(buildDeck(game.nums), random)
}

/**
 * The ship faces to draw from. An undone face is always used first.
 * Otherwise it is a shuffled bag of six, or a single independent throw.
 */
function readyShipBag(game: Game, random: RandomInt): Face[] {
  if (game.shipBag.length > 0) return game.shipBag.slice()
  return game.evenShip ? shuffle(SHIP_DIE, random) : [rollShipDie(random)]
}

/** Rolls all three dice and returns the next game. */
export function roll(game: Game, random: RandomInt): Game {
  if (!game) throw new Error('game is required')
  if (!random) throw new Error('random is required')
  const deck = readyDeck(game, random)
  const shipBag = readyShipBag(game, random)
  const [yellow, red] = deck.pop() as Pair
  const face = shipBag.pop() as Face
  return { ...game, deck, shipBag, history: [...game.history, [yellow, red, face]] }
}

/** Takes back the last roll and puts its dice on top, so rolling again repeats it. */
export function undo(game: Game): Game {
  if (!game) throw new Error('game is required')
  const last = game.history.at(-1)
  if (!last) return game
  const [yellow, red, face] = last
  return {
    ...game,
    deck: [...game.deck, [yellow, red]],
    shipBag: [...game.shipBag, face],
    history: game.history.slice(0, -1),
  }
}
