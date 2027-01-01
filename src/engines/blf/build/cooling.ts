import { BufferGeometry, Matrix4 } from 'three'
import { bolt } from '../../../core/geometry/bolt'
import { bar, blend, box, circle, circleLoop, overlap, trace, withHoles, type Point } from '../../../core/geometry/outline'
import { aim, bore, clip, pipe, solidPipe, type Spot } from '../../../core/geometry/pipe'
import { combine, drill, extrude, moved, revolve, rod, spring } from '../../../core/geometry/solid'
import { grooves } from './cover'
import { screws, top } from './layout'
import { belt } from './outerLayout'

const [pz, py] = belt.coolant.centre
const face = [-190, 130, 0, 330] as const
const toX = new Matrix4().makeRotationZ(-Math.PI / 2)

// ------------------------------------------------------------ pump

const pumpBack = top.front - 0.05
const pumpScrews: Point[] = screws.coolantPump
export function buildCoolantPump(): BufferGeometry {
  const shape = blend(7, circle(pz, py, 37.5), box(-96, -62, 128, 189, 9), ...pumpScrews.map(([z, y]) => circle(z, y, 7.5)))
  const plate = extrude(withHoles(trace(overlap(shape, (z) => z + 52.5), face), [...pumpScrews.map(([z, y]) => circleLoop(z, y, 3.4, 28)), circleLoop(pz, py, 8.3, 40)]), 'x', pumpBack - 8, pumpBack, { chamferStart: 1, finish: (p, n) => (n.x > 0.8 && p.x > pumpBack - 1 ? 1 : 0) })
  const nose = revolve([[8.05, pumpBack - 52], [17, pumpBack - 52], [18.5, pumpBack - 50], [24, pumpBack - 20], [29, pumpBack - 6], [29, pumpBack - 0.5], [8.05, pumpBack - 0.5]], 'x', { segments: 56 })
  const ribs = Array.from({ length: 6 }, (_, i) => {
    const a = (i * Math.PI) / 3 + 0.3
    return moved(extrude(trace(bar([0, 20], [0, 33], 2), [-5, 5, 10, 40], 0.7), 'x', pumpBack - 26, pumpBack - 6, { chamferStart: 1 }).applyMatrix4(new Matrix4().makeRotationX(a)), 0, 0, 0)
  })
  return combine([plate, moved(combine([nose, ...ribs]), 0, py, pz)])
}
export const buildCoolantPumpBolts = (): BufferGeometry => {
  const one = bolt({ thread: 6, length: 16, head: 8, headHeight: 5.5, flange: 13 }).applyMatrix4(toX)
  return combine(pumpScrews.map(([z, y]) => moved(one, pumpBack - 8.05, y, z)))
}
/** Shaft with the impeller in the block and the flange for the pulley. Drawn around its own axis. */
export function buildImpeller(): BufferGeometry {
  const blades = Array.from({ length: 7 }, (_, i) =>
    extrude(trace(bar([0, 9], [7, 26], 1.4), [-6, 14, 2, 32], 0.6), 'x', pumpBack + 2, pumpBack + 13, { chamferEnd: 0.5 }).applyMatrix4(new Matrix4().makeRotationX((i * 2 * Math.PI) / 7)),
  )
  return combine([
    rod('x', 8, belt.x - 1, pumpBack + 10, 0.8, 1, 40),
    revolve([[0, pumpBack + 12], [27, pumpBack + 12], [27, pumpBack + 14.5], [10, pumpBack + 14.5], [8, pumpBack + 16], [0, pumpBack + 16]], 'x', { segments: 56 }),
    drill(revolve([[0, belt.x - 1], [30, belt.x - 1], [30, belt.x + 5], [14, belt.x + 5], [12, belt.x + 14], [0, belt.x + 14]], 'x', { segments: 56, finish: 1 }), ...[0, 1, 2].map((i) => moved(rod('x', 3.9, belt.x - 5, belt.x + 8, 0, 1, 24), 0, 20 * Math.cos((i * 2 * Math.PI) / 3), 20 * Math.sin((i * 2 * Math.PI) / 3)))),
    ...blades,
  ])
}
export function buildCoolantPulley(): BufferGeometry {
  const r = belt.coolant.radius
  const from = belt.x - belt.half
  const to = belt.x + belt.half
  const web = belt.x - 1.05
  const body = revolve([[9, web - 4], [9, web], [r - 9, web], [r - 7, to], ...grooves(r, from, to).reverse(), [r - 7, from], [r - 9, web - 4]], 'x', { segments: 96, finish: (p) => (Math.hypot(p.y, p.z) > r - 4 ? 1 : 0.1) })
  return drill(body, ...[0, 1, 2].map((i) => moved(rod('x', 4.2, web - 10, web + 6, 0, 1, 28), 0, 20 * Math.cos((i * 2 * Math.PI) / 3), 20 * Math.sin((i * 2 * Math.PI) / 3))))
}
export function buildCoolantPulleyBolts(): BufferGeometry {
  const one = bolt({ thread: 7.6, length: 8, head: 11, headHeight: 7, flange: 17 }).applyMatrix4(toX)
  return combine([0, 1, 2].map((i) => moved(one, belt.x - 5.1, 20 * Math.cos((i * 2 * Math.PI) / 3), 20 * Math.sin((i * 2 * Math.PI) / 3))))
}

