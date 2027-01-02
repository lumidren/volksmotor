import { BufferGeometry, Matrix4 } from 'three'
import { bolt } from '../../core/geometry/bolt'
import { blend, box, circle, circleLoop, cut, grow, join, polygon, trace, withHoles, type Point } from '../../core/geometry/outline'
import { plug } from '../../core/geometry/pipe'
import { combine, drill, extrude, moved, revolve, rod, set, weld } from '../../core/geometry/solid'
import { ringHoles } from '../../core/parts/belts'
import { sump, sumpBolts, wide, X } from './places'

const joint = sump - 0.05
const plan = [-270, 300, -150, 150] as const
export const floorY = -186
export const drain = { x: 60, y: floorY + 18, z: -97.5 }
export const levelAt = { x: 78, z: 40 }

/** Aluminium sump, its baffle plate, the flywheel end of the crankshaft and the level sender. `well` is the deep part that the pickup stands in. */
export function vrUnder(well: { from: number; to: number }) {
  /** The sump also closes the room for the chains from below */
  const edge = (by: number) => blend(5, box(X.front - 2 - by, X.rear + 2 + by, -wide - by, wide + by, 9), box(X.rear - 30, X.caseFront + by, -98 - by, 98 + by, 7))
  const pan = () => {
    const across = [-260, 290, -210, -40] as const
    const side = polygon([[X.front - 2, joint - 3], [X.front - 2, -112], [well.from - 44, -116], [well.from, floorY + 2], [well.to, floorY + 2], [well.to + 30, -128], [X.caseFront, -112], [X.caseFront, joint - 3]], 0)
    const bowl = extrude(trace(side, across), 'z', -97.5, 97.5, { chamferStart: 10, chamferEnd: 10 })
    const inner = extrude(trace(join(grow(side, -4.5), box(X.front + 3, X.caseFront - 5, joint - 12, joint + 20, 4)), across), 'z', -93.6, 93.6, { chamferStart: 9, chamferEnd: 9 })
    const ears = sumpBolts.map(([x, z]) => circle(x, z, 8.5))
    const rim = cut(blend(6, edge(6), ...ears), edge(-6.5), box(186, 236, -94.4, -50, 4))
    const fins = [-66, -33, 0, 33, 66].map((z) => moved(extrude(trace(box(well.from + 6, well.to - 6, floorY, floorY + 4, 1), across), 'z', -2, 2, { chamferStart: 0.8, chamferEnd: 0.8 }), 0, 0, z))
    const { x, y, z } = drain
    return drill(weld([drill(bowl, inner), extrude(withHoles(trace(rim, plan), sumpBolts.map(([a, b]) => circleLoop(a, b, 3.6, 28))), 'y', joint - 8, joint, { chamferStart: 1, finish: (p, n) => (n.y > 0.8 && p.y > joint - 1 ? 1 : 0) }), ...fins, moved(rod('z', 13, z - 3, z + 12, 0.8, (p, n) => (n.z < -0.8 && p.z < z - 2 ? 1 : 0), 40), x, y, 0)]),
      moved(rod('z', 7.05, z - 10, z + 25, 0, 1, 32), x, y, 0), moved(rod('y', 17, floorY - 10, floorY + 12, 0, 1, 40), levelAt.x, 0, levelAt.z))
  }
  const panBolts = () => set(sumpBolts.map(([x, z]) => moved(bolt({ thread: 6.6, length: 24, head: 9, headHeight: 6, flange: 13 }), x, joint - 8.05, z)))
  const drainScrew = () => moved(bolt({ thread: 14, length: 12, head: 19, headHeight: 8, flange: 24 }).applyMatrix4(new Matrix4().makeRotationX(Math.PI / 2)), drain.x, drain.y, drain.z - 3.05)
  const sender = () => moved(combine([
    revolve([[0, floorY - 7], [24, floorY - 7], [24, floorY - 0.05], [16.9, floorY - 0.05], [16.9, floorY + 8], [13, floorY + 9], [13, floorY + 44], [11, floorY + 46], [0, floorY + 46]], 'y', { segments: 48 }), moved(plug(16, 6, 16).applyMatrix4(new Matrix4().makeRotationX(Math.PI / 2)), 0, floorY - 3.8, 22),
  ]), levelAt.x, 0, levelAt.z)
  /** Sheet below the crankshaft. It keeps the oil in the sump from splashing. */
  const baffle = (holes: readonly Point[][]) => {
    const slots = Array.from({ length: 11 }, (_, i) => [-56, 0, 56].map((z): Point[] => [[-176 + i * 32, z - 18], [-166 + i * 32, z - 18], [-166 + i * 32, z + 18], [-176 + i * 32, z + 18]])).flat().filter((s) => !holes.length || s[0]![0] < 88)
    return combine([extrude(withHoles(trace(cut(blend(4, box(-196, 206, -80, 80, 8)), ...holes.map((h) => polygon(h))), plan), slots), 'y', -101, -99.4, { finish: 0.6 }), ...[[-186, -70], [-186, 70], [0, 70], [0, -70]].map(([x, z]) => moved(rod('y', 4.5, -107, -99.5, 0.4, 0.5, 24), x!, 0, z!))])
  }
  // ------------------------------------------------------------ flywheel with its springs
  const plane = X.flywheel + 0.05
  const toGearbox = new Matrix4().makeRotationZ(Math.PI / 2)
  const flywheel = () => {
    const teeth = 132
    const ring = Array.from({ length: teeth }, (_, i) => i).flatMap((i): Point[] => [[-0.32, 131], [-0.15, 135.5], [0.15, 135.5], [0.32, 131]].map(([t, r]): Point => [r! * Math.sin(((i + t!) / teeth) * 2 * Math.PI), r! * Math.cos(((i + t!) / teeth) * 2 * Math.PI)]))
    return combine([drill(revolve([[13.5, plane], [126, plane], [128, plane + 2], [128, plane + 24], [122, plane + 26], [118, plane + 24], [118, plane + 14], [88, plane + 12], [84, plane + 7], [13.5, plane + 7]], 'x', { segments: 128, finish: 0.4 }), ...ringHoles(10, 30, 0).map((h) => moved(rod('x', 5.4, plane - 3, plane + 12, 0, 1, 28), 0, h[0]![1], h[0]![0]))), extrude([{ outer: ring.reverse(), holes: [circleLoop(0, 0, 128.02, 128)] }], 'x', plane + 3, plane + 14, { finish: 0.4 })])
  }
  const second = () => drill(revolve([[46, plane + 17], [80, plane + 17], [86, plane + 19], [116.5, plane + 21], [116.5, plane + 30], [124, plane + 32], [124, plane + 42], [122, plane + 44], [70, plane + 44], [68, plane + 40], [46, plane + 38]], 'x', { segments: 128, finish: (_, n) => (n.x > 0.9 ? 1 : 0.3) }), ...ringHoles(8, 57, 0).map((h) => moved(rod('x', 4.5, plane, plane + 60, 0, 1, 24), 0, h[0]![1], h[0]![0])))
  const springs = () => set([0, 1].map((k) => revolve([[92, plane + 15], [96, plane + 14], [112, plane + 14.5], [114, plane + 15.5], [114, plane + 19.5], [111, plane + 20.2], [96, plane + 19.2], [92, plane + 18]], 'x', { segments: 72, start: k * Math.PI + 0.12, sweep: Math.PI - 0.24, finish: 0.6 })))
  const bolts = () => set(ringHoles(10, 30, 0).map((h) => bolt({ thread: 9.8, length: 16, head: 13, headHeight: 7, flange: 16.6, points: 12 }).applyMatrix4(toGearbox).translate(plane + 7.05, h[0]![1], h[0]![0])))
  /** Ring with 60 teeth less two behind the last main bearing, for the speed sender */
  const senderRing = () => {
    const loop: Point[] = []
    for (let i = 0; i < 60; i++) for (const [t, r] of i > 57 ? ([[0, 47.5], [0.5, 47.5]] as const) : ([[0, 47.5], [0.02, 50.4], [0.5, 50.4], [0.52, 47.5]] as const)) loop.push([r * Math.sin(((i + t) / 60) * 2 * Math.PI), r * Math.cos(((i + t) / 60) * 2 * Math.PI)])
    return extrude([{ outer: loop.reverse(), holes: [circleLoop(0, 0, 32.05, 96)] }], 'x', 207.5, 210, { finish: 1 }) as BufferGeometry
  }
  return { pan, panBolts, drainScrew, sender, baffle, flywheel, second, springs, bolts, senderRing }
}
