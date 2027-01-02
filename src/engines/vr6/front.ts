import { Matrix4 } from 'three'
import { beltPath } from '../../core/belt'
import { bolt } from '../../core/geometry/bolt'
import { bar, blend, box, circle, circleLoop, cut, trace, withHoles, type Point } from '../../core/geometry/outline'
import { aim, bore, plug, solidPipe, type Spot } from '../../core/geometry/pipe'
import { combine, drill, extrude, moved, revolve, rod, set, tube, weld } from '../../core/geometry/solid'
import { alternator } from '../../core/parts/alternator'
import { grooves, ribbedBelt, ringHoles, roller } from '../../core/parts/belts'
import { cooler } from './dress'
import type { Vr } from './layout'
import { X } from './places'

const toPulley = new Matrix4().makeRotationZ(-Math.PI / 2)
const toFront = new Matrix4().makeRotationX(-Math.PI / 2)
const face = [-130, 270, -90, 320] as const
const seat = X.front - 9.05
/** Ribbed belt, as [z, y]: coolant pump, tensioner, idler, alternator and compressor at the front side of the engine */
export const ribbed = { pump: [72, 176] as Point, tensioner: [150, 218] as Point, idler: [143, 131] as Point, alternator: [212, 92] as Point, pivot: [100, 262] as Point }
export const pulleyRadius = 76
export const pumpScrews: Point[] = [[72 - 36, 176 + 16], [72 + 34, 176 + 20], [72 + 24, 176 - 32], [72 - 22, 176 - 33]]
export const flangeScrews: Point[] = [[-44, 24], [44, 24], [-44, -28], [44, -28], [0, 52]]
export const bracketScrews: Point[] = [[-196, 84], [-196, 20], [-140, 84], [-140, 20]]
export const bracketZ = 118.05
/** Way of the coolant from the pump into the jacket around the first cylinder */
export const pumpDuct: Spot[] = [[-213, 178, 56], [-203, 182, 34], [-190, 184, 13]]

/** Second way, round the other side of the first head bolt */
export const pumpBranch: Spot[] = [[-203, 182, 34], [-210, 184, 14], [-210, 184, -8]]

