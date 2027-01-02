import { Vector3, type BufferGeometry } from 'three'
import { grow, trace, type Outline } from '../geometry/outline'
import { combine, drill, extrude, solidFromTriangles, type Finish } from '../geometry/solid'

type Height = (x: number, z: number) => number
type Area = readonly [number, number, number, number]

/** Solid between a height above every place and a flat end at `to`. */
export function relief([x0, x1, z0, z1]: Area, height: Height, to: number, step = 5, finish: Finish = 0): BufferGeometry {
  const nx = Math.ceil((x1 - x0) / step)
  const nz = Math.ceil((z1 - z0) / step)
  const at = (i: number, k: number, flat: boolean) => {
    const x = x0 + ((x1 - x0) * i) / nx
    const z = z0 + ((z1 - z0) * k) / nz
    return new Vector3(x, flat ? to : height(x, z), z)
  }
  const out: number[] = []
  const quad = (...p: [Vector3, Vector3, Vector3, Vector3]) => {
    const [a, b, c, d] = p
    for (const q of [a, b, c, a, c, d]) out.push(q.x, q.y, q.z)
  }
  for (let i = 0; i < nx; i++)
    for (let k = 0; k < nz; k++) {
      quad(at(i, k, false), at(i, k + 1, false), at(i + 1, k + 1, false), at(i + 1, k, false))
      quad(at(i, k, true), at(i + 1, k, true), at(i + 1, k + 1, true), at(i, k + 1, true))
    }
  for (let i = 0; i < nx; i++) {
    quad(at(i, 0, false), at(i + 1, 0, false), at(i + 1, 0, true), at(i, 0, true))
    quad(at(i, nz, false), at(i, nz, true), at(i + 1, nz, true), at(i + 1, nz, false))
  }
  for (let k = 0; k < nz; k++) {
    quad(at(0, k, false), at(0, k, true), at(0, k + 1, true), at(0, k + 1, false))
    quad(at(nx, k, false), at(nx, k + 1, false), at(nx, k + 1, true), at(nx, k, true))
  }
  return solidFromTriangles(out, finish)
}

export interface CoverShape {
  edge: Outline
  area: Area
  /** Height of the upper side, before its edge is rounded */
  crown: Height
  /** Height of the lower edge */
  rim: Height
  wall: number
  round: number
}
/** Curved plastic cover: a thin shell with a round edge, and whatever lies on it or is cut into it. */
export function curvedCover({ edge, area, crown, rim, wall, round }: CoverShape) {
  const [low, high] = [330, 620]
  /** The edge bends down in a quarter of a circle */
  const fall = (x: number, z: number, r: number, by = 0) => {
    const depth = -(edge(x, z) - by)
    if (depth >= r) return 0
    const d = r - Math.max(0, depth)
    return r - Math.sqrt(Math.max(0, r * r - d * d))
  }
  const top: Height = (x, z) => crown(x, z) - fall(x, z, round)
  const wider: Area = [area[0] - 11, area[1] + 11, area[2] - 11, area[3] + 11]
  /** A figure that follows the upper side, between two heights from it */
  const skin = (shape: Outline, from: number, to: number, finish: Finish = 0, step = 0.9): BufferGeometry =>
    drill(extrude(trace(shape, area, step), 'y', low, high, { finish }), relief(wider, (x, z) => top(x, z) + to, high + 20, 6, finish), relief(wider, (x, z) => top(x, z) + from, low - 20, 6))
  const shell = (cuts: readonly { shape: Outline; deep: number }[] = [], holes: readonly Outline[] = []): BufferGeometry => {
    const outer = drill(extrude(trace(edge, area), 'y', low, high), relief(wider, top, high + 20, 4), relief(wider, rim, low - 20, 8))
    const room = drill(extrude(trace(grow(edge, -wall), area), 'y', low - 30, high - 1), relief(wider, (x, z) => crown(x, z) - wall - fall(x, z, Math.max(2, round - wall), -wall), high + 20, 4))
    return drill(outer, room, ...holes.map((h) => extrude(trace(h, area), 'y', low - 40, high + 40)), ...cuts.map((c) => drill(extrude(trace(c.shape, area, 0.9), 'y', low, high - 2), relief(wider, (x, z) => top(x, z) - c.deep, low - 20, 6))))
  }
  return { top, skin, shell, join: (...parts: BufferGeometry[]) => combine(parts) }
}
/** Places an outline on the cover so that it reads from the front of the car */
export const flat = (shape: Outline, x: number, z: number, turn = 0): Outline => {
  const [c, s] = [Math.cos(turn), Math.sin(turn)]
  return (u, v) => shape((u - x) * c - (v - z) * s, -((u - x) * s + (v - z) * c))
}
