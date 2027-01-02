import { BufferGeometry, Matrix4 } from 'three'
import { bolt } from '../../../core/geometry/bolt'
import { bar, blend, box, circle, circleLoop, trace, withHoles, type Point } from '../../../core/geometry/outline'
import { aim, bore, pipe, plug, solidPipe, type Spot } from '../../../core/geometry/pipe'
import { combine, drill, extrude, moved, revolve, rod, set, sweep, tube } from '../../../core/geometry/solid'
import { Vector3 } from 'three'
import { pumpLugs } from './intake'
import { joint, screws } from './layout'
import { airDrop, airGallery as A, airHose, airPump as V, catalyst, collector as k, combiValve as Q, exhaustRunner, exhaustX, frontPipe, intakeJoint, probeG130, probeG39 } from './outerLayout'

const E = joint.exhaust
const near = E.z - 0.05
const wide = [-210, 210, 200, 320] as const
const under = [-60, 100, -230, -110] as const
const studs: Point[] = screws.exhaust
const corners = [-1, 1].flatMap((a) => [-1, 1].map((c): Point => [k.x + a * 31, k.z + c * 31]))
const flangeShape = blend(5, box(k.x - 38, k.x + 38, k.z - 38, k.z + 38, 8))
/** Screws of the heat shield, as [x, z] on top of the gallery. */
const shieldScrews: Point[] = [[-108, A.z], [110, A.z]]
const shieldSeat = A.y + 15

export function buildExhaustManifold(): BufferGeometry {
  const pads = exhaustX.map((x, i) => {
    const own = studs.slice(i * 2, i * 2 + 2)
    return extrude(withHoles(trace(blend(7, circle(x, E.y, E.r + 7), ...own.flatMap(([a, b]) => [circle(a, b, 8), bar([x, E.y], [a, b], 5)])), wide), own.map(([a, b]) => circleLoop(a, b, 4, 28))), 'z', near - 10, near, { chamferStart: 1, finish: (p, n) => (n.z > 0.8 && p.z > near - 1 ? 1 : 0) })
  })
  const solids = [
    ...pads,
    ...exhaustX.map((x, i) => solidPipe(exhaustRunner(x, i), 17.5, 24)),
    extrude(withHoles(trace(flangeShape, under), corners.map(([x, z]) => circleLoop(x, z, 4.2, 28))), 'y', k.y, k.y + 10, { chamferEnd: 1, finish: (p, n) => (n.y < -0.8 && p.y < k.y + 1 ? 1 : 0) }),
    // Gallery for the secondary air, cast on above the runners
    moved(rod('x', 9, A.from, A.to, 1, 0, 32), 0, A.y, A.z),
    ...exhaustX.map((x) => solidPipe(airDrop(x), 8, 24)),
    extrude(trace(blend(5, circle(A.z, A.y, 14), ...valveScrews.map(([z, y]) => circle(z, y, 7))), [-160, -70, 260, 330], 0.8), 'x', A.to - 8, A.to, { chamferStart: 1, finish: (_, n) => (n.x > 0.8 ? 1 : 0) }),
    ...shieldScrews.map(([x, z]) => moved(rod('y', 7, A.y, shieldSeat, 0.6, (_, n) => (n.y > 0.8 ? 1 : 0), 28), x, 0, z)),
  ]
  const tools = [
    ...exhaustX.map((x, i) => bore(exhaustRunner(x, i), E.r, 8, 24)),
    moved(rod('x', 6, A.from + 4, A.to + 4, 0, 0, 28), 0, A.y, A.z),
    ...exhaustX.map((x) => bore(airDrop(x), 4.5, 0, 20)),
    ...valveScrews.map(([z, y]) => moved(rod('x', 2.55, A.to - 20, A.to + 4, 0, 1, 20), 0, y, z)),
    ...shieldScrews.map(([x, z]) => moved(rod('y', 2.55, shieldSeat - 8, shieldSeat + 4, 0, 1, 20), x, 0, z)),
  ]
  return combine(solids.map((g) => drill(g, ...tools)))
}
const valveScrews: Point[] = [[A.z - 20, A.y], [A.z + 20, A.y]]
export function buildManifoldNuts(): BufferGeometry {
  const one = bolt({ thread: 7, length: 28, head: 10.5, headHeight: 8, flange: 14.5 }).applyMatrix4(new Matrix4().makeRotationX(Math.PI / 2))
  return set(studs.map(([x, y]) => moved(one, x, y, near - 10.05)))
}
/** Sheet over the manifold that keeps its heat away from the car. */
export function buildHeatShield(): BufferGeometry {
  const line = [[-99, shieldSeat], [-128, shieldSeat], [-160, A.y + 4], [-196, 262], [-214, 222], [-218, 190]] as const
  const y = shieldSeat + 0.75
  const shape = blend(1, ...line.slice(1).map((b, i) => bar([line[i]![0], line[i]![1] + 0.75], [b[0], b[1] + 0.75], 0.7)))
  const sheet = extrude(trace(shape, [-230, -90, 180, 325], 0.5, 0.02), 'x', -166, 158, { finish: 0.5 })
  const beads = [-60, 0, 60].map((x) => sweep(line.slice(1, 5).map(([z, h]) => new Vector3(x, h + 1.4, z)), 1.6, 12, 0.5))
  return combine([drill(sheet, ...shieldScrews.map(([x, z]) => moved(rod('y', 3.2, y - 8, y + 8, 0, 1, 24), x, 0, z))), ...beads])
}
export const buildHeatShieldBolts = (): BufferGeometry => {
  const one = bolt({ thread: 5, length: 9, head: 8, headHeight: 5, flange: 14 }).applyMatrix4(new Matrix4().makeRotationX(Math.PI))
  return set(shieldScrews.map(([x, z]) => moved(one, x, shieldSeat + 1.55, z)))
}

