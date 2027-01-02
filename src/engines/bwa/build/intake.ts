import { BufferGeometry, Matrix4 } from 'three'
import { bolt } from '../../../core/geometry/bolt'
import { bar, blend, box, circle, cut, grow, join, overlap, polygon, trace, type Outline, type Point } from '../../../core/geometry/outline'
import { aim, bore, clip, pipe, plug, solidPipe, type Spot } from '../../../core/geometry/pipe'
import { combine, drill, extrude, moved, revolve, rod, set, tube, weld } from '../../../core/geometry/solid'
import { layout as L, ports as P } from './layout'
import { coverStuds, intakeScrews } from './places'
import { airHose, flapAt, plenum as N, runner, throttle as T } from './routes'

const bores = L.cylinders.map((c) => L.cylinderX(c))
const p = P.ports.intake
const frame = P.frame(1)
const plan = [-210, 210, 10, 110] as const
/** The gasket lies between the head and the flange */
const near = 6.05
const duct = (b: number, r: number) => bar([b - p.half, p.up], [b + p.half, p.up], r)

// ------------------------------------------------------------ manifold, one plastic casting
export const sensorPort = { x: N.from, y: N.y + 6, z: N.z }
const foot = T.top
export function manifold(): BufferGeometry {
  const shape = blend(7, ...bores.map((b) => duct(b, p.r + 6)), ...intakeScrews.map(([x, u]) => circle(x, u, 8)), bar([bores[0]! - 20, p.up], [bores[3]! + 20, p.up], 6))
  const ribs = bores.flatMap((b) => [-1, 1].map((k) => solidPipe(runner(b).slice(1, 5).map(([x, y, z]): Spot => [x + k * 9, y + 1.6, z]), 13.5, 20)))
  const hoops = [-140, -100, -60, 20, 60, 100, 130].map((x) => moved(rod('x', N.r + 3, x - 1.6, x + 1.6, 1, 0, 56), 0, N.y, N.z))
  return drill(weld([
    extrude(trace(shape, plan), 'z', near, near + 10, { chamferEnd: 1, finish: (q, n) => (n.z < -0.8 && q.z < near + 1 ? 1 : 0) }).applyMatrix4(frame),
    ...bores.map((b) => extrude(trace(duct(b, p.r + 3.6), plan), 'z', near + 8, 30).applyMatrix4(frame)),
    ...bores.map((b) => solidPipe(runner(b), (t) => 20.5 - Math.min(1, t * 5) * 2.5, 28)), ...ribs, ...hoops,
    moved(rod('x', N.r, N.from, N.to, 5, 0, 64), 0, N.y, N.z),
    moved(rod('y', T.r + 5, foot, N.y, 0, 0, 56), T.x, 0, T.z),
    extrude(trace(box(T.x - 36, T.x + 36, T.z - 36, T.z + 36, 9), [-80, 40, 150, 260]), 'y', foot, foot + 9, { finish: (_, n) => (n.y < -0.8 ? 1 : 0) }),
    // Bearing of the flap shaft along the flange
    moved(rod('x', 6.5, -172, 170, 0.6, 0, 32), 0, flapAt.up, flapAt.out).applyMatrix4(frame),
    moved(rod('x', 13, sensorPort.x - 4, sensorPort.x + 8, 0.8, 0, 40), 0, sensorPort.y, sensorPort.z),
  ]),
  ...bores.map((b) => extrude(trace(duct(b, p.r), plan), 'z', 0, 31).applyMatrix4(frame)),
  ...bores.map((b) => bore(runner(b), 14.8, 4, 26)),
  moved(rod('x', N.r - 3.6, N.from + 4, N.to - 4, 3, 0, 60), 0, N.y, N.z),
  moved(rod('y', T.r, foot - 5, N.y, 0, 0, 56), T.x, 0, T.z),
  moved(rod('x', 3.05, -190, 190, 0, 1, 24), 0, flapAt.up, flapAt.out).applyMatrix4(frame),
  moved(rod('x', 8.05, sensorPort.x - 10, sensorPort.x + 10, 0, 1, 32), 0, sensorPort.y, sensorPort.z),
  ...intakeScrews.map(([x, u]) => moved(revolve([[0, 0], [3.4, 0], [3.4, near + 10], [7.5, near + 10], [7.5, 90], [0, 90]], 'z', { segments: 28, finish: 1 }), x, u, 0).applyMatrix4(frame)),
  ...corners.map(([a, c]) => moved(rod('y', 2.9, foot - 4, foot + 12, 0, 1, 20), a, 0, c)))
}
const corners: Point[] = [-1, 1].flatMap((a) => [-1, 1].map((c): Point => [T.x + a * 29, T.z + c * 29]))
export const manifoldGasket = () => extrude(trace(cut(blend(6, ...bores.map((b) => duct(b, p.r + 5))), ...bores.map((b) => duct(b, p.r + 0.5))), plan), 'z', 5.05, 6, { finish: 0 }).applyMatrix4(frame)
export const manifoldScrews = () => set(intakeScrews.map(([x, u]) => moved(bolt({ thread: 6, length: 29, head: 8, headHeight: 5.5, flange: 13 }).applyMatrix4(new Matrix4().makeRotationX(-Math.PI / 2)), x, u, near + 10.05).applyMatrix4(frame)))
/** Four flaps on one shaft. Drawn around the shaft, open. */
export const flaps = () => combine([
  ...bores.map((b) => extrude(trace(box(b - p.half - p.r + 1.4, b + p.half + p.r - 1.4, -8.8, 8.8, 8), [-200, 200, -20, 20], 0.8), 'y', -0.9, 0.9, { chamferStart: 0.4, chamferEnd: 0.4 })),
  rod('x', 3, -184, 186, 0.4, 1, 24),
])
/** Motor V157 that turns the flaps, and the position sender G336 on the other end. */
const end = (g: BufferGeometry) => moved(g, 0, flapAt.up, flapAt.out).applyMatrix4(frame)
export const flapMotor = () => end(combine([
  moved(tube('x', 3.1, 8.5, 170.1, 181, 0.6, 0, 40), 0, 0, 0),
  extrude(trace(blend(5, circle(0, 0, 8.5), box(-7, 44, -13, 13, 6)), [-30, 60, -30, 30], 0.7), 'x', 181.05, 203, { chamferStart: 1, chamferEnd: 1.5 }),
  aim(plug(14, 10, 16), [192, 0, 43], [192, 0, 90]),
].map((g, i) => (i === 1 ? drill(g, rod('x', 3.1, 170, 188, 0, 1, 24)) : g))))
export const g336 = () => end(combine([
  drill(revolve([[0, -188], [8, -188], [9, -186], [9, -173], [8, -172.05], [0, -172.05]], 'x', { segments: 44 }), rod('x', 3.1, -186, -160, 0, 1, 24)),
  aim(plug(10, 9, 15), [-180, 6, 8], [-180, 20, 40]),
]))
/** Sender for pressure and temperature of the charge air. */
export const g42 = () => {
  const x = sensorPort.x - 4.05
  return combine([
    moved(revolve([[0, x - 12], [9, x - 12], [11, x - 10], [11, x], [7.9, x], [7.9, x + 9], [4, x + 10], [4, x + 22], [0, x + 22]], 'x', { segments: 40 }), 0, sensorPort.y, sensorPort.z),
    aim(plug(10, 15, 18), [x - 7, sensorPort.y - 9, sensorPort.z], [x - 7, sensorPort.y - 40, sensorPort.z]),
  ])
}

