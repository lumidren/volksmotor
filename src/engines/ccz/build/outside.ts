import { BufferGeometry, Matrix4 } from 'three'
import { beltPath } from '../../../core/belt'
import { bolt } from '../../../core/geometry/bolt'
import { bar, blend, box, circle, circleLoop, overlap, trace, withHoles, type Point } from '../../../core/geometry/outline'
import { aim, bore, pipe, plug, solidPipe, type Spot } from '../../../core/geometry/pipe'
import { combine, drill, extrude, moved, revolve, rod, set, spring, tube, weld } from '../../../core/geometry/solid'
import { alternator } from '../../../core/parts/alternator'
import { ribbedBelt, roller, toothedBeltPiece, toothedPulley } from '../../../core/parts/belts'
import { coolantBelt as W, shafts } from './drives'
import { cooler, filter, heater, module as M, moduleWays, ribbed, subframeScrews, subframeZ, X } from './places'
import { pulleyRadius } from './timing'

const toPulley = new Matrix4().makeRotationZ(-Math.PI / 2)
const toGearbox = new Matrix4().makeRotationZ(Math.PI / 2)
const toFront = new Matrix4().makeRotationX(-Math.PI / 2)
const face = [-60, 270, -50, 260] as const

// ------------------------------------------------------------ ribbed belt, alternator and the subframe that carries them
export const ribbedRun = beltPath([{ centre: [0, 0], radius: pulleyRadius }, { centre: ribbed.roller, radius: 31.5, back: true }, { centre: ribbed.alternator, radius: 27 }])
export const ribBelt = () => ribbedBelt(ribbedRun, X.pulley, 6)
const lugs: Point[] = [[-54, 48], [-58, -44]]
const made = alternator({ from: -250, to: -138, r: 60, lugs, lugX: [-196, -172], pulley: { radius: 27, x: X.pulley, half: X.pulleyHalf } })
export const alternatorHousing = made.housing
export const alternatorRotor = made.rotor
const F = filter
const ears: Point[] = lugs.map(([z, y]) => [ribbed.alternator[0] + z, ribbed.alternator[1] + y])
/** One casting on the intake side. It carries the alternator, the belt tensioner, the oil filter and the oil cooler. */
export function subframe(): BufferGeometry {
  const s = subframeScrews
  const z = subframeZ
  const plan = [-260, -40, -40, 170] as const
  const plate = blend(9, ...s.map(([x, y]) => circle(x, y, 12)), bar(s[0]!, s[1]!, 8), bar(s[2]!, s[3]!, 7), bar(s[0]!, s[3]!, 6), bar(s[1]!, s[2]!, 6), bar(s[0]!, s[2]!, 8), box(-158, -92, 64, 126, 8))
  const ear = overlap(blend(8, ...ears.map(([a, b]) => circle(a, b, 11)), bar([116, 18], [116, 110], 5), ...ears.map(([a, b]) => bar([116, b], [a, b], 8))), (a) => subframeZ - a)
  const [pz, py] = ribbed.pivot
  const C = cooler
  return drill(weld([
    extrude(trace(plate, plan), 'z', z, z + 10, { chamferEnd: 1, finish: (p, n) => (n.z < -0.8 && p.z < z + 1 ? 1 : 0) }),
    extrude(trace(ear, face), 'x', -171.9, -160, { chamferStart: 0.8, chamferEnd: 0.8, finish: (_, n) => (Math.abs(n.x) > 0.8 ? 1 : 0) }),
    // Foot of the filter, which stands upright
    moved(rod('y', F.r, F.low - 18, F.low - 0.05, 2, (p, n) => (n.y > 0.8 && p.y > F.low - 1 ? 1 : 0), 64), F.x, 0, F.z),
    extrude(trace(box(-158, -104, z, F.z, 6), [-170, -90, z - 10, F.z + 10]), 'y', F.low - 20, F.low - 3, { chamferStart: 2 }),
    // Arm for the tensioner of the belt
    moved(rod('x', 11, X.caseFront - 6, -160, 1, 0.4, 40), 0, py, pz), extrude(trace(box(-182, -138, pz - 9, pz + 16, 5), [-190, -120, 100, 180]), 'y', py - 9, F.low - 4, { chamferStart: 1, chamferEnd: 1 }),
    // Seat of the cooler
    extrude(trace(box(C.z - 26, C.z + 20, C.y - 24, C.y + 24, 7), [90, 190, 60, 140]), 'x', -106, C.x - 0.05, { chamferEnd: 0.6, finish: (_, n) => (n.x > 0.8 ? 1 : 0) }),
    extrude(trace(box(-106, -84, z + 4, C.z + 10, 5), [-120, -70, 100, 180]), 'y', C.y - 22, C.y + 22),
  ]), ...s.map(([x, y]) => moved(revolve([[0, 90], [4.4, 90], [4.4, z + 10], [9, z + 10], [9, z + 90], [0, z + 90]], 'z', { segments: 28 }), x, y, 0)), ...ears.map(([a, b]) => moved(rod('x', 4.3, -200, -150, 0, 1, 28), 0, b, a)),
  moved(rod('x', 4.05, X.caseFront - 10, X.caseFront + 22, 0, 1, 28), 0, py, pz),
  // Room for the wall of the balance shaft
  moved(rod('x', 25.6, -240, 20, 0, 0, 64), 0, shafts.intake[1], shafts.intake[0]),
  // Oil comes up from the block, goes through the filter, then through the cooler
  moved(rod('z', 6.5, z - 3, F.z - 24, 0, 0, 28), -128, 118, 0), moved(rod('y', 6.5, 113, F.low + 2, 0, 0, 28), -128, 0, F.z - 27), moved(rod('y', 7, 114, F.low + 2, 0, 0, 28), F.x, 0, F.z),
  solidPipe([[F.x, 118, F.z], [-124, 116, F.z - 2], [-106, C.y + 12, C.z + 4], [C.x + 3, C.y + 12, C.z + 2]], 5.5, 24), solidPipe([[C.x + 3, C.y - 12, C.z - 6], [-98, C.y - 13, C.z - 8], [-106, 84, 128], [-106, 84, z - 3]], 5.5, 24))
}
export const subframeBolts = () => set(subframeScrews.map(([x, y]) => moved(bolt({ thread: 8, length: 27, head: 13, headHeight: 7, flange: 17 }).applyMatrix4(toFront), x, y, subframeZ + 10.05)))
export const alternatorBolts = () => set(ears.map(([z, y]) => bolt({ thread: 8, length: 35, head: 13, headHeight: 7, flange: 17 }).applyMatrix4(toPulley).translate(-196.05, y, z)))
/** Sprung arm with its roller */
export function ribTensioner(): BufferGeometry {
  const [z, y] = ribbed.roller
  const [a, b] = ribbed.pivot
  const x = X.pulley
  return combine([
    extrude(withHoles(trace(blend(8, circle(a, b, 15), bar(ribbed.pivot, ribbed.roller, 9), circle(z, y, 12)), [60, 180, 60, 170]), [circleLoop(a, b, 4.15, 32), circleLoop(z, y, 4.6, 28)]), 'x', x - 20, x - 13, { chamferStart: 1, chamferEnd: 1 }),
    moved(tube('x', 4.15, 14, x - 13.1, X.caseFront - 6.05, 0.5, 0, 48), 0, b, a), moved(tube('x', 4.6, 9, x - 13.1, x + 10, 0.5, 1, 32), 0, y, z),
  ])
}
export const ribRoller = () => roller(30, 9.1, X.pulley, 11)
export const ribTensionerBolt = () => bolt({ thread: 8, length: 62, head: 13, headHeight: 7, flange: 19 }).applyMatrix4(toPulley).translate(X.pulley - 20.05, ribbed.pivot[1], ribbed.pivot[0])