/** Everything at the pulley end, and the alternator with its bracket. */
export function vrFront(L: Vr) {
  const [front, back] = [X.pulley - X.pulleyHalf, X.pulley + X.pulleyHalf]
  const screw = (x: number, [z, y]: Point, thread: number, length: number, flange = thread * 2.1) => bolt({ thread, length, head: thread * 1.4, headHeight: thread * 0.85, flange }).applyMatrix4(toPulley).translate(x, y, z)
  // ------------------------------------------------------------ crankshaft
  const sealFlange = () => drill(weld([extrude(trace(cut(blend(6, circle(0, 0, 46), ...flangeScrews.map((p) => circle(...p, 8.5))), circle(0, 0, 33)), [-60, 60, -50, 70]), 'x', seat - 7, seat, { chamferStart: 1, finish: (p, n) => (n.x > 0.8 && p.x > seat - 1 ? 1 : 0) }), tube('x', 33, 38, seat - 11, seat - 6, 0.5, 0.5, 72)]), ...flangeScrews.map(([z, y]) => moved(rod('x', 3.3, seat - 30, seat + 5, 0, 1, 24), 0, y, z)))
  const sealScrews = () => set(flangeScrews.map((p) => screw(seat - 7.05, p, 6, 15, 12.5)))
  const seal = () => combine([tube('x', 29, 32.95, seat - 10.5, seat - 2, 0.5, 0.3, 80), revolve([[27.04, seat - 6], [29.1, seat - 9], [29.1, seat - 4], [28, seat - 3.4]], 'x', { segments: 80 })])
  const pulley = () => combine([
    revolve([[8.35, X.pulley + 3], [27, X.pulley + 3], [27, X.pulley - 3], [50, X.pulley - 3], [50, X.pulley - 9], [20, X.pulley - 9], [20, X.pulley - 6], [8.35, X.pulley - 6]].reverse() as Point[], 'x', { segments: 96, finish: 0.3 }),
    revolve([[49.5, front + 3], [54, front + 3], [54, back - 3], [49.5, back - 3]], 'x', { segments: 96 }), revolve([[53.5, front + 1], [pulleyRadius - 7, front], ...grooves(pulleyRadius, front, back), [pulleyRadius - 7, back], [53.5, back - 1]], 'x', { segments: 96, finish: 1 }),
  ])
  const pulleyBolt = () => bolt({ thread: 16, length: 70, head: 24, headHeight: 12, flange: 36 }).applyMatrix4(toPulley).translate(X.pulley - 6.05, 0, 0)
  /** End of the crankshaft that the pulley sits on */
  const nose: Point[] = [[0, L.mainX[0]! - L.mainHalf + 1], [27, L.mainX[0]! - L.mainHalf + 1], [27, X.pulley + 3.05], [0, X.pulley + 3.05]]

  // ------------------------------------------------------------ belt
  const run = beltPath([{ centre: [0, 0], radius: pulleyRadius }, { centre: ribbed.pump, radius: 46 }, { centre: ribbed.tensioner, radius: 29 }, { centre: ribbed.idler, radius: 27.5, back: true }, { centre: ribbed.alternator, radius: 28 }, { centre: cooler.at, radius: cooler.radius }])
  const belt = () => ribbedBelt(run, X.pulley, 6)
  const lugs: Point[] = [[-71, 12], [-56, -43]]
  const made = alternator({ from: -240, to: -130, r: 60, lugs, lugX: [-188, -164], pulley: { radius: 28, x: X.pulley, half: X.pulleyHalf } })
  const ears = lugs.map(([z, y]): Point => [ribbed.alternator[0] + z, ribbed.alternator[1] + y])
  /** Bracket on the front side of the block. It carries the alternator, the belt tensioner and the idler. */
  const bracket = () => {
    const plan = [-240, -100, -10, 270] as const
    const plate = blend(9, ...bracketScrews.map(([x, y]) => circle(x, y, 12)), bar(bracketScrews[0]!, bracketScrews[1]!, 8), bar(bracketScrews[2]!, bracketScrews[3]!, 7), bar(bracketScrews[0]!, bracketScrews[3]!, 6), bar(bracketScrews[1]!, bracketScrews[2]!, 6), bar(bracketScrews[0]!, bracketScrews[2]!, 8))
    const ear = cut(blend(8, ...ears.map((p) => circle(...p, 11)), bar([122, 40], [122, 140], 6), ...ears.map(([z, y]) => bar([122, y], [z, y], 8)), circle(...ribbed.idler, 12), bar([122, 131], ribbed.idler, 8)), (z) => z - bracketZ, circle(...ribbed.alternator, 61))
    return drill(weld([
      extrude(trace(plate, plan), 'z', bracketZ, bracketZ + 9, { chamferEnd: 1, finish: (p, n) => (n.z < -0.8 && p.z < bracketZ + 1 ? 1 : 0) }), extrude(trace(ear, face), 'x', -163.9, -152, { chamferStart: 0.8, chamferEnd: 0.8, finish: (_, n) => (Math.abs(n.x) > 0.8 ? 1 : 0) }),
      moved(rod('x', 11, -243, -153, 1, 1, 40), 0, ribbed.idler[1], ribbed.idler[0]),
    ]), ...bracketScrews.map(([x, y]) => moved(rod('z', 4.4, 90, 170, 0, 1, 28), x, y, 0)), ...ears.map(([z, y]) => moved(rod('x', 4.3, -200, -140, 0, 1, 28), 0, y, z)), moved(rod('x', 4.05, -250, -222, 0, 1, 28), 0, ribbed.idler[1], ribbed.idler[0]))
  }
  const bracketBolts = () => set(bracketScrews.map(([x, y]) => moved(bolt({ thread: 8, length: 26, head: 13, headHeight: 7, flange: 17 }).applyMatrix4(toFront), x, y, bracketZ + 9.05)))
  const alternatorBolts = () => set(ears.map(([z, y]) => bolt({ thread: 8, length: 35, head: 13, headHeight: 7, flange: 17 }).applyMatrix4(toPulley).translate(-188.05, y, z)))
  const idler = () => roller(26, 8.1, X.pulley, 11)
  const idlerBolt = () => combine([bolt({ thread: 8, length: 42, head: 13, headHeight: 7, flange: 20 }).applyMatrix4(toPulley).translate(X.pulley - 11.05, ribbed.idler[1], ribbed.idler[0]), moved(tube('x', 4.05, 8, X.pulley - 11, -243.05, 0.4, 1, 36), 0, ribbed.idler[1], ribbed.idler[0])])
  /** Sprung arm on the front face of the head, with its roller */
  const tensioner = () => {
    const [z, y] = ribbed.tensioner
    const [a, b] = ribbed.pivot
    const x = X.pulley
    return combine([
      extrude(withHoles(trace(blend(8, circle(a, b, 16), bar(ribbed.pivot, ribbed.tensioner, 9), circle(z, y, 12)), [70, 190, 180, 290]), [circleLoop(a, b, 4.15, 32), circleLoop(z, y, 4.6, 28)]), 'x', x - 20, x - 13, { chamferStart: 1, chamferEnd: 1 }),
      moved(tube('x', 4.15, 16, x - 13.1, X.front - 0.05, 0.5, 0, 48), 0, b, a), moved(tube('x', 4.6, 9, x - 13.1, x + 10, 0.5, 1, 32), 0, y, z),
    ])
  }
  const tensionerRoller = () => roller(27.5, 9.1, X.pulley, 11)
  const tensionerBolt = () => bolt({ thread: 8, length: 64, head: 13, headHeight: 7, flange: 19 }).applyMatrix4(toPulley).translate(X.pulley - 20.05, ribbed.pivot[1], ribbed.pivot[0])

  // ------------------------------------------------------------ coolant pump
  const [pz, py] = ribbed.pump
  const pump = () => combine([
    extrude(withHoles(trace(blend(6, circle(pz, py, 33), ...pumpScrews.map((p) => circle(...p, 8))), face), [circleLoop(pz, py, 7.05, 40), ...pumpScrews.map((p) => circleLoop(...p, 3.4, 28))]), 'x', seat - 7, seat, { chamferStart: 1, finish: (p, n) => (n.x > 0.8 && p.x > seat - 1 ? 1 : 0) }),
    moved(tube('x', 7.05, 27.6, seat - 0.1, seat + 3.2, 0.5, 1, 64), 0, py, pz), moved(revolve([[7.05, seat - 12], [15, seat - 12], [19, seat - 6.5], [7.05, seat - 6.5]], 'x', { segments: 56 }), 0, py, pz),
  ])
  const pumpBolts = () => set(pumpScrews.map((p) => screw(seat - 7.05, p, 6, 16, 13)))
  /** Shaft with the wheel and the flange for the pulley, drawn around its axis */
  const pumpWheel = () => combine([
    rod('x', 7, seat - 17, seat + 15, 0.8, 1, 40), drill(tube('x', 7.01, 17, seat - 17, seat - 13, 0.5, 1, 48), ...ringHoles(3, 12, 0).map((h) => moved(rod('x', 2.56, seat - 30, seat - 10, 0, 1, 20), 0, h[0]![1], h[0]![0]))), revolve([[0, seat + 15], [25.5, seat + 15], [25.5, seat + 16.6], [8, seat + 17], [0, seat + 17]], 'x', { segments: 56 }),
    ...Array.from({ length: 7 }, (_, i) => extrude(trace(bar([0, 9], [7, 23], 1.3), [-6, 14, 2, 30], 0.6), 'x', seat + 4.5, seat + 15.1, { chamferStart: 0.5 }).applyMatrix4(new Matrix4().makeRotationX((i * 2 * Math.PI) / 7))),
  ])
  const pumpPulley = () => combine([
    drill(revolve([[7.1, seat - 20], [39, seat - 20], [39, seat - 17.05], [7.1, seat - 17.05]], 'x', { segments: 80, finish: 0.4 }), ...ringHoles(3, 12, 0).map((h) => moved(rod('x', 2.7, seat - 30, seat - 10, 0, 1, 20), 0, h[0]![1], h[0]![0]))),
    revolve([[38.5, front], [40, front], ...grooves(46, front, back), [40, back], [38.5, back]], 'x', { segments: 96, finish: 0.8 }),
  ])
  const pumpPulleyBolts = () => set(ringHoles(3, 12, 0).map((h) => screw(seat - 20.05, [h[0]![0], h[0]![1]], 5, 6.8, 9)))
  return {
    sealFlange, sealScrews, seal, pulley, pulleyBolt, nose, belt, alternatorHousing: made.housing, alternatorRotor: made.rotor, bracket, bracketBolts, alternatorBolts, idler, idlerBolt, tensioner, tensionerRoller, tensionerBolt, pump, pumpBolts, pumpWheel, pumpPulley, pumpPulleyBolts, run,
  }
}