// ------------------------------------------------------------ front pipe with the catalyst

export function buildFrontPipe(): { shell: BufferGeometry; core: BufferGeometry } {
  const t = catalyst.top
  const [low, high] = catalyst.core
  const flange = extrude(withHoles(trace(flangeShape, under), [circleLoop(k.x, k.z, 29, 56), ...corners.map(([x, z]) => circleLoop(x, z, 4.2, 28))]), 'y', t - 9, t, { chamferStart: 1, finish: 0.5 })
  const can = moved(revolve([[29, t - 1], [31, t - 1], [31, t - 22], [46, high + 10], [51, high], [51, low], [46, low - 9], [27, low - 22], [25, low - 26], [23, low - 26], [25, low - 21], [44.5, low - 7.5], [49.2, low + 0.5], [49.2, high - 0.5], [44.5, high + 8.5], [29, t - 23]], 'y', { segments: 72 }), k.x, 0, k.z)
  const boss = (p: readonly [Spot, Spot], from: number, to: number) => {
    const d = new Vector3(...p[1]).sub(new Vector3(...p[0])).normalize()
    const at = (s: number): Spot => [p[0][0] + d.x * s, p[0][1] + d.y * s, p[0][2] + d.z * s]
    return { solid: solidPipe([at(from), at(to)], 12, 30), hole: bore([at(from - 14), at(to)], 8.25, 6, 32) }
  }
  const one = boss(probeG39, 1, 17)
  const two = boss(probeG130, 20, 33)
  const inside = moved(revolve([[0, t + 4], [29, t + 4], [29, t - 23], [44.5, high + 8.5], [49.2, high - 0.5], [0, high - 0.5]], 'y', { segments: 72 }), k.x, 0, k.z)
  const room = bore(frontPipe, 23, 6, 40)
  const end = frontPipe[frontPipe.length - 1]!
  const core = moved(revolve([[0, low + 2], [48.8, low + 2], [48.8, high - 2], [0, high - 2]], 'y', { segments: 72 }), k.x, 0, k.z)
  return {
    shell: combine([
      flange, drill(can, one.hole), drill(one.solid, one.hole, inside),
      drill(pipe(frontPipe, 25, 23, 40), two.hole), drill(two.solid, two.hole, room),
      moved(tube('z', 23.2, 36, end[2] - 2, end[2] + 6, 1, 0.6, 56), end[0], end[1], 0),
    ]),
    core,
  }
}
export function buildFrontPipeNuts(): BufferGeometry {
  const one = bolt({ thread: 8, length: 26, head: 12, headHeight: 8, flange: 16 })
  return set(corners.map(([x, z]) => moved(one, x, catalyst.top - 9.05, z)))
}
/** Lambda probe along +y, 0 at the gas side of its boss. */
function probe(seat: number): BufferGeometry {
  return combine([
    revolve([[0, seat - 24], [4, seat - 24], [5, seat - 23], [5, seat - 12], [8, seat - 12], [8, seat], [0, seat]], 'y', { segments: 32, finish: 0.5 }),
    extrude([{ outer: circleLoop(0, 0, 12.7, 6), holes: [] }], 'y', seat + 0.05, seat + 8, { chamferStart: 0.8, chamferEnd: 0.8, finish: 1 }),
    rod('y', 8, seat - 0.5, seat + 0.5, 0, 1, 32),
    revolve([[0, seat + 7.9], [8, seat + 7.9], [8, seat + 42], [6, seat + 45], [4, seat + 46], [4, seat + 54], [0, seat + 54]], 'y', { segments: 32, finish: 1 }),
  ])
}
export const buildG39 = (): BufferGeometry => aim(probe(17.05), probeG39[0], probeG39[1])
export const buildG130 = (): BufferGeometry => aim(probe(33.05), probeG130[0], probeG130[1])

