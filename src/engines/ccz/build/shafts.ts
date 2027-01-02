import { BufferGeometry, Matrix4 } from 'three'
import { bolt } from '../../../core/geometry/bolt'
import { bar, blend, circle, circleLoop, cut, halfPlane, overlap, trace, withHoles, type Point } from '../../../core/geometry/outline'
import { combine, drill, extrude, moved, revolve, rod, set, spring, tube, weld } from '../../../core/geometry/solid'
import { toothedPulley } from '../../../core/parts/belts'
import { toothedDisc } from '../../../core/parts/chains'
import { gear } from '../../../core/parts/gears'
import { pipe, type Spot } from '../../../core/geometry/pipe'
import { balance as B, coolantBelt as W, pumpAt, pumpChain as P, shafts as S } from './drives'
import { holders, pumpLegs, X } from './places'

const toPulley = new Matrix4().makeRotationZ(-Math.PI / 2)
const toGearbox = new Matrix4().makeRotationZ(Math.PI / 2)
export const screw = (x: number, [z, y]: Point, thread: number, length: number, flange = thread * 2) =>
  bolt({ thread, length, head: thread * 1.4, headHeight: Math.min(thread * 0.8, 4), flange }).applyMatrix4(toPulley).translate(x, y, z)

// ------------------------------------------------------------ balance shafts in the block
/** Radius of the bearings, and where the shafts end at the gearbox */
export const size = { exhaust: { r: 17, rear: 148, room: 24 }, intake: { r: 15, rear: 160, room: 20.05 } }
const nose = X.balance - 5
/** One shaft around its own axis. The weight hangs down at crank angle 0. */
function shaft(r: number, parts: [number, number][], journals: [number, number][], ends: BufferGeometry[]): BufferGeometry {
  const weight = (from: number, to: number) => extrude(trace(blend(4, overlap(circle(0, 0, r - 1.2), halfPlane(0, 1, -2)), circle(0, 0, 8.5)), [-25, 25, -25, 25], 0.6), 'x', from, to, { chamferStart: 1, chamferEnd: 1, finish: 0.4 })
  return combine([...parts.map(([a, b]) => weight(a, b)), ...journals.map(([a, b]) => rod('x', r, a, b, 0.6, 1, 64)), ...ends])
}
const seat = (to: number) => revolve([[0, to], [6, to], [7, to + 1], [7, -199], [0, -199]], 'x', { segments: 40, finish: 1 })
export const exhaustShaft = () => shaft(size.exhaust.r, [[-172, -48], [-32, 110]], [[-199, -179], [-46, -34]], [seat(nose - 1), rod('x', 7, -200, 118, 0, 1, 40), rod('x', 12, 114, size.exhaust.rear, 0.8, 1, 48)])
/** This shaft is longer. At the gearbox end it drives the coolant pump. */
export const intakeShaft = () => shaft(size.intake.r, [[-172, 112]], [[-199, -179]], [
  drill(rod('x', 7, X.cams - 6.5, -199, 0.8, 1, 40), rod('x', 2.56, X.cams - 10, X.cams + 6, 0, 1, 20)), rod('x', 7, -200, 118, 0, 1, 40), rod('x', 12, 114, size.intake.rear, 0.8, 1, 48),
  drill(rod('x', 8, size.intake.rear - 1, X.coolantBelt + 8, 0.6, 1, 40), rod('x', 3.05, X.coolantBelt - 10, X.coolantBelt + 12, 0, 1, 24)),
])
/** Plastic tube around the exhaust-side shaft. It keeps the returning oil away from the turning weights. */
export const shaftTube = () => {
  const plain = tube('x', 18.3, 19.5, -177.9, 117.9, 0.3, 0, 56)
  return combine([plain, ...[[-177.9, -173], [113, 117.9]].map(([a, b]) => tube('x', 19.52, 23.9, a!, b!, 0.4, 0, 56)), tube('x', 19.52, 23.9, -46, -34, 0.4, 0, 56), tube('x', 17.04, 18.28, -46, -34, 0.2, 1, 56)]).translate(0, S.exhaust[1], S.exhaust[0])
}
/** Front bearing of a shaft with the ear that holds it. */
const holder = (at: Point, ear: Point, inner: number, outer: number) => {
  const shape = blend(7, circle(...at, outer + 4), circle(...ear, 8), bar(at, ear, 7))
  return combine([
    extrude(withHoles(trace(shape, [at[0] - 45, at[0] + 45, at[1] - 45, at[1] + 45]), [circleLoop(...at, inner, 64), circleLoop(...ear, 3.3, 24)]), 'x', -202.6, -200.05, { chamferStart: 0.6, finish: 0.5 }),
    tube('x', inner, outer, -200.06, -178.1, 0.5, 1, 64).translate(0, at[1], at[0]),
  ])
}
export const exhaustHolder = () => holder(S.exhaust, holders.exhaust, size.exhaust.r + 0.04, size.exhaust.room - 0.05)
export const intakeHolder = () => holder(S.intake, holders.intake, size.intake.r + 0.04, size.intake.room - 0.05)
export const holderScrews = () => set([holders.exhaust, holders.intake].map((at) => screw(-202.65, at, 6, 12)))