// ------------------------------------------------------------ distribution housing

const seat = top.rear + 0.05
/** Thermostat 1 sits where the radiator return joins the pipe to the pump, thermostat 2 at the outlet of the block. */
export const thermostats = { one: { from: 196, to: 234, y: 205, z: -112, r: 21 }, two: { from: 194, to: 222, y: 229, z: -6, r: 15.5 } }
export const pumpPipe: Spot[] = [[184, 205, -112], [110, 205, -113], [40, 196, -113], [-20, 172, -113], [-88, 138, -107], [-126, 122, -99], [-140, 120, -98], [-148, 120, -98], [-155.6, 120, -98]]
const duct: Spot[] = [[193, 250, -26], [202, 250, -31], [212, 245, -58], [213, 230, -86], [211, 211, -110]]
export const housingScrews: Point[] = screws.distribution
/** Spigots: heater feed and return, oil cooler and recirculation valve, and the sensor on top. */
export const spigots = {
  heaterFeed: [[211, 246, -60], [222, 268, -64]] as [Spot, Spot],
  egrFeed: [[212, 250, -52], [212, 276, -48]] as [Spot, Spot],
  oilFeed: [[206, 226, 6], [206, 224, 32]] as [Spot, Spot],
  oilReturn: [[207, 249.5, -35], [238, 253.5, -43]] as [Spot, Spot],
}
export const senderG62: [Spot, Spot] = [[212, 236, -88], [231, 262, -92]]

