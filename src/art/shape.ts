/** One painted path: outline, fill, stroke color and stroke width. */
export type Shape = { d: string; f: string; s: string; w: number }

/** Builds a shape. The short name is from the prototype, where the artwork uses it on every line. */
export const P = (d: string, f = 'none', s = 'none', w = 0): Shape => ({ d, f, s, w })
