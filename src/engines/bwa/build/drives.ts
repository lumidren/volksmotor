import { beltPath, type BeltPath, type BeltWheel } from '../../../core/belt'
import type { Point } from '../../../core/geometry/outline'
import { dim } from '../facts'
import { layout as L } from './layout'

/** Paths of the belts and chains. Loaded in the browser too, because the parts move along them. */
const circle = (teeth: number, pitch: number) => (teeth * pitch) / (2 * Math.PI)
/** Moves one wheel until the path has a whole number of pitches. */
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

// ------------------------------------------------------------ timing belt
export const belt = (() => {
  const pitch = dim('belt-pitch')
  const teeth = { crank: dim('belt-crank-teeth'), cam: dim('belt-cam-teeth'), pump: dim('belt-pump-teeth') }
  const radius = { crank: circle(teeth.crank, pitch), cam: circle(teeth.cam, pitch), pump: circle(teeth.pump, pitch), tensioner: 26.5, guide: 14 }
  const centre = { cam: [-L.camZ, L.camY] as Point, pump: [58, 127] as Point, guide: [60, 236] as Point }
  const wheels = (z: number): BeltWheel[] => [
    { centre: centre.cam, radius: radius.cam },
    { centre: centre.guide, radius: radius.guide, back: true },
    { centre: centre.pump, radius: radius.pump },
    { centre: [0, 0], radius: radius.crank },
    { centre: [z, 232], radius: radius.tensioner, back: true },
  ]
  const count = dim('belt-teeth')
  const { t, path } = fit(wheels, -70, 5, count * pitch)
  return { pitch, count, teeth, radius, centre: { ...centre, tensioner: [t, 232] as Point }, path }
})()

// ------------------------------------------------------------ chain between the camshafts, seen from the pulley end
export const camChain = (() => {
  const pitch = dim('cam-chain-pitch')
  const teeth = dim('cam-chain-teeth')
  const count = dim('cam-chain-links')
  const r = circle(teeth, pitch)
  const shoe = 60
  const wheels = (drop: number): BeltWheel[] => [
    { centre: [-L.camZ, L.camY], radius: r },
    { centre: [L.camZ, L.camY], radius: r },
    // Shoe of the tensioner: presses the lower run down from inside
    { centre: [0, L.camY - r - drop + shoe], radius: shoe },
  ]
  const { t, path } = fit(wheels, 0.5, 34, count * pitch)
  return { pitch, teeth, count, radius: r, shoe, shoeCentre: [0, L.camY - r - t + shoe] as Point, path }
})()

// ------------------------------------------------------------ oil pump and balance shafts
export const unit = {
  /** Balance shafts, the shaft that drives them, and the oil pump, as [z, y] */
  a: [-20, -112] as Point, b: [20, -112] as Point, input: [-50, -152] as Point, pump: [45, -150] as Point,
  gear: { drive: 30, driven: 20, module: 2, from: -158, to: -144 },
}
export const unitChain = (() => {
  const pitch = dim('unit-chain-pitch')
  const count = dim('unit-chain-links')
  const teeth = { crank: dim('unit-crank-teeth'), pump: dim('unit-pump-teeth'), input: dim('unit-balance-teeth') }
  const radius = { crank: circle(teeth.crank, pitch), pump: circle(teeth.pump, pitch), input: circle(teeth.input, pitch) }
  const shoe = 45
  const wheels = (z: number): BeltWheel[] => [
    { centre: [0, 0], radius: radius.crank },
    { centre: [z + shoe, -72], radius: shoe, back: true },
    { centre: unit.pump, radius: radius.pump },
    { centre: unit.input, radius: radius.input },
  ]
  const { t, path } = fit(wheels, 50, 24, count * pitch)
  return { pitch, count, teeth, radius, shoe, shoeCentre: [t + shoe, -72] as Point, path, ratio: { pump: teeth.crank / teeth.pump, input: teeth.crank / teeth.input } }
})()

/** Turn of a wheel, from +y towards +z, that puts its teeth between the pins of a chain or the teeth of a belt at crank angle 0. */
export function phase(path: BeltPath, count: number, pitch: number, centre: Point, radius: number, teeth: number, offset = 0): number {
  let best = 0
  let depth = Infinity
  for (let i = 0; i < count; i++) {
    const { point } = path.at((i + offset) * pitch)
    const away = Math.abs(Math.hypot(point[0] - centre[0], point[1] - centre[1]) - radius)
    if (away < depth - 1e-6) {
      depth = away
      best = Math.atan2(point[0] - centre[0], point[1] - centre[1])
    }
  }
  return best + (offset === 0 ? Math.PI / teeth : 0)
}