/** Oil filter: a can that is screwed on from above, with the pleated paper inside. */
export function oilFilter(): BufferGeometry {
  const [a, b] = [F.low, F.top]
  const pleats = 36
  const loop = Array.from({ length: pleats * 2 }, (_, i): Point => [(i % 2 ? 31 : 17) * Math.sin((i / (pleats * 2)) * 2 * Math.PI), (i % 2 ? 31 : 17) * Math.cos((i / (pleats * 2)) * 2 * Math.PI)])
  return moved(combine([
    revolve([[35.5, a], [F.r - 1, a], [F.r, a + 2], [F.r, b - 10], [F.r - 8, b], [0, b], [0, b - 1.5], [F.r - 8.6, b - 1.5], [F.r - 1.5, b - 10.4], [F.r - 1.5, a + 3], [35.5, a + 3]], 'y', { segments: 72, finish: 0.5 }),
    revolve([[10, a + 3.5], [34, a + 3.5], [34, a + 6], [10, a + 6]], 'y', { segments: 48, finish: 0.6 }),
    extrude([{ outer: loop, holes: [circleLoop(0, 0, 12, 40)] }], 'y', a + 8, b - 14),
    ...Array.from({ length: 10 }, (_, i) => moved(rod('y', 2, b - 26, b - 11, 0.6, 0, 12), (F.r - 0.4) * Math.sin(i * 0.6283), 0, (F.r - 0.4) * Math.cos(i * 0.6283))),
  ]), F.x, 0, F.z)
}
export function oilCooler(): BufferGeometry {
  const C = cooler
  const area = [90, 190, 60, 140] as const
  const plate = trace(box(C.z - 26, C.z + 20, C.y - 23, C.y + 23, 8), area)
  const from = C.x + 0.05
  return combine([
    ...Array.from({ length: C.plates }, (_, i) => extrude(plate, 'x', from + i * 4, from + i * 4 + 2.6, { chamferStart: 0.5, chamferEnd: 0.5, finish: 0.7 })),
    extrude(trace(box(C.z - 24, C.z + 18, C.y - 21, C.y + 21, 7), area), 'x', from + 1, from + C.plates * 4 - 2, { finish: 0.5 }),
    ...[-14, 14].map((d) => pipe([[from + C.plates * 4 - 2, C.y + d, C.z - 3], [from + C.plates * 4 + 8, C.y + d, C.z - 3], [from + C.plates * 4 + 12, C.y + d * 1.4, C.z + 6]], 7, 5.6, 24, 1)),
  ])
}
export const oilSwitch = () => aim(combine([
  extrude([{ outer: circleLoop(0, 0, 12, 6), holes: [] }], 'y', 0.05, 8, { chamferStart: 0.8, chamferEnd: 0.8, finish: 1 }), revolve([[0, 7.9], [9.5, 7.9], [9.5, 18], [8, 20], [0, 20]], 'y', { segments: 36 }), moved(plug(12, 9, 14), 0, 19.5, 0),
]), [-119, 56, subframeZ + 10], [-119, 56, subframeZ + 100])