// ------------------------------------------------------------ secondary air, BSE only

/** Blower with its bracket on the lower part of the intake manifold. */
export function buildAirPump(): BufferGeometry {
  const z = intakeJoint.z + 0.05
  const [x0, x1] = [pumpLugs[0]![0], pumpLugs[1]![0]]
  const plan = [60, 170, 120, 300] as const
  return combine([
    moved(revolve([[0, V.from], [14, V.from], [18, V.from + 2], [22, V.from + 12], [22, V.from + 36], [V.r, V.from + 40], [V.r, V.to - 6], [V.r - 4, V.to], [0, V.to]], 'x', { segments: 60 }), 0, V.y, V.z),
    ...[8, 14, 20].map((d) => moved(tube('x', 21.5, 23.5, V.from + d, V.from + d + 2.5, 0.6, 0, 52), 0, V.y, V.z)),
    pipe([[V.to - 4, 176, 170], [V.to + 4, 176, 170], [V.to + 14, 176, 170]], 9, 6.5, 28),
    // Air intake of the pump, with its small filter
    moved(tube('x', 9, 15, V.to - 2, V.to + 6, 1, 0, 40), 0, V.y - 16, V.z - 4),
    extrude(withHoles(trace(blend(6, ...pumpLugs.map(([x, y]) => circle(x, y, 8)), box(x0 - 2, x1 + 4, 160, 262, 8)), plan), pumpLugs.map(([x, y]) => circleLoop(x, y, 3.3, 28))), 'z', z, z + 3.5, { finish: 0.5 }),
    ...[V.from + 30, V.to - 24].map((x) => extrude(trace(blend(3, box(z + 2, V.z, V.y - 8, V.y + 8, 2)), [120, 180, 140, 200], 0.7), 'x', x, x + 12, { chamferStart: 0.6, chamferEnd: 0.6 })),
    aim(plug(12, 10, 18), [V.from + 24, V.y - 20, V.z + 4], [V.from + 24, V.y - 50, V.z + 10]),
  ])
}
export const buildAirPumpBolts = (): BufferGeometry => {
  const one = bolt({ thread: 5.6, length: 12, head: 8, headHeight: 5, flange: 12 }).applyMatrix4(new Matrix4().makeRotationX(-Math.PI / 2))
  return set(pumpLugs.map(([x, y]) => moved(one, x, y, intakeJoint.z + 3.6)))
}
/** Combination valve: a diaphragm opens it when the pump runs. */
export function buildCombiValve(): BufferGeometry {
  const x = A.to + 0.05
  const solids = [
    extrude(withHoles(trace(blend(5, circle(A.z, A.y, 14), ...valveScrews.map(([z, y]) => circle(z, y, 7))), [-160, -70, 260, 330], 0.8), valveScrews.map(([z, y]) => circleLoop(z, y, 2.9, 24))), 'x', x, x + 6, { chamferEnd: 0.8 }),
    moved(rod('x', 14, x + 5, Q.x + 14, 2, 0, 44), 0, A.y, A.z),
    moved(revolve([[0, Q.x + 13], [14, Q.x + 13], [24, Q.x + 18], [26, Q.x + 20], [26, Q.x + 23], [24, Q.x + 25], [12, Q.x + 31], [0, Q.x + 31]], 'x', { segments: 52 }), 0, A.y, A.z),
    solidPipe([[Q.x, A.y, A.z], [188, 300, -114], [188, 327, -114]], 9, 28),
  ]
  const tools = [
    moved(rod('x', 6, x - 5, Q.x + 4, 0, 0, 28), 0, A.y, A.z),
    moved(rod('x', 11, x + 9, Q.x + 8, 1, 0, 36), 0, A.y, A.z),
    bore([[Q.x, A.y, A.z], [188, 300, -114], [188, 327, -114]], 6.5, 2, 24),
  ]
  return combine(solids.map((g) => drill(g, ...tools)))
}
export const buildCombiValveBolts = (): BufferGeometry => {
  const one = bolt({ thread: 5, length: 14, head: 7, headHeight: 5, flange: 11 }).applyMatrix4(new Matrix4().makeRotationZ(Math.PI / 2))
  return set(valveScrews.map(([z, y]) => moved(one, A.to + 6.1, y, z)))
}
export const buildAirHose = (): BufferGeometry => pipe([[152.3, 176, 170], [157, 176, 170], ...airHose.slice(2)], 12, 9.3, 26)
