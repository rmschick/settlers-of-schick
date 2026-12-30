/** One side of the ship/gate die: the black ship, or a gate named for its city track. */
export type Face = 'ship' | 'trade' | 'politics' | 'science'

/** One yellow die and one red die. */
export type Pair = [yellow: number, red: number]

/** Everything that landed on one roll. */
export type Roll = [yellow: number, red: number, face: Face]

/** The saved game. The last item of deck and shipBag is the next one drawn. */
export type Game = {
  version: 1
  /** Totals in play. Always includes 7. */
  nums: number[]
  evenShip: boolean
  deck: Pair[]
  shipBag: Face[]
  history: Roll[]
}

/** Returns an unbiased integer in [0, max). */
export type RandomInt = (max: number) => number
