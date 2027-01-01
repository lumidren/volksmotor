import { CatmullRomCurve3, Matrix4, Vector3 } from 'three'
import type { Spot } from '../../../core/geometry/pipe'
import { pumpCam, top, type ValveSide } from './layout'
import { intakeJoint as J, plenum as N, railDistance, throttle as T } from './outerLayout'

/**
 * Middle lines of every duct and pipe. The builders cut the passages along them
 * and the flows run along them, so a flow cannot leave its passage.
 */

// ------------------------------------------------------------ ports in the head
export const ports = {
  intake: { y: 276, z: -104, half: 12, r: 11.2 },
  exhaust: { y: 252, z: 84, half: 9, r: 11 },
}
/** A point on a valve's own axis: 0 is the valve face, up is towards the stem. */
const onValve = (v: ValveSide, x: number, up: number) =>
  new Vector3(0, up, 0).applyMatrix4(new Matrix4().makeTranslation(x, v.faceY, v.faceZ).multiply(new Matrix4().makeRotationX(v.s * top.tilt)))
export function portPath(v: ValveSide, bore: number, k: number, beyond: number): Vector3[] {
  const p = ports[v.name]
  const x = bore + k * v.x
  const to = new Vector3(bore + k * p.half, p.y, p.z)
  const from = onValve(v, x, 4)
  const bend = onValve(v, x, 17)
  const before = to.clone().add(new Vector3(0, v.name === 'intake' ? -9 : -1, -v.s * 26))
  const curve = new CatmullRomCurve3([from, bend, before, to], false, 'centripetal').getSpacedPoints(18)
  return [...curve, to.clone().add(new Vector3(0, 0, v.s * beyond))]
}

/** Middle line of the injector: down and inwards, below the intake port. */
export const injectorAxis = { from: new Vector3(0, 217.4, -34.5), direction: new Vector3(0, 0.407, -0.9135) }

// ------------------------------------------------------------ intake
export const intakeRunner = (b: number): Spot[] => [[b, J.y, J.z - 3], [b, J.y, J.z - 10], [b, J.y + 9, J.z - 25], [b, J.y + 14, J.z - 52], [b, J.y - 2, J.z - 82], [b, J.y - 36, J.z - 92], [b, N.y - 2, J.z - 76], [b, N.y - 4, N.z - 8]]
export const elbow: Spot[] = [[146, N.y, N.z], [170, N.y + 1, N.z], [190, N.y + 12, N.z], [T.x, N.y + 34, N.z], [T.x, T.y - 1, T.z]]
/** Spigot where recirculated exhaust gas enters. */
export const egrInlet: [Spot, Spot] = [[T.x, 268, -182], [T.x, 268, -157]]

// ------------------------------------------------------------ exhaust
export const collector = { x: 118, y: 178, z: 183 }
const E = ports.exhaust
const near = E.z + 0.05
export const exhaustRunner = (b: number, i: number): Spot[] => {
  const k = collector
  const a = [[-15, -15], [-15, 15], [15, -15], [15, 15]][[0, 1, 3, 2][i]!]!
  return [[b, E.y, near + 3], [b, E.y, near + 10], [b, E.y + 1, near + 26], [b + (k.x - b) * 0.25, E.y - 4, near + 52], [b + (k.x - b) * 0.72, E.y - 22, k.z - 18 + a[1]! * 0.7], [k.x + a[0]!, k.y + 26, k.z + a[1]!], [k.x + a[0]! * 0.9, k.y + 4, k.z + a[1]! * 0.9]]
}
export const catalyst = { top: collector.y - 0.05, core: [44, 128] as const }
const low = catalyst.core[0]
export const exhaustEnd: Spot[] = [[collector.x, low - 24, collector.z], [collector.x, low - 40, collector.z], [collector.x + 16, low - 58, collector.z - 2], [collector.x + 50, low - 64, collector.z - 4]]

/** Recirculation valve */
export const ex = 226
export const ez = -36
export const egrCoolantIn: Spot = [ex - 2, 298, ez + 2]
export const egrIn: Spot[] = [[top.rear + 1, 251, 62], [190, 251, 62], [197, 251, 62], [216, 258, 58], [227, 276, 44], [230, 312, 20], [ex + 4, 332, ez + 44], [ex + 4, 334, ez + 36], [ex + 4, 334, ez + 29.9]]
export const egrOut: Spot[] = [[ex - 2, 346, ez - 29.9], [ex - 2, 346, ez - 36], [ex - 2, 345, ez - 46], [ex - 6, 336, -106], [214, 308, -128], [204, 274, -134], [egrInlet[1][0], egrInlet[1][1], -144], [egrInlet[1][0], egrInlet[1][1], -150], [egrInlet[1][0], egrInlet[1][1], egrInlet[1][2] + 0.3]]

