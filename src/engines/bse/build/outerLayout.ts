import { Vector3 } from 'three'
import type { Spot } from '../../../core/geometry/pipe'
import { coolantPump as C, hand, joint, layout as L, plugAxis, top, valveX } from './layout'
import { onPlug } from './routes'

/**
 * Places around the engine that the builders, the moving model and the flows share.
 */
const P = joint.intake
/** x of the four intake runners and the four exhaust runners */
export const intakeX = L.cylinders.map((c) => valveX(c, top.intake))
export const exhaustX = L.cylinders.map((c) => valveX(c, top.exhaust))

// ------------------------------------------------------------ intake
/** Joint between the lower and the upper part of the intake manifold. */
export const intakeJoint = { y: 302, z: 128 }
/** How much the ducts of the lower part rise towards the joint */
export const slope = (intakeJoint.y - P.y) / (intakeJoint.z - P.z)
/** Collecting room in the middle of the upper part. The long runners go around it. */
export const plenum = { y: 284, z: 194, r: 27, from: -136, to: 148 }
const N = plenum
const turn = 46
/** Long way: from the joint over the collecting room, around it and into it from below. */
export const longRunner = (x: number): Spot[] => {
  const around = (degrees: number, r: number): Spot => [x, N.y + r * Math.cos((degrees * Math.PI) / 180), N.z + r * Math.sin((degrees * Math.PI) / 180)]
  return [
    [x, intakeJoint.y + 1, intakeJoint.z + 2], [x, intakeJoint.y + 8, intakeJoint.z + 15],
    ...[-27, 5, 40, 75, 110, 145, 180].map((a) => around(a, turn)), around(212, 42), around(240, 33), around(268, 22),
  ]
}
/** Direction from the collecting room to the short way into the runner, as an angle from straight up. */
const shortAngle = (-27 * Math.PI) / 180
export const shortWay = (x: number): [Spot, Spot] => {
  const at = (r: number): Spot => [x, N.y + r * Math.cos(shortAngle), N.z + r * Math.sin(shortAngle)]
  return [at(14), at(turn)]
}
/** Shaft of the change-over flaps in the short ways. */
export const flapShaft = { angle: shortAngle, y: N.y + 29.5 * Math.cos(shortAngle), z: N.z + 29.5 * Math.sin(shortAngle), from: -150, to: 138 }
export const throttle = { from: N.to + 0.05, x: 176, to: 200, r: 24 }
export const intakeHose: Spot[] = [[193, N.y, N.z], [203, N.y, N.z], [213, N.y, N.z], [222, N.y + 1, N.z], [236, N.y + 8, N.z], [254, N.y + 34, N.z - 6], [258, N.y + 68, N.z - 24], [258, N.y + 96, N.z - 52]]

/** Injector: its tip in the top of the runner, and the direction outwards. */
export const injectorAxis = { from: new Vector3(0, 289, 87), direction: new Vector3(0, 0.9, 0.4359) }
export const railDistance = 88
export const railAt = { y: injectorAxis.from.y + injectorAxis.direction.y * railDistance, z: injectorAxis.from.z + injectorAxis.direction.z * railDistance }
/** Ends of the fuel rail along the crank. */
export const railEnds = { from: -140, to: 132 }
/** Middle of the fuel hose at the flywheel end of the rail. */
export const fuelFeed: Spot[] = [[railEnds.to + 2, railAt.y, railAt.z], [145, railAt.y, railAt.z], [153, railAt.y, railAt.z], [161, railAt.y + 0.5, railAt.z - 0.5], [179, railAt.y + 6, railAt.z - 8], [196, railAt.y + 14, railAt.z - 34], [204, railAt.y + 18, railAt.z - 60]]

// ------------------------------------------------------------ exhaust
const E = joint.exhaust
export const collector = { x: 20, y: 165, z: -170 }
export const exhaustRunner = (x: number, i: number): Spot[] => {
  const k = collector
  const near = E.z
  const a = [[-15, 15], [-15, -15], [15, -15], [15, 15]][i]!
  return [
    [x, E.y, near - 3], [x, E.y, near - 10], [x, E.y - 1, near - 24], [x + (k.x - x) * 0.22, E.y - 8, near - 46 + a[1]! * 0.3],
    [x + (k.x - x) * 0.7, E.y - 30, k.z + 12 + a[1]! * 0.8], [k.x + a[0]!, k.y + 30, k.z + a[1]!], [k.x + a[0]! * 0.9, k.y + 4, k.z + a[1]! * 0.9],
  ]
}
/** Pipe that spreads the secondary air over the four runners. */
export const airGallery = { y: E.y + 42, z: E.z - 28, from: -162, to: 166 }
export const airDrop = (x: number): [Spot, Spot] => [[x, airGallery.y, airGallery.z], [x, E.y + 6, airGallery.z]]
export const catalyst = { top: collector.y - 0.05, core: [34, 112] as const }
export const probeG39: [Spot, Spot] = [[collector.x + 30, 128, collector.z + 6], [collector.x + 62, 142, collector.z + 12]]
const low = catalyst.core[0]
export const frontPipe: Spot[] = [[collector.x, low - 24, collector.z], [collector.x, low - 42, collector.z], [collector.x, low - 66, collector.z - 14], [collector.x, low - 78, collector.z - 46], [collector.x, low - 80, collector.z - 84]]
export const probeG130: [Spot, Spot] = [[collector.x, low - 66, collector.z - 32], [collector.x + 30, low - 32, collector.z - 50]]

