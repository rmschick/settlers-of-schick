import { useEffect, useRef, useState } from 'react'
import { roll, undo } from './game/game'
import type { Game, Roll } from './game/types'
import { prefersReducedMotion } from './motion'
import { cryptoInt } from './random'
import { loadGame, saveGame } from './storage'
import { TUMBLE_MS, TUMBLE_STEPS, spinFrame, type Spin } from './table/tumble'

/** The current game and what can be done with it. */
export type GameControls = {
  /** The game as shown. During a roll it is still the game from before the roll. */
  game: Game
  /** The tumbling dice, or null when they are at rest. */
  spin: Spin | null
  roll: () => void
  undo: () => void
}

/** Holds the game, saves every change, and runs the dice animation. */
export function useGame(): GameControls {
  const [game, setGame] = useState(loadGame)
  const [spin, setSpin] = useState<Spin | null>(null)
  const timer = useRef<number | undefined>(undefined)

  useEffect(() => () => clearInterval(timer.current), [])

  /** Runs the animation, then shows the rolled game. */
  const tumble = (rolled: Game) => {
    const result = rolled.history.at(-1) as Roll
    let left = TUMBLE_STEPS
    setSpin(spinFrame(result, left, cryptoInt))
    timer.current = window.setInterval(() => {
      left -= 1
      if (left > 0) {
        setSpin(spinFrame(result, left, cryptoInt))
        return
      }
      clearInterval(timer.current)
      setSpin(null)
      setGame(rolled)
    }, TUMBLE_MS)
  }

  const rollDice = () => {
    if (spin) return
    const rolled = roll(game, cryptoInt)
    // Saved before the tumble, so a refresh can't change the result.
    saveGame(rolled)
    if (prefersReducedMotion()) setGame(rolled)
    else tumble(rolled)
  }

  const undoRoll = () => {
    if (spin) return
    const previous = undo(game)
    saveGame(previous)
    setGame(previous)
  }

  return { game, spin, roll: rollDice, undo: undoRoll }
}