// ------------------------------------------------------------ fuel
const px = pumpCam.x
const pz = -top.camZ
/** Foot of the high-pressure pump, on the camshaft housing */
export const pumpBase = top.camY + 38.05
const base = pumpBase
export const pumpOut: [Spot, Spot] = [[px + 20, base + 23.5, pz], [px + 40, base + 23.5, pz]]
export const feed: [Spot, Spot] = [[px, base + 36, pz - 20], [px, base + 36, pz - 42]]
export const railAt = {
  y: injectorAxis.from.y + injectorAxis.direction.y * railDistance,
  z: injectorAxis.from.z + injectorAxis.direction.z * railDistance,
}
export const fuelLine: Spot[] = [pumpOut[1], [px + 54, base + 23.5, pz - 2], [146, base + 14, -74], [158, base - 20, -112], [175, 318, -139], [177, 284, railAt.z], [183, railAt.y + 8, railAt.z], [180, railAt.y, railAt.z], [175, railAt.y, railAt.z], [170.2, railAt.y, railAt.z]]

// ------------------------------------------------------------ coolant
export const thermostats = { one: { from: 196, to: 234, y: 205, z: -112, r: 21 }, two: { from: 194, to: 222, y: 229, z: -6, r: 15.5 } }
export const pumpPipe: Spot[] = [[184, 205, -112], [110, 205, -113], [40, 196, -113], [-20, 172, -113], [-88, 138, -107], [-126, 122, -99], [-140, 120, -98], [-148, 120, -98], [-155.6, 120, -98]]
export const duct: Spot[] = [[193, 250, -26], [202, 250, -31], [212, 245, -58], [213, 230, -86], [211, 211, -110]]
export const spigots = {
  heaterFeed: [[211, 246, -60], [222, 268, -64]] as [Spot, Spot],
  egrFeed: [[212, 250, -52], [212, 276, -48]] as [Spot, Spot],
  oilFeed: [[206, 226, 6], [206, 224, 32]] as [Spot, Spot],
  oilReturn: [[207, 249.5, -35], [238, 253.5, -43]] as [Spot, Spot],
}
export const coolerPipes: Spot[][] = [
  [[52, 66, 123], [64, 69, 131], [100, 92, 121], [148, 130, 112], [163, 176, 106], [174, 216, 107], [200, 226, 92]],
  [[38, 48, 123], [56, 50, 133], [104, 72, 123], [154, 112, 113], [172, 168, 113], [180, 218, 124], [204, 240, 104]],
]
export const mid = ([a, b]: [Spot, Spot], t: number): Spot => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
const ends = coolerPipes.map((p) => [p[p.length - 2]!, p[p.length - 1]!] as [Spot, Spot])
/** Hoses at the flywheel end: to the oil cooler, back from it, and to the recirculation valve. */
export const hoseRuns: { path: Spot[]; r: number }[] = [
  { path: [mid(ends[0]!, 0.6), ends[0]![1], [209, 225, 66], [206, 224, 40], mid(spigots.oilFeed, 0.5)], r: 7.1 },
  { path: [mid(ends[1]!, 0.6), ends[1]![1], [236, 250, 74], [256, 258, 36], [264, 264, -8], [256, 258, -38], mid(spigots.oilReturn, 0.6)], r: 7.1 },
  { path: [mid(spigots.egrFeed, 0.55), [212, 276, -48], [219, 284, -41], [224, 290, -35], egrCoolantIn], r: 7.1 },
]
/** Pipes of the two thermostat covers, towards the radiator. */
export const coverPipes: [Spot, Spot][] = [
  [[thermostats.one.to + 12.05, thermostats.one.y, thermostats.one.z], [thermostats.one.to + 34.05, thermostats.one.y - 34, thermostats.one.z - 20]],
  [[thermostats.two.to + 12.05, thermostats.two.y, thermostats.two.z], [thermostats.two.to + 40.05, thermostats.two.y - 4, thermostats.two.z + 34]],
]
