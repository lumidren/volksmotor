import { beltPath, type BeltPath, type BeltWheel } from '../../../core/belt'
import type { Point } from '../../../core/geometry/outline'
import { dim } from '../facts'
import { layout as L } from './layout'

/** Paths of the chains and the belt, in the order of VW's three planes. Places are [z, y], seen from the pulley end. */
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
const pitch = dim('cam-chain-pitch')
/** Wheel that stands for a curved rail. It touches the chain from outside at `touch`, pressing towards `push`. */
const rail = (touch: Point, push: Point, radius: number): BeltWheel & { centre: Point } => {
  const l = Math.hypot(...push)
  return { centre: [touch[0] - (push[0] / l) * radius, touch[1] - (push[1] / l) * radius], radius, back: true }
}

// ------------------------------------------------------------ first plane: balance shafts
export const shafts = { exhaust: [-85, 124] as Point, idler: [87, 36.05] as Point, intake: [89, 78] as Point, gear: { teeth: 21, module: 2 } }
export const balance = (() => {
  const teeth = { crank: dim('balance-chain-crank-teeth'), exhaust: dim('balance-chain-teeth'), idler: dim('balance-chain-teeth') }
  const radius = { crank: circle(teeth.crank, pitch), exhaust: circle(teeth.exhaust, pitch), idler: circle(teeth.idler, pitch) }
  const count = dim('balance-chain-links')
  const guide = rail([9.5, 93.6], [-0.451, -0.892], 190)
  const slide = rail([62.2, -7.1], [-0.598, 0.801], 190)
  const wheels = (t: number): BeltWheel[] => [
    { centre: shafts.exhaust, radius: radius.exhaust }, guide, { centre: shafts.idler, radius: radius.idler }, slide, { centre: [0, 0], radius: radius.crank },
    rail([-73 + 0.905 * t, 46 + 0.426 * t], [0.905, 0.426], 130),
  ]
  const { t, path } = fit(wheels, 1, 13, count * pitch)
  return { pitch, count, teeth, radius, guide, slide, tension: rail([-73 + 0.905 * t, 46 + 0.426 * t], [0.905, 0.426], 130), path }
})()

// ------------------------------------------------------------ second plane: camshafts
export const cams = (() => {
  const teeth = { crank: dim('cam-chain-crank-teeth'), cam: dim('cam-chain-teeth') }
  const radius = { crank: circle(teeth.crank, pitch), cam: circle(teeth.cam, pitch) }
  const count = dim('cam-chain-links')
  const guide = rail([45, 166], [-0.977, 0.2135], 900)
  const wheels = (t: number): BeltWheel[] => [
    { centre: [-L.camZ, L.camY], radius: radius.cam }, { centre: [L.camZ, L.camY], radius: radius.cam }, guide, { centre: [0, 0], radius: radius.crank }, rail([-60 + t, 185 - 0.2 * t], [0.977, 0.2135], 330),
  ]
  const { t, path } = fit(wheels, 1, 40, count * pitch)
  return { pitch, count, teeth, radius, guide, tension: rail([-60 + t, 185 - 0.2 * t], [0.977, 0.2135], 330), path }
})()

// ------------------------------------------------------------ third plane: oil pump
export const pumpAt: Point = [-14, -117.9]
/** Two gears in the oil pump: the first one is driven, and turns the second */
export const pumpGears = { teeth: 14, module: 2.2, from: -206, to: -182, driven: [pumpAt[0] - 30.8, pumpAt[1]] as Point }
export const pumpChain = (() => {
  const teeth = { crank: dim('cam-chain-crank-teeth'), pump: dim('pump-chain-teeth') }
  const radius = { crank: circle(teeth.crank, pitch), pump: circle(teeth.pump, pitch) }
  const count = dim('pump-chain-links')
  const wheels = (t: number): BeltWheel[] => [{ centre: [0, 0], radius: radius.crank }, rail([13 - t, -61], [-0.993, 0.118], 150), { centre: pumpAt, radius: radius.pump }]
  const { t, path } = fit(wheels, 0.5, 7, count * pitch)
  return { pitch, count, teeth, radius, tension: rail([13 - t, -61], [-0.993, 0.118], 150), path, ratio: teeth.crank / teeth.pump }
})()

// ------------------------------------------------------------ belt of the coolant pump, at the gearbox end
export const coolantBelt = (() => {
  const p = dim('coolant-belt-pitch')
  const teeth = { drive: dim('coolant-drive-teeth'), pump: dim('coolant-pump-teeth') }
  const radius = { drive: circle(teeth.drive, p), pump: circle(teeth.pump, p) }
  const count = dim('coolant-belt-teeth')
  const centre = (t: number): Point => [shafts.intake[0] + 0.66 * t, shafts.intake[1] + 0.751 * t]
  const { t, path } = fit((d) => [{ centre: shafts.intake, radius: radius.drive }, { centre: centre(d), radius: radius.pump }], 40, 90, count * p)
  return { pitch: p, teeth, radius, count, pump: centre(t), path }
})()
export { phase } from '../../fours/phase'
