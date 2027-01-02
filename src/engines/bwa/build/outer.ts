import { BufferGeometry, Matrix4 } from 'three'
import { beltPath } from '../../../core/belt'
import { bolt } from '../../../core/geometry/bolt'
import { bar, blend, box, circle, circleLoop, overlap, trace, withHoles, type Point } from '../../../core/geometry/outline'
import { bore, clip, aim, pipe, plug, solidPipe, type Spot } from '../../../core/geometry/pipe'
import { combine, drill, extrude, moved, revolve, rod, set, spring, tube, weld } from '../../../core/geometry/solid'
import { alternator } from '../../../core/parts/alternator'
import { ribbedBelt, ringHoles, roller, toothedPulley } from '../../../core/parts/belts'
import { belt as B } from './drives'
import { pulley } from './lower'
import { cooler, filter, pumpScrews, ribbed, thermostat as T, water, X } from './places'

const toPulley = new Matrix4().makeRotationZ(-Math.PI / 2)
const toFront = new Matrix4().makeRotationX(-Math.PI / 2)
const face = [-60, 260, -40, 260] as const

// ------------------------------------------------------------ ribbed belt and alternator
export const ribbedRun = beltPath([
  { centre: [0, 0], radius: pulley.radius },
  { centre: ribbed.roller, radius: 30 + 1.5, back: true },
  { centre: ribbed.alternator, radius: 27 },
])
export const ribBelt = () => ribbedBelt(ribbedRun, X.pulley, 6)
const lugs: Point[] = [[-76, 12], [-60, -48]]
const made = alternator({ from: -250, to: -138, r: 60, lugs, lugX: [-196, -172], pulley: { radius: 27, x: X.pulley, half: pulley.half } })
export const alternatorHousing = made.housing
export const alternatorRotor = made.rotor
const bracketZ = 112.05
export const bracketScrews: Point[] = [[-150, 70], [-150, 4], [-96, 70], [-96, 4]]
/** Bracket on the intake side of the block. It carries the alternator and the belt tensioner. */
export function bracket(): BufferGeometry {
  const [az, ay] = ribbed.alternator
  const plan = [-250, -60, -40, 150] as const
  const ears: Point[] = lugs.map(([z, y]) => [az + z, ay + y])
  const plate = blend(9, ...bracketScrews.map(([x, y]) => circle(x, y, 12)), bar(bracketScrews[0]!, bracketScrews[1]!, 8), bar(bracketScrews[2]!, bracketScrews[3]!, 7), bar(bracketScrews[0]!, bracketScrews[3]!, 6), bar(bracketScrews[1]!, bracketScrews[2]!, 6), bar(bracketScrews[0]!, bracketScrews[2]!, 7))
  const ear = overlap(blend(8, ...ears.map(([z, y]) => circle(z, y, 11)), bar([116, 0], [116, 74], 5), ...ears.map(([z, y]) => bar([116, y], [z, y], 8))), (z) => bracketZ - z)
  return drill(weld([
    extrude(trace(plate, plan), 'z', bracketZ, bracketZ + 9, { chamferEnd: 1, finish: (p, n) => (n.z < -0.8 && p.z < bracketZ + 1 ? 1 : 0) }),
    extrude(trace(ear, face), 'x', -171.9, -160, { chamferStart: 0.8, chamferEnd: 0.8, finish: (_, n) => (Math.abs(n.x) > 0.8 ? 1 : 0) }),
  ]), ...bracketScrews.map(([x, y]) => moved(rod('z', 4.4, 90, 160, 0, 1, 28), x, y, 0)), ...ears.map(([z, y]) => moved(rod('x', 4.3, -200, -150, 0, 1, 28), 0, y, z)))
}
/** Screws between block and bracket. */
export const bracketBolts = () => set(bracketScrews.map(([x, y]) => moved(bolt({ thread: 8, length: 26, head: 13, headHeight: 7, flange: 17 }).applyMatrix4(toFront), x, y, bracketZ + 9.05)))
/** Long screws through the ears of the alternator. */
export const alternatorBolts = () => set(lugs.map(([z, y]) => bolt({ thread: 8, length: 35, head: 13, headHeight: 7, flange: 17 }).applyMatrix4(toPulley).translate(-196.05, ribbed.alternator[1] + y, ribbed.alternator[0] + z)))
// Sprung arm with its roller. Its post stands on the block, inside the loop of the belt
const arm = { pivot: [92, 44] as Point }
export function ribTensioner(): BufferGeometry {
  const [z, y] = ribbed.roller
  const x = X.pulley
  return combine([
    extrude(withHoles(trace(blend(8, circle(...arm.pivot, 16), bar(arm.pivot, ribbed.roller, 9), circle(z, y, 12)), [40, 160, 10, 170]), [circleLoop(...arm.pivot, 5.1, 32), circleLoop(z, y, 4.6, 28)]), 'x', x - 20, x - 13, { chamferStart: 1, chamferEnd: 1 }),
    moved(tube('x', 5.1, 15, x - 13.1, -265, 0, 0, 48), 0, arm.pivot[1], arm.pivot[0]),
    moved(tube('x', 5.1, 19, -265.2, -262, 0.5, 0, 56), 0, arm.pivot[1], arm.pivot[0]),
    moved(tube('x', 4.6, 9, x - 13.1, x + 10, 0.5, 1, 32), 0, y, z),
  ])
}
export const ribRoller = () => roller(30, 9.1, X.pulley, 11)
export const ribTensionerBolt = () => bolt({ thread: 9.6, length: 96, head: 14, headHeight: 8, flange: 21 }).applyMatrix4(toPulley).translate(X.pulley - 20.05, arm.pivot[1], arm.pivot[0])
/** Post on the block that the tensioner sits on, outside the guard of the timing belt. */
export const ribPost = () => combine([moved(tube('x', 5.1, 11, -261.95, X.blockFront - 10.05, 0.6, 0.3, 40), 0, arm.pivot[1], arm.pivot[0])])

