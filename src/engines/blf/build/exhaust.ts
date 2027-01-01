import { BufferGeometry, Matrix4 } from 'three'
import { bolt } from '../../../core/geometry/bolt'
import { bar, blend, box, circle, circleLoop, trace, withHoles, type Point } from '../../../core/geometry/outline'
import { aim, bore, pipe, plug, solidPipe, type Spot } from '../../../core/geometry/pipe'
import { combine, drill, extrude, moved, revolve, rod, tube } from '../../../core/geometry/solid'
import { ports } from './head'
import { layout as L, screws, top } from './layout'
import { egrInlet } from './intake'

const bores = L.cylinders.map((c) => L.cylinderX(c))
const E = ports.exhaust
const near = E.z + 0.05
const wide = [-210, 210, 200, 310] as const
export const collector = { x: 118, y: 178, z: 183 }
const runner = (b: number, i: number): Spot[] => {
  const k = collector
  const a = [[-15, -15], [-15, 15], [15, -15], [15, 15]][[0, 1, 3, 2][i]!]!
  return [[b, E.y, near + 3], [b, E.y, near + 10], [b, E.y + 1, near + 26], [b + (k.x - b) * 0.25, E.y - 4, near + 52], [b + (k.x - b) * 0.72, E.y - 22, k.z - 18 + a[1]! * 0.7], [k.x + a[0]!, k.y + 26, k.z + a[1]!], [k.x + a[0]! * 0.9, k.y + 4, k.z + a[1]! * 0.9]]
}
const studs: Point[] = screws.exhaust

