import { BufferGeometry, Matrix4 } from 'three'
import { bolt } from '../../../core/geometry/bolt'
import { bar, blend, box, circle, circleLoop, cut, overlap, trace, withHoles, type Point } from '../../../core/geometry/outline'
import { aim, plug } from '../../../core/geometry/pipe'
import { combine, drill, extrude, moved, revolve, rod, set, tube, weld } from '../../../core/geometry/solid'
import { grooves } from './beltDrive'
import { ancillaryFace, coolantPump, ribbed as V, screws } from './layout'

const toX = new Matrix4().makeRotationZ(-Math.PI / 2)
const [gz, gy] = V.alternator.centre
const [cz, cy] = V.compressor.centre
const x0 = V.x - V.half
const x1 = V.x + V.half

/** Plane in which alternator and compressor are bolted to their bracket. */
const ear = { from: -206, to: -176 }
const plate = { from: -175.9, to: -165 }
/** Bolts as [z, y] in the engine. */
const alternatorBolts: Point[] = [[141, 155.5], [226, 134]]
const compressorBolts: Point[] = [[132, -6], [146, 84]]
const pivot: Point = [147, 121]

/** Alternator around its own axis: two cast end frames with openings, the laminated core between them. */
export function buildAlternator(): BufferGeometry {
  const from = x1 + 3
  const to = -150
  const r = 59
  const openings = (a0: number, a1: number, n: number, near: number, far: number) =>
    Array.from({ length: n }, (_, i) => {
      const a = (i / n) * Math.PI * 2
      const at = (d: number): Point => [d * Math.sin(a), d * Math.cos(a)]
      return extrude(trace(bar(at(near), at(far), 3.1), [-66, 66, -66, 66], 0.8), 'x', a0, a1)
    })
  const frame = (a0: number, a1: number, s: 1 | -1) => {
    const outside = s > 0 ? a0 : a1
    const open = s > 0 ? a1 : a0
    return revolve([[9, outside], [r - 12, outside], [r - 2, outside + s * 7], [r, outside + s * 12], [r, open], [r - 5, open], [r - 5, outside + s * 13], [r - 14, outside + s * 6], [9, outside + s * 6]], 'x', { segments: 80 })
  }
  const side = Array.from({ length: 24 }, (_, i) => {
    const a = (i / 24) * Math.PI * 2
    return [from + 21, to - 20].map((x) => extrude(trace(box(x - 6, x + 6, -2.6, 2.6, 2.5), [-280, -120, -6, 6], 0.7), 'y', r - 9, r + 4).applyMatrix4(new Matrix4().makeRotationX(a)))
  }).flat()
  const core = revolve([[36, from + 31], [r + 0.5, from + 31], [r + 0.5, to - 31], [36, to - 31]], 'x', { segments: 80, finish: 0.7 })
  const ears = alternatorBolts.map(([z, y]): Point => [z - gz, y - gy]).map(([z, y]) => {
    const l = Math.hypot(z, y)
    const shape = overlap(blend(6, circle(z, y, 10), bar([(z / l) * (r - 3), (y / l) * (r - 3)], [z, y], 8)), (u, v) => r - 3 - Math.hypot(u, v))
    return extrude(withHoles(trace(shape, [-160, 120, -140, 140]), [circleLoop(z, y, 4.3, 28)]), 'x', ear.from, ear.to, { chamferStart: 1, chamferEnd: 1, finish: (_, n) => (Math.abs(n.x) > 0.8 ? 1 : 0) })
  })
  return combine([
    drill(frame(from, from + 32, 1), ...openings(from - 4, from + 9, 20, 24, 44), ...side), drill(frame(to - 32, to, -1), ...openings(to - 9, to + 4, 20, 26, 44), ...side),
    core, ...ears, moved(rod('x', 4, to - 1, to + 11, 0.6, 1, 20), 0, 30, -20),
    extrude(trace(box(-22, 22, -46, -14, 6), [-40, 40, -60, 0], 0.7), 'x', to - 0.5, to + 7, { chamferEnd: 1.5 }),
  ])
}
/** Rotor with its claw poles, fan and pulley, seen through the openings. */
export function buildAlternatorRotor(): BufferGeometry {
  const from = x1 + 3
  const to = -150
  const r = V.alternator.radius
  const claws = [0, 1].flatMap((k) =>
    Array.from({ length: 6 }, (_, i) => {
      const a = ((i + k / 2) / 6) * Math.PI * 2
      return extrude(trace(blend(2, bar([-3, 0], [3, 0], 7), bar([-4, 2], [4, 2], 5)), [-16, 16, -12, 12], 0.8), 'x', from + 34 + k * 5, to - 38 + k * 5).translate(0, 26, 0).applyMatrix4(new Matrix4().makeRotationX(a))
    }),
  )
  const blades = Array.from({ length: 11 }, (_, i) => extrude(trace(bar([0, 16], [6, 40], 1), [-4, 12, 8, 46], 0.7), 'x', from + 14, from + 24).applyMatrix4(new Matrix4().makeRotationX((i * 2 * Math.PI) / 11)))
  return combine([
    rod('x', 8.5, x0 - 6, to - 8, 0.8, 1, 40), rod('x', 21, from + 32, to - 32, 1, 0.3, 48),
    revolve([[0, from + 23], [40, from + 23], [40, from + 24.5], [0, from + 24.5]], 'x', { segments: 48, finish: 0.4 }),
    revolve([[8, x0], [r - 7, x0], ...grooves(r, x0, x1), [r - 7, x1], [12, x1], [12, from - 0.5], [8, from - 0.5]], 'x', { segments: 72, finish: 1 }),
    extrude([{ outer: circleLoop(0, 0, 11, 6), holes: [] }], 'x', x0 - 9, x0 + 0.5, { chamferStart: 1, finish: 1 }),
    ...claws, ...blades,
  ])
}