// ------------------------------------------------------------ coolant pump with the thermostat, in one housing
const [az, ay] = W.pump
const plate = M.z
const area = [-50, 190, 20, 210] as const
const T = M.thermostat
/** Room of the pump wheel, and the way from it into the block */
const room = { from: 92, to: 117, r: 23.6 }
const feed: Spot[] = [[105, ay + 17, az + 6], [96, ay + 27, az], [76, 154, 124], [M.cold[0], M.cold[1], 107]]
const suck: Spot[] = [[room.from + 4, ay, az], [72, ay - 2, az + 6], [T.x + 6, ay - 5, T.z]]
export function coolantModule(): BufferGeometry {
  const flange = blend(7, circle(...M.hot, 15), circle(...M.cold, 18), ...M.screws.map(([x, y]) => circle(x, y, 8)), bar([0, 162], [88, 152], 9))
  return drill(weld([
    extrude(trace(flange, area), 'z', plate, plate + 9, { chamferEnd: 1, finish: (p, n) => (n.z < -0.8 && p.z < plate + 1 ? 1 : 0) }),
    solidPipe(moduleWays.hot, 13, 32), solidPipe(moduleWays.short, 10.5, 28), solidPipe(moduleWays.radiator, 17, 32), solidPipe(feed, 12, 28), solidPipe(suck, 14, 30),
    moved(rod('y', 19.5, T.low, T.top + 4, 2, 0, 56), T.x, 0, T.z),
    moved(rod('x', room.r + 3, room.from - 3, room.to + 3, 1, 0, 64), 0, ay, az), moved(rod('x', 13, room.to, 158, 1, 0, 48), 0, ay, az),
    // Struts to the screw beside the pump
    extrude(trace(bar([88, 172], [104, 150], 5), area), 'z', plate + 2, az), solidPipe(senderAt, 11, 28),
  ]), extrude(trace(box(-60, 190, 90, 210), area), 'z', 40, plate), bore(moduleWays.hot, 9.5, 5, 30), bore(moduleWays.short, 7, 3, 24), bore(moduleWays.radiator, 13.5, 5, 32), bore(feed, 8.5, 2, 26), bore(suck, 10.5, 0.5, 28),
  moved(rod('y', 16, T.low, T.top, 0, 0, 56), T.x, 0, T.z), moved(rod('x', room.r, room.from, room.to, 0, 0, 64), 0, ay, az), moved(rod('x', 6.04, room.to - 2, 170, 0, 1, 36), 0, ay, az), bore(senderAt, 7.05, 4, 28),
  ...M.screws.map(([x, y]) => moved(revolve([[0, 80], [3.3, 80], [3.3, plate + 9], [7.3, plate + 9], [7.3, plate + 60], [0, plate + 60]], 'z', { segments: 28 }), x, y, 0)))
}
export const moduleScrews = () => set(M.screws.map(([x, y]) => moved(bolt({ thread: 6, length: 24, head: 8, headHeight: 5.5, flange: 12.5 }).applyMatrix4(toFront), x, y, plate + 9.05)))
/** Lid of the pump room: closes it behind the wheel, towards the belt */
export const wheel = () => combine([
  rod('x', 6, 96, X.coolantBelt + 9, 0.6, 1, 36), revolve([[0, 111], [21, 111], [21, 113], [8, 113.5], [6, 114.5], [0, 114.5]], 'x', { segments: 56 }),
  ...Array.from({ length: 7 }, (_, i) => extrude(trace(bar([0, 8], [6, 20], 1.2), [-6, 14, 2, 26], 0.6), 'x', 99, 111.2, { chamferStart: 0.5 }).applyMatrix4(new Matrix4().makeRotationX((i * 2 * Math.PI) / 7))),
])
/** Belt wheel of the pump with the fan blades that cool the belt */
export const pumpPulley = () => combine([
  extrude([{ outer: toothedPulley(W.teeth.pump, W.pitch), holes: [circleLoop(0, 0, 6.02, 40)] }], 'x', X.coolantBelt - 7.6, X.coolantBelt + 4, { finish: 0.6 }), tube('x', 6.02, 11, 158.5, X.coolantBelt - 7.5, 0.4, 1, 36),
  ...Array.from({ length: 9 }, (_, i) => extrude(trace(bar([0, 12], [4, 19], 0.9), [-5, 9, 8, 24], 0.5), 'x', X.coolantBelt + 3.9, X.coolantBelt + 7.6).applyMatrix4(new Matrix4().makeRotationX((i * 2 * Math.PI) / 9))),
])
export const beltPiece = () => toothedBeltPiece(W.pitch, 6.4)
/** Thermostat, drawn closed. Its plate closes the way from the radiator and moves up when it opens. */
export const thermostatValve = () => moved(revolve([[0, T.low + 6], [3, T.low + 6], [4, T.low + 8], [15.4, T.low + 8], [15.4, T.low + 10.4], [6.5, T.low + 10.4], [6.5, T.low + 24], [4, T.low + 27], [4, T.low + 31], [11, T.low + 31], [11, T.low + 33], [0, T.low + 33]], 'y', { segments: 48, finish: 0.6 }), T.x, 0, T.z)
export const thermostatSpring = () => moved(spring(11, 1.5, 4, 19.5), T.x, T.low + 10.6, T.z)
/** Temperature sender G62 in the hot pipe of the module */
export const senderAt: [Spot, Spot] = [[5, 156, 130], [5, 186, 137]]
export const g62 = () => aim(combine([
  revolve([[0, -24], [4, -24], [5, -23], [5, -8], [6.9, -7.5], [6.9, 0.05], [11, 0.05], [11, 3], [9, 5], [9, 11], [0, 11]], 'y', { segments: 36, finish: 0.4 }), moved(plug(13, 10, 15), 0, 10.5, 0),
]), senderAt[1], [2 * senderAt[1][0] - senderAt[0][0], 2 * senderAt[1][1] - senderAt[0][1], 2 * senderAt[1][2] - senderAt[0][2]])