export function buildExhaustManifold(): BufferGeometry {
  const half = E.half
  const shape = blend(7, ...bores.map((b) => bar([b - half, E.y], [b + half, E.y], E.r + 7)), ...studs.map(([x, y]) => circle(x, y, 8)), bar([bores[0]!, E.y], [bores[3]!, E.y], 5))
  const k = collector
  const solids = [
    extrude(withHoles(trace(shape, wide), studs.map(([x, y]) => circleLoop(x, y, 4, 28))), 'z', near, near + 10, { chamferEnd: 1, finish: (p, n) => (n.z < -0.8 && p.z < near + 1 ? 1 : 0) }),
    ...bores.map((b, i) => solidPipe(runner(b, i), (t) => (t < 0.1 ? 21 - t * 28 : 18), 24)),
    extrude(withHoles(trace(blend(5, box(k.x - 38, k.x + 38, k.z - 38, k.z + 38, 8)), [-40, 160, 110, 240]), [-1, 1].flatMap((a) => [-1, 1].map((c) => circleLoop(k.x + a * 31, k.z + c * 31, 4.2, 28)))), 'y', k.y, k.y + 10, { chamferEnd: 1, finish: (p, n) => (n.y < -0.8 && p.y < k.y + 1 ? 1 : 0) }),
  ]
  const tools = [
    ...bores.map((b, i) => bore(runner(b, i), 14, 8, 24)),
    ...bores.map((b) => extrude(trace(bar([b - half, E.y], [b + half, E.y], E.r), wide), 'z', near - 4, near + 14)),
  ]
  return combine(solids.map((g) => drill(g, ...tools)))
}
export function buildManifoldNuts(): BufferGeometry {
  const one = bolt({ thread: 6.5, length: 22, head: 10.5, headHeight: 8, flange: 14.5 }).applyMatrix4(new Matrix4().makeRotationX(-Math.PI / 2))
  return combine(studs.map(([x, y]) => moved(one, x, y, near + 10.05)))
}
/** Starter catalyst under the manifold, with its ceramic core and the first bend of the pipe. */
export const catalyst = { top: collector.y - 0.05, core: [44, 128] as const }
export const probeG39: [Spot, Spot] = [[collector.x, 148, collector.z + 22], [collector.x, 151, collector.z + 66]]
export function buildCatalyst(): { shell: BufferGeometry; core: BufferGeometry } {
  const k = collector
  const t = catalyst.top
  const [low, high] = catalyst.core
  const flange = extrude(withHoles(trace(blend(5, box(k.x - 38, k.x + 38, k.z - 38, k.z + 38, 8)), [-40, 160, 110, 240]), [circleLoop(k.x, k.z, 29, 56), ...[-1, 1].flatMap((a) => [-1, 1].map((c) => circleLoop(k.x + a * 31, k.z + c * 31, 4.2, 28)))]), 'y', t - 9, t, { chamferStart: 1, finish: 0.5 })
  const can = moved(revolve([[29, t - 1], [31, t - 1], [31, t - 16], [46, high + 8], [51, high], [51, low], [46, low - 9], [27, low - 22], [25, low - 26], [23, low - 26], [25, low - 21], [44.5, low - 7.5], [49.2, low + 0.5], [49.2, high - 0.5], [44.5, high + 6.5], [29, t - 17]], 'y', { segments: 72 }), k.x, 0, k.z)
  const end: Spot[] = [[k.x, low - 24, k.z], [k.x, low - 40, k.z], [k.x + 16, low - 58, k.z - 2], [k.x + 50, low - 64, k.z - 4]]
  const outlet = pipe(end, 25, 23, 40)
  const rim = moved(tube('x', 23.2, 36, k.x + 50, k.x + 58, 1, 0.6, 56), 0, low - 64, k.z - 4)
  const boss = solidPipe([probeG39[0], [collector.x, 149, collector.z + 37]], 12.5, 30)
  const tools = [
    bore([probeG39[0], [collector.x, 149, collector.z + 37]], 8.05, 6, 28),
    moved(revolve([[0, t + 4], [29, t + 4], [29, t - 17], [44.5, high + 6.5], [0, high + 6.5]], 'y', { segments: 72 }), k.x, 0, k.z),
  ]
  const core = moved(revolve([[0, low + 2], [48.8, low + 2], [48.8, high - 2], [0, high - 2]], 'y', { segments: 72 }), k.x, 0, k.z)
  return { shell: combine([flange, drill(can, tools[0]!), outlet, rim, drill(boss, ...tools)]), core }
}
export function buildCatalystBolts(): BufferGeometry {
  const one = bolt({ thread: 8, length: 24, head: 12, headHeight: 8, flange: 16 })
  return combine([-1, 1].flatMap((a) => [-1, 1].map((c) => moved(one, collector.x + a * 31, catalyst.top - 9.05, collector.z + c * 31))))
}
/** Lambda probe G39 in the neck of the catalyst. */
export function buildG39(): BufferGeometry {
  const [from, to] = probeG39
  return aim(combine([
    revolve([[0, -12], [4, -12], [5, -11], [5, 4], [8, 4], [8, 17], [0, 17]], 'y', { segments: 32, finish: 0.5 }),
    extrude([{ outer: circleLoop(0, 0, 12.7, 6), holes: [] }], 'y', 16.9, 25, { chamferStart: 0.8, chamferEnd: 0.8, finish: 1 }),
    revolve([[0, 24.9], [8, 24.9], [8, 62], [6, 65], [4, 66], [4, 74], [0, 74]], 'y', { segments: 32, finish: 1 }),
  ]), from, to)
}

// ------------------------------------------------------------ exhaust gas recirculation

