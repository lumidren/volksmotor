/** Closed chain around sprockets that all lie inside it. Points are [z, y]. */
export type P = readonly [number, number]

export interface Wheel {
  centre: P
  radius: number
}
interface Piece {
  length: number
  at: (s: number) => { point: P; angle: number }
}
export interface ChainPath {
  length: number
  /** Point at a distance along the chain, and the direction of travel (angle from +z). */
  at: (distance: number) => { point: P; angle: number }
  /** Radius of the curve that the rails press into the two long runs */
  railRadius: number
  /** Centres of the two rail curves, in the order of the runs */
  railCentres: [P, P]
}

export const pitchRadius = (teeth: number, pitch: number): number => pitch / (2 * Math.sin(Math.PI / teeth))

const TAU = Math.PI * 2
const wrap = (a: number) => ((a % TAU) + TAU) % TAU
const direction = (from: P, to: P) => Math.atan2(to[1] - from[1], to[0] - from[0])

/** Centre of a circle that touches both wheels from outside, on the given side of the line between them. */
function railCentre(a: Wheel, b: Wheel, radius: number, side: 1 | -1): P {
  const ra = radius + a.radius
  const rb = radius + b.radius
  const dz = b.centre[0] - a.centre[0]
  const dy = b.centre[1] - a.centre[1]
  const d = Math.hypot(dz, dy)
  const along = (d * d + ra * ra - rb * rb) / (2 * d)
  const across = Math.sqrt(ra * ra - along * along) * side
  return [a.centre[0] + (dz * along - dy * across) / d, a.centre[1] + (dy * along + dz * across) / d]
}

/** Arc around a centre. `sense` -1 runs clockwise as seen with +z to the right and +y up. */
function arc(centre: P, radius: number, from: number, to: number, sense: 1 | -1): Piece {
  const sweep = sense === 1 ? wrap(to - from) : wrap(from - to)
  return {
    length: sweep * radius,
    at: (s) => {
      const a = from + (sense * s) / radius
      return { point: [centre[0] + radius * Math.cos(a), centre[1] + radius * Math.sin(a)], angle: a + (sense * Math.PI) / 2 }
    },
  }
}

/**
 * Path over two upper wheels and one lower wheel, running clockwise. The long
 * runs are pressed inwards by rails just far enough to reach the wanted length.
 */
export function chainPath(left: Wheel, right: Wheel, low: Wheel, wanted: number): ChainPath {
  const build = (radius: number): ChainPath => {
    const c1 = railCentre(right, low, radius, 1)
    const c2 = railCentre(low, left, radius, 1)
    const up = Math.PI / 2
    const topLeft: P = [left.centre[0], left.centre[1] + left.radius]
    const run = right.centre[0] - left.centre[0]
    const pieces: Piece[] = [
      { length: run, at: (s) => ({ point: [topLeft[0] + s, topLeft[1]], angle: 0 }) },
      arc(right.centre, right.radius, up, direction(right.centre, c1), -1),
      arc(c1, radius, direction(c1, right.centre), direction(c1, low.centre), 1),
      arc(low.centre, low.radius, direction(low.centre, c1), direction(low.centre, c2), -1),
      arc(c2, radius, direction(c2, low.centre), direction(c2, left.centre), 1),
      arc(left.centre, left.radius, direction(left.centre, c2), up, -1),
    ]
    const length = pieces.reduce((sum, p) => sum + p.length, 0)
    return {
      length,
      railRadius: radius,
      railCentres: [c1, c2],
      at: (distance) => {
        let s = ((distance % length) + length) % length
        for (const p of pieces) {
          if (s <= p.length) return p.at(s)
          s -= p.length
        }
        return pieces[pieces.length - 1]!.at(pieces[pieces.length - 1]!.length)
      },
    }
  }
  // A tighter curve makes the chain longer
  let tight = 190
  let flat = 200000
  for (let i = 0; i < 80; i++) {
    const middle = Math.sqrt(tight * flat)
    if (build(middle).length > wanted) tight = middle
    else flat = middle
  }
  return build(Math.sqrt(tight * flat))
}