// ------------------------------------------------------------ coolant pump
const [pz, py] = B.centre.pump
const seat = X.blockFront - 10.05
export function coolantPump(): BufferGeometry {
  const shape = blend(6, circle(pz, py, 35.5), ...pumpScrews.map(([z, y]) => circle(z, y, 8)))
  return combine([
    extrude(withHoles(trace(shape, face), [circleLoop(pz, py, 7.05, 40), ...pumpScrews.map(([z, y]) => circleLoop(z, y, 3.4, 28))]), 'x', seat - 8, seat, { chamferStart: 1, finish: (p, n) => (n.x > 0.8 && p.x > seat - 1 ? 1 : 0) }),
    moved(revolve([[7.05, seat - 24], [15, seat - 24], [16.5, seat - 22], [24, seat - 10], [25, seat - 7.5], [7.05, seat - 7.5]], 'x', { segments: 56 }), 0, py, pz),
    moved(tube('x', 7.05, 29.6, seat - 0.1, seat + 3.5, 0.5, 1, 64), 0, py, pz),
  ])
}
export const coolantPumpBolts = () => set(pumpScrews.map(([z, y]) => bolt({ thread: 6, length: 17, head: 8, headHeight: 5.5, flange: 13 }).applyMatrix4(toPulley).translate(seat - 8.05, y, z)))
/** Shaft with the impeller and the toothed pulley. Drawn around its own axis. */
export function impeller(): BufferGeometry {
  const blades = Array.from({ length: 7 }, (_, i) => extrude(trace(bar([0, 9], [7, 25], 1.3), [-6, 14, 2, 32], 0.6), 'x', seat + 5, seat + 18, { chamferEnd: 0.5 }).applyMatrix4(new Matrix4().makeRotationX((i * 2 * Math.PI) / 7)))
  return combine([
    rod('x', 7, X.belt - 8, seat + 16, 0.8, 1, 40),
    revolve([[0, seat + 17], [27, seat + 17], [27, seat + 19], [9, seat + 19.5], [7, seat + 21], [0, seat + 21]], 'x', { segments: 56 }),
    extrude([{ outer: toothedPulley(B.teeth.pump, B.pitch), holes: [circleLoop(0, 0, 7.01, 40), ...ringHoles(3, 13, 2.6)] }], 'x', X.belt - X.beltHalf - 0.3, X.belt + X.beltHalf + 0.2, { finish: 0.6 }),
    ...blades,
  ])
}

