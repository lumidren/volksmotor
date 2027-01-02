import { BufferGeometry, Matrix4 } from 'three'
import { bolt } from '../../../core/geometry/bolt'
import { blend, box, circle, circleLoop, trace, withHoles, type Point } from '../../../core/geometry/outline'
import { pipe, type Spot } from '../../../core/geometry/pipe'
import { combine, drill, extrude, moved, revolve, rod, set, tube, weld } from '../../../core/geometry/solid'
import { gear } from '../../../core/parts/gears'
import { X } from '../../vr6/places'
import { driveAt, gearGap } from './pumpPlaces'

/** From a pump built upright around the shaft to its place */
const put = (g: BufferGeometry) => g.applyMatrix4(driveAt)
const teeth = 10
const cut = 1.8
const P = { top: -222, low: -246, teeth: 12, module: 2.5 }
export const pumpTeeth = P.teeth
export const pumpLegs: Point[] = [[195, 63], [130, 63]]

/** Shaft in the block that carries both chain wheels in front, and the gear for the oil pump behind */
export const intermediateShaft = () => drill(combine([rod('x', 14, 158, 201.4, 0.8, 1, 56), rod('x', 14, 219, 229.9, 0.5, 1, 56), rod('x', 6, 200, 220, 0, 1, 40), rod('x', 9, 229, X.cams + 3.8, 0.5, 1, 48)]), rod('x', 4.05, 214, 300, 0, 1, 28))
/** Two gears with slanted teeth stand at right angles to each other. Drawn with straight teeth and a small gap. */
export const shaftGear = () => gear(teeth, cut, 203.5, 218, [circleLoop(0, 0, 6.02, 40)])
export const pumpDriveShaft = () => combine([rod('y', 6, P.low + 1, 22, 0.8, 1, 36), gear(teeth, cut, -8, 8, [circleLoop(0, 0, 6.02, 36)]).applyMatrix4(new Matrix4().makeRotationZ(Math.PI / 2)), tube('y', 6.02, 9.5, -11.5, -8.05, 0.4, 1, 36)])
/** Plug over the drive, with its seal */
export const driveCover = () => put(combine([revolve([[0, 24.5], [10.9, 24.5], [10.9, 36], [10, 37], [0, 37]], 'y', { segments: 48, finish: 0.4 }), extrude([{ outer: circleLoop(0, 0, 7, 6), holes: [] }], 'y', 36.9, 42, { chamferEnd: 1, finish: 1 })]))
export const driveSolids = () => [put(rod('y', 15.5, -16, 34, 0.6, (_, n) => (n.y > 0.8 ? 1 : 0), 48))]
export const driveTools = () => [put(rod('y', 11, -12.1, 60, 0, 1, 64)), put(rod('y', 6.6, -400, -11, 0, 1, 32))]