/** Compressor of the air conditioner around its own axis. */
export function buildCompressor(): BufferGeometry {
  const from = x1 + 4
  const ears = compressorBolts.map(([z, y]): Point => [z - cz, y - cy]).map(([z, y]) => {
    const l = Math.hypot(z, y)
    const shape = overlap(blend(7, circle(z, y, 10), bar([(z / l) * 44, (y / l) * 44], [z, y], 8)), (u, v) => 44 - Math.hypot(u, v))
    return extrude(withHoles(trace(shape, [-120, 120, -120, 120]), [circleLoop(z, y, 4.3, 28)]), 'x', ear.from, ear.to, { chamferStart: 1, chamferEnd: 1, finish: (_, n) => (Math.abs(n.x) > 0.8 ? 1 : 0) })
  })
  const ribs = Array.from({ length: 6 }, (_, i) => extrude(trace(box(-188, -142, -3, 3, 2), [-200, -130, -10, 10], 0.7), 'y', 40, 49.5, { chamferEnd: 1 }).applyMatrix4(new Matrix4().makeRotationX(0.5 + (i * Math.PI) / 3)))
  return combine([
    revolve([[9, from], [30, from], [32, from + 3], [34, from + 16], [46, from + 22], [48, from + 24], [48, -196], [46, -194], [46, -140], [48, -138], [48, -122], [44, -116], [0, -116], [0, from + 30], [9, from + 30]], 'x', { segments: 80 }),
    ...ears, ...ribs,
    // Connections of the refrigerant pipes
    ...[-1, 1].map((s) => moved(combine([rod('z', 13, 30, 58, 1, 0.4, 36), rod('z', 7, 57, 60, 0.5, 1, 28)]), -130, s * 16, 0)),
    aim(plug(14, 10, 20), [-150, -40, 20], [-150, -80, 34]),
  ])
}
/** Pulley of the compressor with its drive plate. */
export function buildCompressorPulley(): BufferGeometry {
  const r = V.compressor.radius
  return combine([
    revolve([[36, x0 + 3], [r - 8, x0 + 3], [r - 7, x0], ...grooves(r, x0, x1), [r - 7, x1], [36, x1]], 'x', { segments: 96, finish: (p) => (Math.hypot(p.y, p.z) > r - 4 ? 1 : 0.1) }),
    revolve([[0, x0 - 3], [14, x0 - 3], [16, x0 - 1], [40, x0 - 1], [42, x0 + 3.5], [34, x0 + 3.5], [33, x0 + 1.5], [8, x0 + 1.5], [8, x1 + 10], [0, x1 + 10]], 'x', { segments: 72, finish: 0.6 }),
    ...[0, 1, 2].map((i) => moved(rod('x', 4, x0 - 3, x0, 0.5, 1, 20), 0, 28 * Math.cos((i * 2 * Math.PI) / 3), 28 * Math.sin((i * 2 * Math.PI) / 3))),
  ])
}
export const centres = { alternator: [gz, gy], compressor: [cz, cy] } as const