const pitch = B.pitch
const disc = (teeth: number, radius: number, x: number, half: number, hole: number, more: Point[][] = []) => toothedDisc(teeth, radius, x - half, x + half, [circleLoop(0, 0, hole, 48), ...more], pitch)
/** Sprocket on the exhaust-side shaft */
export const exhaustSprocket = () => combine([disc(B.teeth.exhaust, B.radius.exhaust, X.balance, 4, 7.02), tube('x', 7.02, 12, nose, X.balance + 5.2, 0.5, 1, 40)])
/** Idler: a sprocket and a gear in one piece. The gear turns the intake-side shaft the other way round. */
export const idler = () => combine([
  disc(B.teeth.idler, B.radius.idler, X.balance, 4, 9.05), gear(S.gear.teeth, S.gear.module, X.cams - 5, X.cams + 5, [circleLoop(0, 0, 9.05, 48)], 0.07), tube('x', 9.05, 14, X.cams + 4.9, X.balance - 3.9, 0, 1, 48), tube('x', 9.05, 13, X.balance + 3.9, -201.2, 0.4, 1, 48),
])
export const idlerPin = () => combine([screw(X.cams - 6.05, S.idler, 10, 36, 24), tube('x', 5.05, 9, X.cams - 6, -200.05, 0.5, 1, 48).translate(0, S.idler[1], S.idler[0])])
export const intakeGear = () => combine([gear(S.gear.teeth, S.gear.module, X.cams - 5, X.cams + 5, [circleLoop(0, 0, 7.02, 48)], 0.07), tube('x', 7.02, 12, X.cams + 4.9, -203.5, 0.5, 1, 40)])
export const intakeGearScrew = () => screw(X.cams - 6.55, [0, 0], 5, 11, 17)

// ------------------------------------------------------------ belt wheel of the coolant pump
export const coolantDrive = () => combine([
  extrude([{ outer: toothedPulley(W.teeth.drive, W.pitch), holes: [circleLoop(0, 0, 8.02, 48)] }], 'x', X.coolantBelt - 7.6, X.coolantBelt + 7.6, { finish: 0.6 }),
])
/** Its screw has a left-hand thread, because of the direction in which the shaft turns. */
export const coolantDriveScrew = () => bolt({ thread: 6, length: 15, head: 8.5, headHeight: 3, flange: 24 }).applyMatrix4(toGearbox).translate(X.coolantBelt + 8.05, 0, 0)

// ------------------------------------------------------------ oil pump with two gears
const [pz, py] = pumpAt
export const pumpGears = { teeth: 14, module: 2.2, from: -206, to: -182, /** Middle of the driven gear */ driven: [pz - 30.8, py] as Point }
const G = pumpGears
const face = [-110, 110, -190, 20] as const
const joints: Point[] = [[pz + 22, py + 20], [pz + 22, py - 20], [G.driven[0] - 22, py + 20], [G.driven[0] - 22, py - 20], [pz - 15.4, py + 27]]
const body = blend(7, circle(pz, py, 24), circle(...G.driven, 24), ...joints.map(([z, y]) => circle(z, y, 7)))
/** Valve that limits the oil pressure, lying across the pump */
export const reliefAt = { x: -193, y: py - 31, from: G.driven[0] - 30, to: pz + 14 }
export function pumpBody(): BufferGeometry {
  const V = reliefAt
  const legs = pumpLegs.map(([x, z]) => moved(rod('y', 8.4, -100, -36.07, 1, (_, n) => (Math.abs(n.y) > 0.8 ? 1 : 0), 40), x, 0, z))
  const arms = pumpLegs.map(([, z]) => extrude(trace(bar([z, -94], z > 0 ? [pz, py + 6] : [G.driven[0], py + 6], 8.6), face), 'x', -184, -168, { chamferStart: 1, chamferEnd: 1 }))
  return drill(weld([
    extrude(trace(body, face), 'x', G.from, -172, { chamferEnd: 1, finish: (p, n) => (n.x < -0.8 && p.x < G.from + 1 ? 1 : 0) }), ...legs, ...arms,
    moved(rod('z', 11, V.from, V.to, 1, 0, 40), V.x, V.y, 0),
    extrude(trace(bar([pz - 24, py - 20], [pz - 6, py - 20], 8), face), 'x', -203, -183),
  ]),
  ...pumpLegs.map(([x, z]) => moved(revolve([[0, -220], [6.9, -220], [6.9, -86], [4.3, -86], [4.3, 5], [0, 5]], 'y', { segments: 28, finish: 1 }), x, 0, z)),
  ...[pumpAt, G.driven].map(([z, y]) => moved(rod('x', 17.58, -230, G.to, 0, 1, 72), 0, y, z)), ...[pumpAt, G.driven].map(([z, y]) => moved(rod('x', 6.04, -190, -176, 0, 1, 32), 0, y, z)),
  ...joints.map(([z, y]) => moved(rod('x', 2.55, -220, -190, 0, 1, 20), 0, y, z)),
  // Oil in from behind below the gears, and out above them
  moved(rod('x', 6.5, -190, -160, 0, 1, 28), 0, py - 15, pz - 15.4), moved(rod('x', 5, -190, -160, 0, 1, 28), 0, py + 15, pz - 15.4),
  moved(rod('z', 7.05, V.from - 5, V.to - 6, 0, 1, 32), V.x, V.y, 0))
}
/** Front plate with the bearing of the driving shaft */
export const pumpFront = () => drill(weld([extrude(trace(body, face), 'x', -214, G.from - 0.05, { chamferStart: 1, finish: (p, n) => (n.x > 0.8 && p.x > G.from - 1 ? 1 : 0) }), moved(rod('x', 11, -220, -212, 1, 1, 48), 0, py, pz)]),
  moved(rod('x', 6.04, -230, -200, 0, 1, 40), 0, py, pz), moved(rod('x', 6.04, -211, -200, 0, 1, 40), 0, py, G.driven[0]), ...joints.map(([z, y]) => moved(rod('x', 2.8, -230, -200, 0, 1, 20), 0, y, z)))
