import { beltPath, type BeltPath, type BeltWheel } from '../../core/belt'
import { blend, box, circle, cut, grow, halfPlane, overlap, polygon, type Outline, type Point } from '../../core/geometry/outline'
import type { Vr } from './layout'

/** Places along the crank and around it that the builders of both VR6 engines share. The chains are at the gearbox end. */
export const X = {
  front: -222, rear: 222,
  /** Planes of the two chains, and the end of the room around them */
  primary: 234, cams: 247, caseBack: 222, caseFront: 262,
  pulley: -258, pulleyHalf: 10.7, flywheel: 283,
}
export const sump = -64
export const wide = 102
export const journal = 12.5
export const bearingHalf = 6
export const sumpBolts: Point[] = [-1, 1].flatMap((s) => Array.from({ length: 8 }, (_, i): Point => [-203 + i * 58, s * (wide + 2.5)]))

const wheelRadius = (teeth: number, pitch: number) => (teeth * pitch) / (2 * Math.PI)
/** Moves one wheel until the path has a whole number of pitches */
function fit(build: (t: number) => readonly BeltWheel[], from: number, to: number, wanted: number): { t: number; path: BeltPath } {
  let [a, b] = [from, to]
  const more = beltPath(build(b)).length > beltPath(build(a)).length
  for (let i = 0; i < 50; i++) {
    const middle = (a + b) / 2
    if (beltPath(build(middle)).length > wanted === more) b = middle
    else a = middle
  }
  return { t: (a + b) / 2, path: beltPath(build((a + b) / 2)) }
}
type Rail = BeltWheel & { centre: Point }
/** Wheel that stands for a curved rail on the back of a chain: it touches at `at` and presses along `push` */
const rail = (at: Point, push: Point, radius: number): Rail => {
  const l = Math.hypot(...push)
  return { centre: [at[0] - (push[0] / l) * radius, at[1] - (push[1] / l) * radius], radius, back: true }
}

/** Both chains. Places are [z, y]. The path runs clockwise with +z to the right, which is the view from the pulley end. */
export function vrChains(L: Vr, pump: { at: Point; teeth: number } | null) {
  const pitch = L.dim('chain-pitch')
  const shaft: Point = [-126, 153]
  const teeth = { crank: L.dim('primary-crank-teeth'), big: L.dim('primary-teeth'), small: L.dim('cam-drive-teeth'), cam: L.dim('cam-teeth') }
  const radius = { crank: wheelRadius(teeth.crank, pitch), big: wheelRadius(teeth.big, pitch), small: wheelRadius(teeth.small, pitch), cam: wheelRadius(teeth.cam, pitch), pump: pump ? wheelRadius(pump.teeth, pitch) : 0 }
  const primary = (() => {
    const count = L.dim('primary-links')
    const build = (t: number): BeltWheel[] => [{ centre: [0, 0], radius: radius.crank }, rail([-99 + 0.83 * t, 28 + 0.56 * t], [0.83, 0.56], 90), { centre: shaft, radius: radius.big }]
    const { t, path } = fit(build, 20, 40, count * pitch)
    return { pitch, count, path, tension: rail([-99 + 0.83 * t, 28 + 0.56 * t], [0.83, 0.56], 90) }
  })()
  const cams = (() => {
    const count = L.dim('cam-links')
    const build = (t: number): BeltWheel[] => [
      { centre: [-L.camZ, L.camY], radius: radius.cam }, { centre: [L.camZ, L.camY], radius: radius.cam }, ...(pump ? [{ centre: pump.at, radius: radius.pump, back: true }] : []),
      { centre: shaft, radius: radius.small }, rail([-132 + t, 284], [1, 0.12], 100),
    ]
    const { t, path } = fit(build, 4, 60, count * pitch)
    return { pitch, count, path, tension: rail([-132 + t, 284], [1, 0.12], 100) }
  })()
  return { pitch, shaft, teeth, radius, primary, cams, pump, ratio: teeth.crank / teeth.big }
}
export type VrChains = ReturnType<typeof vrChains>

/** Outline of the room for the chains: crankshaft below, intermediate shaft at the exhaust side, both camshafts on top */
export function caseOutline(L: Vr): { outer: Outline; inner: Outline; wall: Outline } {
  const top = L.camY + 52
  const shape = polygon([[-102, sump - 40], [102, sump - 40], [102, 60], [112, 180], [124, 250], [126, L.camY + 14], [104, top - 14], [58, top], [-58, top], [-104, top - 14], [-126, L.camY + 14], [-130, 276], [-182, 210], [-182, 92], [-138, 40], [-132, -14], [-104, sump]], 5)
  const outer: Outline = blend(4, shape, circle(-126, 153, 61))
  const inner = grow(outer, -6)
  return { outer, inner, wall: cut(outer, inner) }
}
export const between = (from: number, to: number): Outline => overlap(halfPlane(0, -1, -from), halfPlane(0, 1, to))
export const around = (z: number, y: number, a: number, b: number): Outline => box(z - a, z + a, y - b, y + b, 3)
