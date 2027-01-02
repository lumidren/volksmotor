import { BufferGeometry, Matrix4 } from 'three'
import { bolt } from '../../../core/geometry/bolt'
import { blend, box, circle, cut, grow, join, polygon, trace, withHoles, type Outline, type Point } from '../../../core/geometry/outline'
import { plug } from '../../../core/geometry/pipe'
import { combine, drill, extrude, moved, revolve, rod, set, weld } from '../../../core/geometry/solid'
import { panBolts, panJoint, sump, sumpBolts, X } from './places'

/** The sump in its two parts. Places are [x, z]. */
const plan = [-270, 230, -150, 150] as const
const top = sump - 0.05
const edge = (by: number): Outline => blend(8, box(-198 - by, 199 + by, -94 - by, 94 + by, 8), box(X.caseFront - by, -192, -121 - by, 121 + by, 8))
const outer = edge(0)
const inner = edge(-5.5)
const lowFlange = blend(5, edge(0), ...panBolts.map(([x, z]) => circle(x, z, 8.5)))

/** Aluminium upper part. It stiffens the crankcase and holds back the oil. */
export function upperPan(): BufferGeometry {
  const topFlange = join(blend(5, box(-198, 199, -103, 103, 6), ...sumpBolts.map(([x, z]) => circle(x, z, 8.5))), outer)
  const access = sumpBolts.map(([x, z]) => circle(x, z, 9.5))
  const ribs = [-108, -54, 0, 54, 108].map((x) => moved(extrude(trace(box(-90, 90, panJoint + 1, panJoint + 17, 2), [-130, 130, -140, -50]), 'x', -3, 3, { chamferStart: 0.8, chamferEnd: 0.8 }), x))
  const fins = [-1, 1].flatMap((s) => [-135, -81, -27, 27, 81, 135, 180].map((x) => moved(extrude(trace(polygon([[s * 92, top - 6], [s * 102, top - 6], [s * 102, top - 12], [s * 94, panJoint + 3], [s * 92, panJoint + 3]]), [-130, 130, -140, -40]), 'x', -2, 2, { chamferStart: 0.6, chamferEnd: 0.6 }), x)))
  return drill(weld([
    extrude(trace(cut(outer, inner), plan), 'y', panJoint, top, { finish: (_, n) => (Math.abs(n.y) > 0.8 ? 1 : 0) }),
    extrude(trace(cut(topFlange, inner), plan), 'y', top - 8, top, { chamferStart: 1, finish: (p, n) => (n.y > 0.8 && p.y > top - 1 ? 1 : 0) }),
    extrude(trace(cut(lowFlange, inner, ...access), plan), 'y', panJoint, panJoint + 7, { chamferEnd: 1, finish: (_, n) => (n.y < -0.8 ? 1 : 0) }),
    ...ribs, ...fins,
  ]), ...sumpBolts.map(([x, z]) => moved(rod('y', 3.6, top - 20, top + 3, 0, 1, 28), x, 0, z)), ...sumpBolts.map(([x, z]) => moved(rod('y', 8.5, panJoint - 3, top - 8.01, 0, 0, 32), x, 0, z)),
  ...panBolts.map(([x, z]) => moved(rod('y', 2.55, panJoint - 3, panJoint + 6, 0, 1, 20), x, 0, z)))
}
export const upperPanBolts = () => set(sumpBolts.map(([x, z]) => moved(bolt({ thread: 6.6, length: 24, head: 9, headHeight: 6, flange: 13 }), x, top - 8.05, z)))