// ------------------------------------------------------------ throttle J338, below the plenum
const low = foot - 52
export function throttleBody(): BufferGeometry {
  const area = [-90, 90, 140, 270] as const
  return drill(weld([
    extrude(trace(box(T.x - 35, T.x + 35, T.z - 35, T.z + 35, 8), area), 'y', foot - 9, foot - 0.05, { chamferStart: 1, finish: (_, n) => (n.y > 0.8 ? 1 : 0) }),
    moved(rod('y', T.r + 4.5, low, foot - 2, 1, (_, n) => (n.y < -0.8 ? 1 : 0), 64), T.x, 0, T.z),
    moved(rod('y', T.r + 7.5, low, low + 6, 1, 0.5, 64), T.x, 0, T.z),
    extrude(trace(blend(5, box(T.x + 24, T.x + 66, T.z - 24, T.z + 24, 9), circle(T.x, T.z, T.r + 4)), area), 'y', foot - 44, foot - 15, { chamferStart: 1.5, chamferEnd: 1.5 }),
    moved(rod('z', 8, T.z - 38, T.z + 34, 1, 0, 36), T.x, foot - 28, 0),
  ]),
  moved(rod('y', T.r, low - 5, foot + 5, 0, 2, 72), T.x, 0, T.z), moved(rod('z', 4.2, T.z - 33, T.z + 32, 0, 1, 40), T.x, foot - 28, 0),
  ...corners.map(([a, c]) => moved(rod('y', 3, foot - 20, foot + 5, 0, 1, 24), a, 0, c)))
}
export const throttleLid = () => combine([
  extrude(trace(box(T.x + 39, T.x + 64, T.z - 22, T.z + 22, 8), [-90, 90, 140, 270]), 'y', foot - 52, foot - 44.05, { chamferStart: 2 }),
  aim(plug(20, 11, 18), [T.x + 66.1, foot - 30, T.z], [T.x + 100, foot - 30, T.z]),
])
export const throttlePlate = () => combine([revolve([[0, -1], [T.r - 0.35, -1], [T.r - 0.2, 0], [T.r - 0.35, 1], [0, 1]], 'y', { segments: 72, finish: 1 }), rod('z', 4, -31, 31, 0.4, 1, 24)])
export const throttleShaft = { x: T.x, y: foot - 28, z: T.z }
export const throttleScrews = () => set(corners.map(([a, c]) => moved(bolt({ thread: 5.6, length: 20, head: 8, headHeight: 5, flange: 11 }), a, foot - 9.05, c)))
/** End of the charge air pipe, which comes from the intercooler at the front of the car. */
export const chargePipe = () => {
  const path: Spot[] = [[T.x, low + 1, T.z], [T.x, low - 24, T.z], [T.x - 4, low - 48, T.z + 10], [T.x - 10, low - 64, T.z + 34]]
  return combine([pipe([[T.x, low - 0.05, T.z], ...path.slice(1)], 33, 29.5, 40), ...[-8].map((d) => moved(tube('y', 33.05, 35, low + d - 7, low + d, 0.5, 0.5, 48), T.x, 0, T.z))])
}