const ex = 226
const ez = -36
export const egrCoolantIn: Spot = [ex - 2, 298, ez + 2]
export const egrIn: Spot[] = [[top.rear + 1, 251, 62], [190, 251, 62], [197, 251, 62], [216, 258, 58], [227, 276, 44], [230, 312, 20], [ex + 4, 332, ez + 44], [ex + 4, 334, ez + 36], [ex + 4, 334, ez + 29.9]]
export const egrOut: Spot[] = [[ex - 2, 346, ez - 29.9], [ex - 2, 346, ez - 36], [ex - 2, 345, ez - 46], [ex - 6, 336, -106], [214, 308, -128], [204, 274, -134], [egrInlet[1][0], egrInlet[1][1], -144], [egrInlet[1][0], egrInlet[1][1], -150], [egrInlet[1][0], egrInlet[1][1], egrInlet[1][2] + 0.3]]
/** Faces of the valve where the two pipes end. */
const egrEnds: [Spot, Spot] = [[ex + 4, 334, ez + 29], [ex - 2, 346, ez - 29]]
export function buildEgrValve(): BufferGeometry {
  const face = [-120, 40, 290, 420] as const
  const back = top.rear + 1.1
  const solids = [
    extrude(withHoles(trace(blend(8, circle(-top.camZ, top.camY, 24), circle(-84, 330, 8), circle(-8, 331, 8), circle(ez, 350, 22)), face), [[-84, 330], [-8, 331]].map(([z, y]) => circleLoop(z!, y!, 3.4, 28))), 'x', back, back + 8, { chamferStart: 1, chamferEnd: 1 }),
    ...[[-84, 330], [-8, 331]].map(([z, y]) => moved(tube('x', 3.4, 7, 174.1, back + 1, 0.5, 0, 28), 0, y!, z!)),
    extrude(trace(blend(6, box(back + 6, ex, ez - 15, ez + 15, 5), circle(ex, ez, 26)), [170, 270, -80, 10]), 'y', 318, 378, { chamferStart: 2, chamferEnd: 1 }),
    moved(rod('y', 26, 300, 380, 4, 0, 56), ex, 0, ez),
    solidPipe([egrEnds[0], [ex + 4, 334, ez + 14]], 12, 28),
    solidPipe([egrEnds[1], [ex - 2, 346, ez - 14]], 12, 28),
    solidPipe([[ex - 2, 304, ez + 2], [ex - 2, 289, ez + 2]], 7, 20),
    solidPipe([[ex + 20, 312, ez - 6], [ex + 40, 312, ez - 10]], 6.5, 20),
  ]
  const tools = [
    moved(rod('y', 11, 322, 372, 0, 0, 40), ex, 0, ez),
    bore([egrEnds[0], [ex + 3, 335, ez + 4]], 8, 3, 28),
    bore([egrEnds[1], [ex - 2, 346, ez - 4]], 8, 3, 28),
    bore([[ex + 30, 312, ez - 8], [ex + 40, 312, ez - 10]], 4.6, 3, 20),
  ]
  return combine(solids.map((g) => drill(g, ...tools)))
}
/** Valve plate and stem inside. */
export const buildEgrPlunger = (): BufferGeometry => moved(revolve([[0, 338], [10.6, 338], [10.6, 341], [2.5, 343], [2.5, 371], [0, 371]], 'y', { segments: 36, finish: 1 }), ex, 0, ez)
/** Drive with the position sensor G212 and its plug. */
export function buildG212(): BufferGeometry {
  return combine([
    extrude(trace(blend(8, circle(ex, ez, 27), box(ex - 32, ex, ez - 17, ez + 17, 8)), [170, 270, -80, 10]), 'y', 380.1, 398, { chamferStart: 1, chamferEnd: 2 }),
    moved(rod('y', 15, 397, 410, 2, 0, 44), ex + 4, 0, ez),
    aim(plug(13, 24, 22), [ex - 30, 389, ez], [ex - 60, 389, ez]),
  ])
}
export function buildEgrPipe(): BufferGeometry {
  // Folds that let the pipe bend
  const folds = (path: Spot[], from: number, to: number) => {
    const n = 9
    return Array.from({ length: n }, (_, i) => {
      const t = from + ((to - from) * i) / (n - 1)
      const k = Math.min(path.length - 2, Math.floor(t * (path.length - 1)))
      const u = t * (path.length - 1) - k
      const a = path[k]!
      const b = path[k + 1]!
      const at: Spot = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]
      return aim(revolve([[9, -1.3], [12.6, -0.5], [12.6, 0.5], [9, 1.3]], 'y', { segments: 28 }), at, [at[0] + b[0] - a[0], at[1] + b[1] - a[1], at[2] + b[2] - a[2]])
    })
  }
  const flange = extrude(withHoles(trace(blend(5, circle(62, 251, 13), circle(46, 242, 6), circle(77, 261, 6)), [20, 100, 220, 280], 0.8), [circleLoop(62, 251, 8.2, 32)]), 'x', top.rear + 0.05, top.rear + 7, { chamferEnd: 1, finish: 0.5 })
  return combine([flange, pipe(egrIn, 10, 8.2, 26, 0.5), ...folds(egrIn, 0.62, 0.84), pipe(egrOut, 10, 8.2, 26, 0.5), ...folds(egrOut, 0.35, 0.62)])
}