// ------------------------------------------------------------ thermostat and coolant pipes
/** Housing on the side of the block, with the thermostat between radiator and pump. */
export function thermostatHousing(): BufferGeometry {
  const z = T.z + 0.05
  const plan = [-250, -100, 80, 200] as const
  const flange = blend(6, circle(T.x, T.y, 21.5), ...T.screws.map(([x, y]) => circle(x, y, 8)))
  return drill(weld([
    extrude(trace(flange, plan), 'z', z, z + 8, { chamferEnd: 0.8, finish: (p, n) => (n.z < -0.8 && p.z < z + 1 ? 1 : 0) }),
    moved(rod('z', 21.5, z + 7, z + 32, 2, 0, 56), T.x, T.y, 0),
    solidPipe(water.radiator, 16, 32), solidPipe(water.bypass, 11, 28),
  ]), moved(rod('z', 18.5, z - 3, z + 29, 0, 0, 56), T.x, T.y, 0), bore(water.radiator, 13, 5, 32), bore(water.bypass, 8.5, 5, 24), ...T.screws.map(([x, y]) => moved(rod('z', 3.3, z - 5, z + 50, 0, 1, 24), x, y, 0)))
}
export const thermostatBolts = () => set(T.screws.map(([x, y]) => moved(bolt({ thread: 6, length: 20, head: 8, headHeight: 5.5, flange: 13 }).applyMatrix4(toFront), x, y, T.z + 8.1)))
/** Wax element with its plate. It moves inwards when it opens. Drawn at its closed place. */
export const thermostatValve = () => moved(revolve([[0, 26], [3, 26], [4.5, 24.5], [4.5, 21], [17.2, 21], [17.2, 18.8], [7, 18.8], [6, 17.5], [6, 6], [4, 4], [0, 4]].reverse() as Point[], 'z', { segments: 48, finish: 0.6 }), T.x, T.y, T.z)
export const thermostatSpring = () => moved(spring(13, 1.6, 4, 15.5).applyMatrix4(new Matrix4().makeRotationX(Math.PI / 2)), T.x, T.y, T.z + 2.6)

/** Elbow on the flywheel end of the head, where the coolant leaves. */
export function outlet(): BufferGeometry {
  const x = X.headRear + 0.05
  const [y, z] = water.outlet
  const plan = [-60, 60, y - 40, y + 40] as const
  const ears = water.outletScrews.map(([a, b]) => circle(a, b, 8))
  return drill(weld([
    extrude(trace(blend(6, circle(z, y, 21), ...ears), plan), 'x', x, x + 8, { chamferEnd: 0.8, finish: (p, n) => (n.x < -0.8 && p.x < x + 1 ? 1 : 0) }),
    solidPipe([[x + 12, y, z], ...water.toPipe.slice(1, 4)], 18, 32), solidPipe(water.toRadiator, 16, 32),
    solidPipe(water.sender, 11.5, 28), moved(rod('x', 18, x + 4, x + 16, 1, 0, 48), 0, y, z),
  ]), bore([[x - 10, y, z], ...water.toPipe.slice(1, 4)], 11, 5, 28), bore(water.toRadiator, 13, 5, 32), bore(water.sender, 7.05, 5, 28), ...water.outletScrews.map(([a, b]) => moved(rod('x', 3.3, x - 4, x + 60, 0, 1, 24), 0, b, a)))
}
export const outletBolts = () => set(water.outletScrews.map(([a, b]) => bolt({ thread: 6, length: 18, head: 8, headHeight: 5.5, flange: 13 }).applyMatrix4(new Matrix4().makeRotationZ(Math.PI / 2)).translate(X.headRear + 8.1, b, a)))
/** Long pipe along the engine from the outlet back to the thermostat housing. */
export const coolantPipe = () => pipe(water.long, 9.5, 8, 28, 0.6)
/** Hose pieces that join the pipes, each with two clips. */
export const hoses = () => combine(water.joints.flatMap(([a, b]) => {
  const towards = (p: Spot, q: Spot, t: number): Spot => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t]
  return [pipe([a, towards(a, b, 0.33), towards(a, b, 0.67), b], 14, 11.1, 28), ...[[a, b], [b, a]].map(([p, q]) => aim(clip(14), towards(p!, q!, 0.25), q!))]
}))