// ------------------------------------------------------------ lower part, pressed from sheet steel
const low = panJoint - 0.05
const deep = -190
export const drain = { x: -92, z: -44 }
export const levelAt = { x: -60, z: 42 }
export function lowerPan(): BufferGeometry {
  const side = (by: number) => grow(polygon([[-239, low + 30], [-239, -164], [-226, deep + 8], [-47, deep + 8], [-14, -165], [14, -141], [186, -134], [186, low + 30]], 8), -by)
  const across = [-260, 220, -210, -60] as const
  const shape = (by: number, half: number, chamfer: number) => extrude(trace(side(by), across), 'z', -half, half, { chamferStart: chamfer, chamferEnd: chamfer })
  const rim = cut(lowFlange, edge(-3))
  const keep = extrude(trace(box(-300, 260, low, low + 60), [-310, 270, low - 5, low + 70], 5), 'z', -200, 200)
  const shell = drill(drill(shape(0, 90, 12), shape(2.2, 87.8, 11)), keep)
  const { x, z } = drain
  const ribs = [-30, 0, 30].map((k) => moved(extrude(trace(box(-214, -120, deep - 1.6, deep + 1, 0.8), across), 'z', -5, 5, { chamferStart: 1, chamferEnd: 1 }), 0, 0, k))
  return drill(weld([shell, extrude(trace(rim, plan), 'y', low - 2.2, low), ...ribs, moved(rod('y', 13, deep - 3, deep + 8, 0.6, 1, 40), x, 0, z), moved(rod('y', 26, deep, deep + 2.2, 0, 0, 48), levelAt.x, 0, levelAt.z)]),
    moved(rod('y', 7.05, deep - 10, deep + 15, 0, 1, 32), x, 0, z), moved(rod('y', 17, deep - 10, deep + 8, 0, 1, 40), levelAt.x, 0, levelAt.z),
    ...panBolts.map(([a, b]) => moved(rod('y', 2.9, low - 6, low + 4, 0, 1, 20), a, 0, b)))
}
export const lowerPanBolts = () => set(panBolts.map(([x, z]) => moved(bolt({ thread: 5, length: 7.5, head: 8, headHeight: 4.5, flange: 12 }), x, low - 2.25, z)))
export const drainScrew = () => moved(bolt({ thread: 14, length: 12, head: 19, headHeight: 7, flange: 24 }), drain.x, deep - 3.05, drain.z)
/** Plastic insert that keeps the oil from splashing to one side. */
export function baffle(): BufferGeometry {
  const shape = blend(5, box(-112, 150, -80, 80, 14), box(-60, 60, -84, 84, 10))
  const holes: Point[][] = Array.from({ length: 10 }, (_, i) => Array.from({ length: 6 }, (_, k): Point => [-10 + i * 15, -60 + k * 24])).flat().map(([x, z]) => [[x - 4, z - 9], [x + 4, z - 9], [x + 4, z + 9], [x - 4, z + 9]] as Point[])
  const wall = [-108, -46, 60].map((x) => moved(extrude(trace(box(-76, 76, -134, -125, 1), [-90, 90, -150, -110]), 'x', -1.2, 1.2), x))
  return drill(weld([extrude(withHoles(trace(shape, plan), holes), 'y', -130, -127.5, { chamferEnd: 0.4 }), ...wall, ...[[-100, 66], [-100, -66], [130, 66], [130, -66]].map(([x, z]) => moved(rod('y', 5, -130, -122.2, 0.5, 0, 24), x!, 0, z!))]),
    moved(rod('y', 24, -140, -110, 0, 0, 40), levelAt.x, 0, levelAt.z))
}
/** Sender for level and temperature of the oil, in the floor of the sump */
export const levelSender = () => moved(combine([
  revolve([[0, deep - 9], [24, deep - 9], [24, deep - 0.05], [16.9, deep - 0.05], [16.9, deep + 6], [13, deep + 7], [13, deep + 44], [11, deep + 46], [0, deep + 46]], 'y', { segments: 48 }),
  moved(plug(16, 7.6, 16).applyMatrix4(new Matrix4().makeRotationX(-Math.PI / 2)), 0, deep - 5, -22),
]), levelAt.x, 0, levelAt.z)