export function buildDistribution(): BufferGeometry {
  const { one, two } = thermostats
  const plate = blend(7, circle(-26, 250, 15), circle(-10, 229, 11), ...housingScrews.map(([z, y]) => circle(z, y, 7)))
  const solids = [
    extrude(withHoles(trace(plate, face), housingScrews.map(([z, y]) => circleLoop(z, y, 3.3, 28))), 'x', seat, seat + 9, { chamferEnd: 1 }),
    solidPipe(duct, 15.5, 32),
    moved(rod('x', one.r + 4, 190, one.to, 1, 0, 56), 0, one.y, one.z),
    moved(rod('x', 17, 180, 192, 0.8, 0, 48), 0, one.y, one.z),
    moved(rod('x', two.r + 3.5, seat + 4, two.to, 1, 0, 48), 0, two.y, two.z),
    solidPipe([[204, two.y, two.z], [208, 240, -26], [209, 246, -44]], 10, 24),
    moved(rod('x', one.r + 7.5, one.to - 5, one.to, 0.8, (_, n) => (n.x > 0.8 ? 1 : 0), 56), 0, one.y, one.z),
    moved(rod('x', two.r + 7, two.to - 5, two.to, 0.8, (_, n) => (n.x > 0.8 ? 1 : 0), 48), 0, two.y, two.z),
    ...Object.values(spigots).map(([a, b]) => solidPipe([a, b], 7, 20)),
    solidPipe([senderG62[0], [220.9, 248.1, -89.9]], 11.5, 28),
  ]
  const tools = [
    bore(duct, 11.5, 10, 32),
    moved(rod('x', one.r, one.from, one.to + 5, 0, 0, 56), 0, one.y, one.z),
    moved(rod('x', 14.1, 176, one.from + 4, 0, 0, 48), 0, one.y, one.z),
    moved(rod('x', two.r, two.from, two.to + 5, 0, 0, 48), 0, two.y, two.z),
    moved(rod('x', 6, seat - 4, two.from + 3, 0, 0, 28), 0, two.y, -10),
    bore([[204, two.y, two.z], [208, 240, -26], [209, 246, -44]], 6.5, 2, 24),
    ...Object.values(spigots).map(([a, b]) => bore([a, b], 4.8, 2, 20)),
    bore([senderG62[0], [220.9, 248.1, -89.9]], 7.05, 4, 28),
    ...housingScrews.map(([z, y]) => moved(rod('x', 7.5, seat + 9.04, seat + 40, 0, 0, 28), 0, y, z)),
  ]
  return combine(solids.map((g) => drill(g, ...tools)))
}
export const buildDistributionBolts = (): BufferGeometry => {
  const one = bolt({ thread: 6, length: 18, head: 8, headHeight: 5.5, flange: 13 }).applyMatrix4(new Matrix4().makeRotationZ(Math.PI / 2))
  return combine(housingScrews.map(([z, y]) => moved(one, seat + 9.05, y, z)))
}
/** Covers over the thermostats with the pipes to the radiator. */
export function buildThermostatCover(which: 'one' | 'two'): BufferGeometry {
  const t = thermostats[which]
  const x = t.to + 0.05
  const end: Spot = which === 'one' ? [x + 34, t.y - 34, t.z - 20] : [x + 40, t.y - 4, t.z + 34]
  const start: Spot = [x + 12, t.y, t.z]
  const r = which === 'one' ? 15 : 13
  const dome = moved(revolve([[0, x], [t.r + 7, x], [t.r + 7, x + 5], [t.r + 1, x + 7], [t.r - 2, x + 17], [t.r - 7, x + 22], [0, x + 22]], 'x', { segments: 56 }), 0, t.y, t.z)
  const room = moved(revolve([[0, x - 3], [t.r - 1, x - 3], [t.r - 1, x + 6], [t.r - 5, x + 15], [0, x + 17]], 'x', { segments: 56 }), 0, t.y, t.z)
  const inner = bore([start, end], r - 3, 4, 32)
  return combine([drill(dome, room, inner), drill(solidPipe([start, end], r, 32), room, inner)])
}
/** Wax element with its plate; the plate and plunger move when it opens. */
export function buildThermostat(which: 'one' | 'two'): { valve: BufferGeometry; spring: BufferGeometry } {
  const t = thermostats[which]
  const x = t.from + 6
  const r = t.r - 1.2
  return {
    valve: moved(revolve([[0, x - 5], [3, x - 5], [5, x - 3.5], [5, x], [r, x], [r, x + 2.5], [7.5, x + 2.5], [6.5, x + 3.5], [6.5, x + 14], [4, x + 16], [0, x + 16]], 'x', { segments: 48, finish: 0.6 }), 0, t.y, t.z),
    spring: moved(spring(r - 4.5, 1.6, 5, t.to - x - 3.5 + 4).applyMatrix4(toX), x + 2.7, t.y, t.z),
  }
}
export const buildPumpPipe = (): BufferGeometry =>
  combine([pipe(pumpPipe, 13.8, 11, 36), ...[[178, 1], [-150, -1]].map(([x]) => moved(revolve([[13.7, -2], [15.2, -2], [15.2, 2], [13.7, 2]], 'x', { segments: 40 }), x! < 0 ? -146 : 176, x! < 0 ? 120 : 205, x! < 0 ? -98 : -112))])