// ------------------------------------------------------------ pump with two gears, in the sump
const plan = [-60, 60, -40, 70] as const
const joints: Point[] = [[-16, -13], [16, -13], [-16, 44], [16, 44]]
const body = blend(6, circle(0, 0, 20), circle(0, gearGap, 20), ...joints.map((p) => circle(...p, 6.5)))
/** Direction of the plan: u is x along the crank, v is z */
const legs = (at: Point) => moved(rod('y', 8.4, -92, -36.07, 1, (_, n) => (Math.abs(n.y) > 0.8 ? 1 : 0), 40), at[0], 0, at[1])
export const pumpBody = () => drill(weld([
  put(extrude(trace(body, plan), 'y', P.low - 6, P.top, { chamferStart: 1, finish: (_, n) => (n.y > 0.8 ? 1 : 0) })), ...pumpLegs.map(legs),
  extrude(trace(blend(6, box(122, 203, 55, 71, 7), box(190, 214, -34, 66, 7)), [100, 240, -100, 100]), 'y', -94, -82, { chamferStart: 1, chamferEnd: 1 }),
]), put(rod('y', 17.55, P.low, P.top + 30, 0, 1, 64)), put(moved(rod('y', 17.55, P.low, P.top + 30, 0, 1, 64), 0, 0, gearGap)), put(rod('y', 6.04, P.low - 20, P.top, 0, 1, 32)), put(moved(rod('y', 6.04, P.low - 4, P.top, 0, 1, 32), 0, 0, gearGap)),
...pumpLegs.map(([x, z]) => moved(revolve([[0, -220], [6.9, -220], [6.9, -80], [4.3, -80], [4.3, 5], [0, 5]], 'y', { segments: 28, finish: 1 }), x, 0, z)), ...joints.map(([x, z]) => put(moved(rod('y', 2.55, P.top - 16, P.top + 5, 0, 1, 20), x, 0, z))),
put(moved(rod('x', 6, -60, -11, 0, 1, 28), 0, (P.low + P.top) / 2, gearGap / 2)), put(moved(rod('x', 5, 11, 60, 0, 1, 28), 0, (P.low + P.top) / 2, gearGap / 2)))
/** Lid over the gears, towards the crankshaft */
export const pumpLid = () => put(drill(extrude(withHoles(trace(body, plan), joints.map((p) => circleLoop(...p, 2.8, 20))), 'y', P.top + 0.05, P.top + 6, { chamferEnd: 0.8, finish: 1 }), rod('y', 6.04, P.top - 5, P.top + 20, 0, 1, 32), moved(rod('y', 6.04, P.top - 5, P.top + 3, 0, 1, 32), 0, 0, gearGap)))
export const lidScrews = () => set(joints.map(([x, z]) => put(moved(bolt({ thread: 5, length: 18, head: 7.4, headHeight: 4, flange: 10 }).applyMatrix4(new Matrix4().makeRotationX(Math.PI)), x, P.top + 6.05, z))))
const wheel = () => gear(P.teeth, P.module, P.low + 0.06, P.top - 0.06, [circleLoop(0, 0, 6.03, 32)], 0.07).applyMatrix4(new Matrix4().makeRotationZ(Math.PI / 2))
/** Both gears around their own upright axes */
export const pumpGearOne = () => wheel()
export const pumpGearTwo = () => combine([wheel(), rod('y', 5.98, P.low - 3.5, P.top + 2.5, 0.4, 1, 32)])
export const pumpScrews = () => set(pumpLegs.map(([x, z]) => moved(bolt({ thread: 8, length: 70, head: 9, headHeight: 7, flange: 13 }), x, -80.05, z)))
/** Suction pipe with its sieve, down to the deep part of the sump */
export const pickupAt: Spot = [140, -166, -40]
const mouth = (() => {
  const e = new Matrix4().multiplyMatrices(driveAt, new Matrix4().makeTranslation(-22, (P.low + P.top) / 2, gearGap / 2)).elements
  return [e[12]!, e[13]!, e[14]!] as Spot
})()
export const suction: Spot[] = [[mouth[0], mouth[1], mouth[2]], [mouth[0] - 10, mouth[1] - 1, mouth[2]], [mouth[0] - 26, mouth[1] - 18, mouth[2] + 4], [150, -138, -42], [pickupAt[0], pickupAt[1] - 1, pickupAt[2]]]
export const pickup = () => combine([
  pipe(suction, 8, 6.2, 24), revolve([[5, 0], [8, 0], [22, -6], [22, -10], [20.6, -10], [20.6, -6.8], [5, -1.4]], 'y', { segments: 48 }).translate(...pickupAt),
  extrude(withHoles([{ outer: circleLoop(0, 0, 20.5, 48), holes: [] }], Array.from({ length: 12 }, (_, i) => circleLoop(13 * Math.sin(i * 0.5236), 13 * Math.cos(i * 0.5236), 2.4, 12))), 'y', -9.8, -8.6, { finish: 1 }).translate(...pickupAt),
])
export { drive, shaftAt } from './pumpPlaces'
