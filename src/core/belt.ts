import type { P } from './chain'

/** Wheel in a belt or chain drive. `back` wheels press on the outside of the belt. */
export interface BeltWheel {
  centre: P
  radius: number
  back?: boolean
}
export interface BeltPath {
  length: number
  at: (distance: number) => { point: P; angle: number }
  /** Evenly spread points, moved outwards by an offset */
  loop: (offset: number, step?: number) => [number, number][]
}

const TAU = Math.PI * 2
const wrap = (a: number) => ((a % TAU) + TAU) % TAU

/** Path around wheels given in running order, clockwise with +z to the right and +y up. */
export function beltPath(wheels: readonly BeltWheel[]): BeltPath {
  const n = wheels.length
  // Leaving direction between each pair of wheels
  const runs = wheels.map((a, i) => {
    const b = wheels[(i + 1) % n]!
    const ra = a.back ? -a.radius : a.radius
    const rb = b.back ? -b.radius : b.radius
    const dz = b.centre[0] - a.centre[0]
    const dy = b.centre[1] - a.centre[1]
    const d = Math.hypot(dz, dy)
    // The belt lies on the left of a clockwise wheel
    const angle = Math.atan2(dy, dz) + Math.asin((rb - ra) / d)
    const left = (r: number, c: P): P => [c[0] - Math.sin(angle) * r, c[1] + Math.cos(angle) * r]
    return { angle, from: left(ra, a.centre), to: left(rb, b.centre) }
  })
  type Piece = { length: number; at: (s: number) => { point: P; angle: number } }
  const pieces: Piece[] = []
  wheels.forEach((w, i) => {
    const before = runs[(i + n - 1) % n]!
    const after = runs[i]!
    const sweep = w.back ? wrap(after.angle - before.angle) : wrap(before.angle - after.angle)
    const r = w.radius
    const sense = w.back ? 1 : -1
    pieces.push({
      length: sweep * r,
      at: (s) => {
        const angle = before.angle + (sense * s) / r
        const side = w.back ? -r : r
        return { point: [w.centre[0] - Math.sin(angle) * side, w.centre[1] + Math.cos(angle) * side], angle }
      },
    })
    const length = Math.hypot(after.to[0] - after.from[0], after.to[1] - after.from[1])
    pieces.push({
      length,
      at: (s) => ({ point: [after.from[0] + Math.cos(after.angle) * s, after.from[1] + Math.sin(after.angle) * s], angle: after.angle }),
    })
  })
  const length = pieces.reduce((sum, p) => sum + p.length, 0)
  const at = (distance: number) => {
    let s = ((distance % length) + length) % length
    for (const p of pieces) {
      if (s <= p.length) return p.at(s)
      s -= p.length
    }
    return pieces[0]!.at(0)
  }
  return {
    length,
    at,
    loop: (offset, step = 4) => {
      const count = Math.round(length / step)
      return Array.from({ length: count }, (_, i) => {
        const { point, angle } = at((i * length) / count)
        return [point[0] - Math.sin(angle) * offset, point[1] + Math.cos(angle) * offset]
      })
    },
  }
}