// ------------------------------------------------------------ oil filter holder
const pad = 108.05
export function filterHolder(): BufferGeometry {
  const plan = [0, 170, -20, 140] as const
  const shape = blend(6, box(26, 128, 22, 104, 12), ...filter.screws.map(([x, y]) => circle(x, y, 9)))
  const pot = moved(revolve([[0, filter.top], [30, filter.top], [39, filter.top - 8], [39, filter.low + 1], [37.5, filter.low], [0, filter.low]], 'y', { segments: 64 }), filter.x, 0, filter.z)
  const room = moved(rod('y', 33.5, filter.low - 5, filter.top - 5, 0, 0.3, 64), filter.x, 0, filter.z)
  return drill(weld([
    extrude(trace(shape, plan), 'z', pad, pad + 13, { chamferEnd: 1, finish: (p, n) => (n.z < -0.8 && p.z < pad + 1 ? 1 : 0) }),
    extrude(trace(blend(6, box(filter.x - 24, filter.x + 24, 34, 96, 8)), plan), 'z', pad + 12, filter.z),
    extrude(trace(box(cooler.x - 20, cooler.x + 20, cooler.y - 24, cooler.y + 24, 8), plan), 'z', pad + 12, cooler.from, { finish: 1 }),
    pot,
    moved(rod('z', 11, filter.z + 30, filter.z + 50, 0.8, 0.4, 36), filter.x, filter.switchY, 0),
  ]), room,
  // Oil from the block into the filter, through the middle and back
  moved(rod('z', 7, pad - 3, filter.z - 20, 0, 0, 28), 98, 78, 0), moved(rod('z', 7, pad - 3, pad + 30, 0, 0, 28), cooler.x, 78, 0), moved(rod('z', 7, pad + 4, cooler.from + 3, 0, 0, 28), cooler.x, 48, 0),
  moved(rod('z', 5, filter.z + 20, filter.z + 54, 0, 1, 28), filter.x, filter.switchY, 0),
  ...filter.screws.map(([x, y]) => moved(revolve([[0, 100], [4.4, 100], [4.4, pad + 13], [9, pad + 13], [9, pad + 70], [0, pad + 70]], 'z', { segments: 28 }), x, y, 0)))
}
export const filterHolderBolts = () => set(filter.screws.map(([x, y]) => moved(bolt({ thread: 8, length: 28, head: 11, headHeight: 7, flange: 17 }).applyMatrix4(toFront), x, y, pad + 13.05)))
/** Pleated paper between two end plates. */
export function filterInsert(): BufferGeometry {
  const pleats = 42
  const loop = Array.from({ length: pleats * 2 }, (_, i): Point => {
    const r = i % 2 ? 29 : 15
    return [r * Math.sin((i / (pleats * 2)) * 2 * Math.PI), r * Math.cos((i / (pleats * 2)) * 2 * Math.PI)]
  })
  const [a, b] = [filter.low + 10, filter.top - 10]
  return moved(combine([extrude([{ outer: loop, holes: [circleLoop(0, 0, 11, 40)] }], 'y', a + 2.9, b - 2.9), tube('y', 9, 30, a, a + 3, 0.5, 0.5, 48), tube('y', 9, 30, b - 3, b, 0.5, 0.5, 48)]), filter.x, 0, filter.z)
}
export const filterCap = () => moved(combine([
  revolve([[0, filter.low + 5], [26, filter.low + 5], [26, filter.low + 9.5], [33.3, filter.low + 9.5], [33.3, filter.low - 0.05], [40, filter.low - 0.05], [41, filter.low - 1], [41, filter.low - 14], [37, filter.low - 20], [18, filter.low - 24], [0, filter.low - 24]].reverse() as Point[], 'y', { segments: 64 }),
  extrude([{ outer: circleLoop(0, 0, 18, 6), holes: [] }], 'y', filter.low - 33, filter.low - 23, { chamferStart: 1.4 }),
  ...Array.from({ length: 18 }, (_, i) => moved(rod('y', 2, filter.low - 16, filter.low - 2, 0.6, 0, 12), 40.6 * Math.sin((i * Math.PI) / 9), 0, 40.6 * Math.cos((i * Math.PI) / 9))),
]), filter.x, 0, filter.z)
/** Plates stacked on each other: oil and coolant in turn. */
export function oilCooler(): BufferGeometry {
  const plan = [0, 110, 0, 130] as const
  const plate = trace(box(cooler.x - 24, cooler.x + 24, cooler.y - 27, cooler.y + 27, 9), plan)
  const gap = trace(box(cooler.x - 22, cooler.x + 22, cooler.y - 25, cooler.y + 25, 8), plan)
  const from = cooler.from + 0.05
  return combine([
    ...Array.from({ length: cooler.plates }, (_, i) => extrude(plate, 'z', from + i * 4, from + i * 4 + 2.6, { chamferStart: 0.5, chamferEnd: 0.5, finish: 0.7 })),
    extrude(gap, 'z', from + 1, from + cooler.plates * 4 - 2, { finish: 0.5 }),
    ...water.coolerSpigots.map((s) => pipe(s, 8, 6.6, 24, 1)),
    moved(rod('z', 9, from + cooler.plates * 4 - 2, from + cooler.plates * 4 + 7, 1, 1, 6), cooler.x, cooler.y, 0),
  ])
}
export const oilSwitch = () => aim(combine([
  rod('y', 4.95, -10, 0, 0.4, 1, 32), extrude([{ outer: circleLoop(0, 0, 13, 6), holes: [] }], 'y', 0.05, 9, { chamferStart: 0.8, chamferEnd: 0.8, finish: 1 }),
  revolve([[0, 8.9], [10, 8.9], [10, 20], [8, 22], [0, 22]], 'y', { segments: 36 }), moved(plug(12, 9, 15), 0, 21.5, 0),
]), [filter.x, filter.switchY, filter.z + 50.05], [filter.x, filter.switchY, filter.z + 120])