// ------------------------------------------------------------ engine cover, which is also the air filter housing
const lid = { low: 441, high: 487 }
const area = [-260, 180, -170, 180] as const
const edge: Outline = blend(22, box(-206, 117, -118, 128, 34), box(-180, 100, -126, 136, 34))
const filterRoom = box(-150, 84, -60, 78, 10)
const [hx, , hz] = airHose[4]!
const outlet = circle(hx, hz, 31)
export function coverBase(): BufferGeometry {
  const y = lid.low
  return drill(weld([
    extrude(trace(grow(edge, -7), area), 'y', y, y + 3, { chamferStart: 0.6 }),
    extrude(trace(cut(grow(filterRoom, 3), filterRoom), area), 'y', y + 2, y + 26, { chamferEnd: 0.6 }),
    extrude(trace(cut(outlet, grow(outlet, -4)), area), 'y', y + 0.5, y + 24),
    extrude(trace(cut(grow(box(-148, -88, -108, -64, 8), 3), box(-148, -88, -108, -64, 8)), area), 'y', y + 2, y + 24),
    extrude(trace(join(...[-160, -110, -60, -10, 40, 90].map((x) => box(x - 1, x + 1, -96, 108)), ...[-70, -20, 30, 80].map((z) => box(-184, 98, z - 1, z + 1))), area), 'y', y - 5, y + 0.5),
    // Cold air comes in at the front
    extrude(trace(cut(box(90, 109, -40, 60, 8), box(94, 116, -36, 56, 6)), area), 'y', y + 2, y + 26),
  ]),
  moved(rod('y', 27, y - 20, y + 60, 0, 0, 56), hx, 0, hz),
  extrude(trace(box(-140, -96, -80, -40, 4), area), 'y', y + 6, y + 30),
  extrude(trace(box(70, 112, -20, 40, 4), area), 'y', y + 8, y + 30),
  ...coverStuds.map(([x, z]) => moved(rod('y', 5.2, y - 10, y + 10, 0, 0, 24), x, 0, z)))
}
/** Plain cover without any badge. */
export function cover(): BufferGeometry {
  const shell = (by: number, from: number, to: number, chamfer: number) => extrude(trace(grow(edge, by), area), 'y', from, to, { chamferEnd: chamfer })
  const panel = overlap(polygon([[-196, 2], [107, 2], [107, 60], [-196, 60]], 10), grow(edge, -14))
  const lines = [-44, -30, -16, 78, 92, 106].map((z) => extrude(trace(box(-180, 94, z - 1.6, z + 1.6, 1.5), area), 'y', lid.high - 1.8, lid.high + 10))
  return combine([drill(shell(0, lid.low - 10, lid.high, 14), shell(-3.4, lid.low - 30, lid.high - 3.4, 12.5), ...lines, moved(rod('y', 38, lid.low - 40, lid.low + 38, 0, 0, 64), hx, 0, hz)), extrude(trace(panel, area), 'y', lid.high - 2.6, lid.high + 3, { chamferEnd: 2.2, finish: 1 })])
}
export function airFilter(): BufferGeometry {
  const [x0, x1] = [-146, 80]
  const count = 50
  const loop: Point[] = Array.from({ length: count + 1 }, (_, i): Point => [x0 + 7 + ((x1 - x0 - 14) * i) / count, i % 2 ? 19 : 2])
  return moved(combine([
    extrude([{ outer: [...loop, ...loop.map(([x, y]): Point => [x, y + 1.2]).reverse()], holes: [] }], 'z', -51, 69),
    extrude(trace(cut(box(x0 + 0.4, x1 - 0.4, -56, 74, 6), box(x0 + 6, x1 - 6, -51.5, 69.5, 3)), area), 'y', 0, 21, { chamferEnd: 1, chamferStart: 1 }),
  ]), 0, lid.low + 3.1, 0)
}
/** Studs with rubber mounts that carry the cover. */
export const coverMounts = (from: number) => set(coverStuds.map(([x, z]) => moved(combine([
  revolve([[0, from], [6, from], [6, from + 7], [3.2, from + 8], [3.2, lid.low - 14], [5, lid.low - 11], [5, lid.low + 7], [4, lid.low + 8], [0, lid.low + 8]], 'y', { segments: 24, finish: 1 }),
  revolve([[5.05, lid.low - 13], [11, lid.low - 13], [12, lid.low - 11], [12, lid.low - 5.2], [5.05, lid.low - 5.2]], 'y', { segments: 32 }),
]), x, 0, z)))
export const airHoseClip = () => aim(clip(30.5), airHose[3]!, airHose[4]!)