// ------------------------------------------------------------ oil cooler

export const cooler = { x0: -30, x1: 78, y0: 34, y1: 82, back: 0, depth: 26 }
/** Ends of its two pipes at the flywheel end. */
export const coolerPipes: Spot[][] = [
  [[52, 66, 123], [64, 69, 131], [100, 92, 121], [148, 130, 112], [163, 176, 106], [174, 216, 107], [200, 226, 92]],
  [[38, 48, 123], [56, 50, 133], [104, 72, 123], [154, 112, 113], [172, 168, 113], [180, 218, 124], [204, 240, 104]],
]
export function buildOilCooler(seatZ: number): BufferGeometry {
  const plan = [-60, 110, 10, 110] as const
  const { x0, x1, y0, y1, depth } = cooler
  const outline = blend(6, box(x0 + 6, x1 - 4, y0 + 2, y1 - 2, 9), circle(-16, 46, 8), circle(68, 68, 8))
  const plates = Array.from({ length: 6 }, (_, i) => extrude(trace(box(x0 + 9, x1 - 7, y0 + 5, y1 - 5, 9), plan), 'z', seatZ + 7 + i * 3.1, seatZ + 9.4 + i * 3.1, { chamferStart: 0.5, chamferEnd: 0.5 }))
  return combine([
    extrude(withHoles(trace(outline, plan), [circleLoop(-16, 46, 3.4, 28), circleLoop(68, 68, 3.4, 28), circleLoop(4, 57, 5.5, 28), circleLoop(48, 57, 5.5, 28)]), 'z', seatZ + 0.05, seatZ + 5, { chamferEnd: 0.8, finish: 0.4 }),
    extrude(trace(box(x0 + 12, x1 - 10, y0 + 8, y1 - 8, 8), plan), 'z', seatZ + 4.5, seatZ + depth),
    ...plates,
    extrude(trace(box(x0 + 9, x1 - 7, y0 + 5, y1 - 5, 9), plan), 'z', seatZ + depth - 3, seatZ + depth, { chamferEnd: 1.5 }),
  ])
}
export const buildCoolerPipes = (): BufferGeometry => combine(coolerPipes.map((p) => pipe(p, 6.5, 5, 20)))

// ------------------------------------------------------------ hoses

/** Hoses between parts that are modelled. Those to radiator, heater and tank belong to the car. */
export function buildHoses(egrIn: Spot): BufferGeometry {
  const ends = coolerPipes.map((p) => [p[p.length - 2]!, p[p.length - 1]!] as [Spot, Spot])
  const runs: { path: Spot[]; r: number }[] = [
    { path: [mid(ends[0]!, 0.6), ends[0]![1], [209, 225, 66], [206, 224, 40], mid(spigots.oilFeed, 0.5)], r: 7.1 },
    { path: [mid(ends[1]!, 0.6), ends[1]![1], [236, 250, 74], [256, 258, 36], [264, 264, -8], [256, 258, -38], mid(spigots.oilReturn, 0.6)], r: 7.1 },
    { path: [mid(spigots.egrFeed, 0.55), [212, 276, -48], [219, 284, -41], [224, 290, -35], egrIn], r: 7.1 },
  ]
  return combine(runs.flatMap(({ path, r }) => {
    const first = path[0]!
    const last = path[path.length - 1]!
    return [
      pipe(path, r + 3, r, 22),
      aim(clip(r + 3), between(first, path[1]!, 7), path[1]!),
      aim(clip(r + 3), between(last, path[path.length - 2]!, 7), path[path.length - 2]!),
    ]
  }))
}
const mid = ([a, b]: [Spot, Spot], t: number): Spot => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
const between = (a: Spot, b: Spot, distance: number): Spot => {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])
  return mid([a, b], Math.min(0.9, distance / l))
}