/** Oil filter and cooler in one module on the front side of the block. The filter is opened from below. */
export function filterModule(at: { x: number; z: number; low: number; top: number; pad: number; cooler: [number, number]; screws: readonly Point[]; switchY: number }) {
  const { x, z, low, top, pad, cooler, screws } = at
  const plan = [x - 150, x + 60, low - 30, top + 40] as const
  const [cx, cy] = cooler
  const holder = () => drill(weld([
    extrude(trace(blend(6, box(cx - 26, x + 2, low + 24, top, 12), ...screws.map((p) => circle(...p, 9))), plan), 'z', pad, pad + 12, { chamferEnd: 1, finish: (p, n) => (n.z < -0.8 && p.z < pad + 1 ? 1 : 0) }),
    extrude(trace(box(x - 24, x + 24, low + 36, top - 8, 8), plan), 'z', pad + 11, z), extrude(trace(box(cx - 21, cx + 21, cy - 25, cy + 25, 8), plan), 'z', pad + 11, pad + 20, { finish: 1 }),
    moved(revolve([[0, top], [30, top], [39, top - 8], [39, low + 1], [37.5, low], [0, low]], 'y', { segments: 64 }), x, 0, z), moved(rod('z', 11, z + 30, z + 50, 0.8, 0.4, 36), x, at.switchY, 0),
  ]), moved(rod('y', 33.5, low - 5, top - 5, 0, 0.3, 64), x, 0, z), moved(rod('z', 7, pad - 3, z - 20, 0, 0, 28), x - 32, cy + 14, 0), solidPipe([[x - 32, cy + 14, pad + 15], [x - 20, cy + 13, pad + 24], [x - 8, cy + 12, z - 24]], 7, 28),
  moved(rod('z', 7, pad - 3, pad + 30, 0, 0, 28), cx, cy + 16, 0), moved(rod('z', 7, pad + 4, pad + 24, 0, 0, 28), cx, cy - 14, 0), solidPipe([[cx, cy - 14, pad + 8], [cx + 26, cy - 15, pad + 8], [x - 28, cy - 16, pad + 20], [x - 10, cy - 14, z - 22]], 6, 24), moved(rod('z', 5, z + 20, z + 54, 0, 1, 28), x, at.switchY, 0),
  ...screws.map(([a, b]) => moved(revolve([[0, pad - 5], [4.4, pad - 5], [4.4, pad + 12], [9, pad + 12], [9, pad + 70], [0, pad + 70]], 'z', { segments: 28 }), a, b, 0)))
  const bolts = () => set(screws.map(([a, b]) => moved(bolt({ thread: 8, length: 28, head: 11, headHeight: 7, flange: 17 }).applyMatrix4(toFront), a, b, pad + 12.05)))
  const insert = () => {
    const pleats = 42
    const loop = Array.from({ length: pleats * 2 }, (_, i): Point => [(i % 2 ? 29 : 15) * Math.sin((i / (pleats * 2)) * 2 * Math.PI), (i % 2 ? 29 : 15) * Math.cos((i / (pleats * 2)) * 2 * Math.PI)])
    return moved(combine([extrude([{ outer: loop, holes: [circleLoop(0, 0, 11, 40)] }], 'y', low + 12.9, top - 12.9), tube('y', 9, 30, low + 10, low + 13, 0.5, 0.5, 48), tube('y', 9, 30, top - 13, top - 10, 0.5, 0.5, 48)]), x, 0, z)
  }
  const cap = () => moved(combine([
    revolve([[0, low + 5], [26, low + 5], [26, low + 9.5], [33.3, low + 9.5], [33.3, low - 0.05], [40, low - 0.05], [41, low - 1], [41, low - 14], [37, low - 20], [18, low - 24], [0, low - 24]].reverse() as Point[], 'y', { segments: 64 }), extrude([{ outer: circleLoop(0, 0, 18, 6), holes: [] }], 'y', low - 33, low - 23, { chamferStart: 1.4 }),
  ]), x, 0, z)
  const plates = () => {
    const from = pad + 20.05
    return combine([
      ...Array.from({ length: 9 }, (_, i) => extrude(trace(box(cx - 24, cx + 24, cy - 27, cy + 27, 9), plan), 'z', from + i * 4, from + i * 4 + 2.6, { chamferStart: 0.5, chamferEnd: 0.5, finish: 0.7 })), extrude(trace(box(cx - 22, cx + 22, cy - 25, cy + 25, 8), plan), 'z', from + 1, from + 34, { finish: 0.5 }),
      ...[-12, 12].map((d) => combine([drill(solidPipe([[cx + d, cy + d, from + 33], [cx + d, cy + d, from + 46], [cx + d, cy + d * 1.9, from + 54]], 8, 24, 1), bore([[cx + d, cy + d, from + 33], [cx + d, cy + d, from + 46], [cx + d, cy + d * 1.9, from + 54]], 6.6, 6, 24))])), moved(rod('z', 9, from + 33, from + 42, 1, 1, 6), cx - 13, cy + 13, 0),
    ])
  }
  const pressureSwitch = () => aim(combine([rod('y', 4.95, -10, 0, 0.4, 1, 32), extrude([{ outer: circleLoop(0, 0, 13, 6), holes: [] }], 'y', 0.05, 9, { chamferStart: 0.8, chamferEnd: 0.8, finish: 1 }), revolve([[0, 8.9], [10, 8.9], [10, 20], [8, 22], [0, 22]], 'y', { segments: 36 }), moved(plug(12, 9, 15), 0, 21.5, 0)]), [x, at.switchY, z + 50.05], [x, at.switchY, z + 120])
  return { holder, bolts, insert, cap, plates, pressureSwitch }
}