/** Bracket on the block that carries alternator, compressor and belt tensioner. */
export function buildAncillaryBracket(): BufferGeometry {
  const z = ancillaryFace + 0.05
  const plan = [-210, -70, -30, 130] as const
  const spots: Point[] = screws.ancillary
  const foot = blend(10, ...spots.map(([x, y]) => circle(x, y, 12)), bar(spots[0]!, spots[1]!, 7), bar(spots[2]!, spots[3]!, 7), bar(spots[0]!, spots[3]!, 6), bar(spots[1]!, spots[2]!, 6), bar(spots[0]!, spots[2]!, 6), bar(spots[1]!, spots[3]!, 6))
  const holes = [...alternatorBolts, ...compressorBolts]
  const arms = blend(10, ...holes.map(([u, v]) => circle(u, v, 11)), circle(...pivot, 13), bar([114.5, 0], [114.5, 74], 7), bar([114.5, 64], pivot, 11), bar(pivot, alternatorBolts[0]!, 11), bar([114.5, 0], compressorBolts[0]!, 9), bar([114.5, 74], compressorBolts[1]!, 9), bar(pivot, compressorBolts[1]!, 8), bar([150, 118], [196, 124], 9), bar([196, 124], alternatorBolts[1]!, 9))
  const free = cut(arms, circle(coolantPump.z, coolantPump.y, 46), circle(122, 115, 11), circle(gz, gy, 61.5))
  const upright = extrude(trace(overlap(free, (u) => z - u), [90, 250, -40, 200]), 'x', plate.from, plate.to, { chamferStart: 0.8, chamferEnd: 0.8, finish: (_, n) => (Math.abs(n.x) > 0.8 ? 1 : 0) })
  return drill(
    weld([extrude(trace(foot, plan), 'z', z, z + 10, { chamferEnd: 1, finish: (p, n) => (n.z < -0.8 && p.z < z + 1 ? 1 : 0) }), upright, moved(rod('x', 13, -196, plate.to, 1, (_, n) => (n.x < -0.8 ? 1 : 0), 44), 0, pivot[1], pivot[0])]),
    ...spots.map(([x, y]) => moved(rod('z', 4.5, z - 4, z + 14, 0, 1, 28), x, y, 0)),
    ...spots.map(([x, y]) => moved(rod('z', 9, z + 10, z + 50, 0, 0, 28), x, y, 0)),
    ...holes.map(([u, v]) => moved(rod('x', 4.05, plate.from - 4, plate.to + 4, 0, 1, 28), 0, v, u)),
    moved(rod('x', 4.55, -200, plate.to - 2, 0, 1, 28), 0, pivot[1], pivot[0]),
  )
}
export const buildAncillaryBracketBolts = (): BufferGeometry => {
  const one = bolt({ thread: 8, length: 22, head: 13, headHeight: 7, flange: 17 }).applyMatrix4(new Matrix4().makeRotationX(-Math.PI / 2))
  return set(screws.ancillary.map(([x, y]) => moved(one, x, y, ancillaryFace + 10.1)))
}
const mounting = (list: readonly Point[]): BufferGeometry => {
  const one = bolt({ thread: 8, length: 42, head: 13, headHeight: 7, flange: 17 }).applyMatrix4(toX)
  return set(list.map(([z, y]) => moved(one, ear.from - 0.05, y, z)))
}
export const buildAlternatorBolts = (): BufferGeometry => mounting(alternatorBolts)
export const buildCompressorBolts = (): BufferGeometry => mounting(compressorBolts)

/** Ribbed belt: a flat back with six ribs on the inside. */
export function buildRibbedBelt(): BufferGeometry {
  const ribs = 6
  const pitch = (V.half * 2 - 3.2) / ribs
  const band = (outer: number, inner: number, from: number, to: number) =>
    extrude([{ outer: V.path.loop(outer, 5), holes: [V.path.loop(inner, 5)] }], 'x', from, to)
  const left = x0 + 1.6
  return combine([
    band(1.5, -1.4, left + 0.2, left + ribs * pitch - 0.2),
    ...Array.from({ length: ribs }, (_, i) => band(-1.3, -2.9, left + (i + 0.3) * pitch, left + (i + 0.7) * pitch)),
  ])
}
/** Sprung arm with its roller. */
export function buildRibbedTensioner(): { arm: BufferGeometry; roller: BufferGeometry; bolt: BufferGeometry } {
  const [z, y] = V.roller.centre
  const arm = combine([
    moved(tube('x', 5.1, 15.5, -206, -196.05, 1, 0, 56), 0, pivot[1], pivot[0]),
    extrude(withHoles(trace(blend(8, circle(pivot[0], pivot[1], 15), bar(pivot, [z, y], 9), circle(z, y, 12)), [60, 170, 90, 210]), [circleLoop(pivot[0], pivot[1], 5.1, 32), circleLoop(z, y, 4.6, 28)]), 'x', x0 - 9, x0 - 2, { chamferStart: 1, chamferEnd: 1 }),
    moved(tube('x', 5.1, 13, x0 - 3, -205, 0, 0, 40), 0, pivot[1], pivot[0]),
    moved(tube('x', 4.6, 9, x0 - 3, V.x + 9, 0.5, 1, 32), 0, y, z),
  ])
  const r = V.roller.radius
  const roller = revolve([[9.1, V.x - 8], [14, V.x - 8], [16, V.x - 4], [r - 4, V.x - 4], [r - 4, x0], [r, x0 + 1], [r, x1 - 1], [r - 4, x1], [r - 4, V.x - 1], [16, V.x - 1], [14, V.x + 8], [9.1, V.x + 8]], 'x', { segments: 72 })
  return { arm, roller, bolt: moved(bolt({ thread: 9, length: 96, head: 13, headHeight: 8, flange: 20 }).applyMatrix4(toX), x0 - 9.05, pivot[1], pivot[0]) }
}