// ------------------------------------------------------------ outlet for the heater at the gearbox end of the head
export const heaterWay: Spot[] = [[X.headRear + 2, heater.y, 0], [X.headRear + 16, heater.y, 0], [X.headRear + 28, heater.y + 4, 10], [X.headRear + 32, heater.y + 10, 34]]
export function heaterOutlet(): BufferGeometry {
  const x = X.headRear + 0.05
  const plan = [-60, 60, heater.y - 50, heater.y + 40] as const
  return drill(weld([extrude(trace(blend(6, circle(0, heater.y, 19), ...heater.screws.map((p) => circle(...p, 8))), plan), 'x', x, x + 8, { chamferEnd: 0.8, finish: (p, n) => (n.x < -0.8 && p.x < x + 1 ? 1 : 0) }), solidPipe(heaterWay, 12, 30)]),
    bore(heaterWay, 9, 6, 28), ...heater.screws.map(([a, b]) => moved(rod('x', 3.3, x - 4, x + 50, 0, 1, 24), 0, b, a)))
}
export const heaterScrews = () => set(heater.screws.map(([a, b]) => bolt({ thread: 6, length: 18, head: 8, headHeight: 5.5, flange: 13 }).applyMatrix4(toGearbox).translate(X.headRear + 8.1, b, a)))