// ------------------------------------------------------------ secondary air
export const airPump = { from: 74, to: 146, y: 166, z: 166, r: 28 }
/** Valve that lets the air into the gallery. */
export const combiValve = { x: 188, y: airGallery.y, z: airGallery.z }
export const airHose: Spot[] = [[146, 176, 170], [154, 176, 170], [162, 176, 170], [170, 177.5, 169], [183, 196, 160], [193, 232, 128], [212, 292, 92], [226, 330, 54], [230, 340, 0], [226, 342, -52], [214, 348, -86], [197, 347, -107], [188, 336, -114], [188, 326, -114], [188, 315, -114]]

// ------------------------------------------------------------ coolant
/** Duct of the connection at the flywheel end, from the head to the end of the steel pipe. */
export const outletDuct: Spot[] = [[190, 246, 0], [203, 246, 0], [212, 246, 10], [213, 246, 28], [213, 246, 50]]
export const spigots = {
  radiator: [[210, 250, 4], [236, 274, 22]] as [Spot, Spot],
  heater: [[207, 248, -4], [224, 262, -38]] as [Spot, Spot],
  oilCooler: [[212, 240, 22], [223, 216.9, 35.2]] as [Spot, Spot],
}
export const senderG62: [Spot, Spot] = [[207, 250, -2], [205, 290, -8]]
/** Steel pipe along the front of the block. Both ends are sealed with O-rings. */
export const steelPipe: Spot[] = [[C.to - 15, 148, 94], [-60, 148, 94], [30, 150, 94], [80, 168, 94], [130, 198, 93], [172, 226, 92], [198, 240, 92], [210.5, 245.6, 83], [213, 246, 71], [213, 246, 56], [213, 246, 40]]
export const thermostat = { x: C.thermostatX, y: C.y, face: C.thermostatFace, seat: C.thermostatFace - 7 }
/** Pipe of the thermostat cover, from the radiator. */
export const radiatorReturn: [Spot, Spot] = [[thermostat.x, thermostat.y, thermostat.face + 18], [thermostat.x + 46, thermostat.y - 6, thermostat.face + 42]]

// ------------------------------------------------------------ oil filter
export const filter = { x: 60, z: 148, bracket: 58, cooler: 29, end: -52, r: 38 }
export const oilIn: Spot[] = [[46, 74, 100], [46, 74, 116], [44, 69, 124], [43, 54, 126]]
export const oilOut: Spot[] = [[60, 50, 148], [60, 70, 147], [66, 76, 134], [74, 74, 116], [74, 74, 100]]
/** Coolant hoses of the oil cooler: from the connection at the head, and back to the steel pipe. */
export const coolerStubs = {
  feed: [[96, 44, 150], [113, 44, 150]] as [Spot, Spot],
  back: [[24, 44, 150], [7, 44, 150]] as [Spot, Spot],
  pipe: [[18, 150, 94], [18, 140.55, 117.1]] as [Spot, Spot],
}
export const coolerHoses: { path: Spot[]; r: number }[] = [
  { path: [[220.5, 222.15, 32.2], [222.5, 217.95, 34.6], [225, 212.7, 37.6], [227.5, 207.45, 40.6], [231, 202, 49], [230, 205, 78], [210, 203, 106], [178, 184, 120], [148, 142, 122], [140, 92, 132], [137, 56, 146], [127, 44.6, 150], [119, 44, 150], [112, 44, 150], [105, 44, 150]], r: 7.1 },
  { path: [[15, 44, 150], [8, 44, 150], [1, 44, 150], [-7, 44.6, 150], [-16, 56, 149], [-13, 96, 144], [5, 122, 141], [17, 134, 132], [18, 137.4, 124.8], [18, 140.1, 118.2], [18, 142.8, 111.6]], r: 7.1 },
]

// ------------------------------------------------------------ ignition
/** Ignition transformer N152 on the front of the block: towers A to D for cylinders 1 to 4. */
export const coil = { x: 15, y: 186, back: 84, front: 120 }
export const tower = (cylinder: number): Spot => [coil.x - 27 + (cylinder - 1) * 18, coil.y + 6, coil.front]
/** Distance from the tip of a plug to the end of its connector. */
export const connectorEnd = 104
export const plugLead = (cylinder: number): Spot[] => {
  const x = L.cylinderX(cylinder)
  const end = onPlug(cylinder, x, connectorEnd - 10)
  const t = tower(cylinder)
  const px = x + hand(cylinder) * plugAxis.x
  const mid = (t[0] + px) / 2
  return [[px, end[1] - 14, end[2] + 8], [px, end[1] - 30, end[2] + 13], [px + (t[0] - px) * 0.14, 236, 117], [mid, 222, 118], [t[0] + (px - t[0]) * 0.14, 212, 136], [t[0], t[1] + 8, t[2] + 32], [t[0], t[1], t[2] + 24], [t[0], t[1], t[2] + 17]]
}
/** Where the breather hose meets the intake hose: a point on its middle line, and the direction outwards. */
const breatherPort = (d: number): Spot => [258 - 0.98 * d, 355 + 0.199 * d, 167]
export const breatherSpout: [Spot, Spot] = [breatherPort(20), breatherPort(52)]
/** Centre line of the breather hose from the cover to the intake hose. */
export const breatherHose: Spot[] = [
  [174, 427.9, -15], [182, 427.9, -15], [191, 427.9, -15], [199, 427.9, -15], [211, 425, -5], [219, 418, 20], [220, 412, 62], [214, 397, 112], [200, 380, 150],
  breatherPort(64), breatherPort(54), breatherPort(44), breatherPort(35),
]