export const pumpFrontScrews = () => set(joints.map((at) => screw(-214.05, at, 5, 22, 10)))
export const pumpDriveGear = () => combine([gear(G.teeth, G.module, G.from + 0.06, G.to - 0.06, [], 0.06), revolve([[0, -240.8], [3.5, -240.8], [4.5, -239.8], [4.5, -229], [6, -229], [6, -177], [0, -177]], 'x', { segments: 40, finish: 1 })])
export const pumpDrivenGear = () => combine([gear(G.teeth, G.module, G.from + 0.06, G.to - 0.06, [], 0.06), rod('x', 6, -210, -177, 0.5, 1, 36)])
export const pumpSprocket = () => combine([toothedDisc(P.teeth.pump, P.radius.pump, X.pump - 4, X.pump + 4, [circleLoop(0, 0, 4.52, 40)], pitch), tube('x', 6.02, 11, X.pump + 3.9, -220.5, 0.4, 1, 40)])
export const pumpSprocketNut = () => extrude([{ outer: circleLoop(0, 0, 8, 6), holes: [circleLoop(0, 0, 4.6, 28)] }], 'x', -241.2, X.pump - 4.05, { chamferStart: 0.8, finish: 1 })
export const pumpScrews = () => set(pumpLegs.map(([x, z]) => moved(bolt({ thread: 8, length: 76, head: 9, headHeight: 7, flange: 13 }), x, -86.05, z)))
/** Piston, spring and plug of the pressure valve */
export const reliefPiston = () => moved(revolve([[0, reliefAt.to - 26], [5, reliefAt.to - 26], [5, reliefAt.to - 12], [7, reliefAt.to - 12], [7, reliefAt.to - 7], [0, reliefAt.to - 7]], 'z', { segments: 32, finish: 1 }), reliefAt.x, reliefAt.y, 0)
export const reliefSpring = () => spring(6, 1.2, 9, reliefAt.to - 12.1 - reliefAt.from - 4.1).applyMatrix4(new Matrix4().makeRotationX(Math.PI / 2)).translate(reliefAt.x, reliefAt.y, reliefAt.from + 4.05)
export const reliefPlug = () => moved(revolve([[0, reliefAt.from - 6], [8, reliefAt.from - 6], [10, reliefAt.from - 5], [10, reliefAt.from - 0.05], [6.9, reliefAt.from - 0.05], [6.9, reliefAt.from + 4], [0, reliefAt.from + 4]], 'z', { segments: 36, finish: 1 }), reliefAt.x, reliefAt.y, 0)
/** Suction pipe with its sieve, close to the floor of the sump */
export function pickup(): BufferGeometry {
  const at: Spot = [-118, -170, pz - 2]
  return combine([
    extrude(trace(cut(blend(4, circle(pz - 15.4, py - 15, 10), circle(pz - 3, py - 15, 5)), circle(pz - 15.4, py - 15, 6.5)), face), 'x', -171.95, -168.5, { chamferEnd: 0.6 }),
    pipe([[-171, py - 15, pz - 15.4], [-160, py - 16, pz - 14], [-144, py - 22, pz - 8], [-126, py - 34, pz - 3], [at[0], at[1] - 1, at[2]]], 7.8, 6.2, 24),
    revolve([[5, 0], [8, 0], [22, -6], [22, -10], [20.6, -10], [20.6, -6.8], [5, -1.4]], 'y', { segments: 48 }).translate(...at),
    extrude(withHoles([{ outer: circleLoop(0, 0, 20.5, 48), holes: [] }], Array.from({ length: 12 }, (_, i) => circleLoop(13 * Math.sin(i * 0.5236), 13 * Math.cos(i * 0.5236), 2.4, 12))), 'y', -9.8, -8.6, { finish: 1 }).translate(...at),
  ])
}
