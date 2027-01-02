import { BufferGeometry } from 'three'
import { bolt } from '../../core/geometry/bolt'
import { blend, box, circle, circleLoop, cut, halfPlane, overlap, trace, type Point } from '../../core/geometry/outline'
import { combine, drill, extrude, moved, revolve, rod, set } from '../../core/geometry/solid'
import { crankThrowOffset, type Four } from './layout'

export interface CrankEnds {
  /** Profile of the nose at the pulley end, as [radius, x], from the first main bearing outwards */
  nose: Point[]
  /** Flange for the flywheel: where it ends, its radius and its bolts */
  /** Thread for the bolt in the nose, which reaches into the first main bearing */
  bore?: { radius: number; to: number }
  flange: { to: number; radius: number; bolts: number; circle: number; thread: number }
}

const plan = [-120, 120, -120, 120] as const

/** Crankshaft with eight counterweights, in the position of crank angle 0. */
export function crankParts(L: Four, ends: CrankEnds) {
  const weightRadius = L.dim('counterweight-radius')
  const journal = (radius: number, from: number, to: number) => {
    const f = 1.5
    return revolve([
      [0, from - 1], [radius + f, from - 1], [radius + f, from], [radius + f * 0.3, from + f * 0.3], [radius, from + f],
      [radius, to - f], [radius + f * 0.3, to - f * 0.3], [radius + f, to], [radius + f, to + 1], [0, to + 1],
    ], 'x', { segments: 96, finish: 1 })
  }
  function crankshaft(): BufferGeometry {
    const r = L.crankRadius
    const weight = overlap(circle(0, 0, weightRadius), halfPlane(0, 1, -16), halfPlane(0.88, 0.47, 36), halfPlane(-0.88, 0.47, 36))
    const shape = blend(15, circle(0, 0, L.mainRadius + 9), circle(0, r, L.crankpinRadius + 7), circle(0, r / 2, 33), weight)
    const half = (L.spacing / 2 - L.mainHalf - L.pinHalf) / 2
    const web = extrude(trace(shape, plan), 'x', -half, half, {
      chamferStart: 2, chamferEnd: 2, finish: (p, n) => (p.y < 0 && Math.abs(n.x) < 0.3 && Math.hypot(p.y, p.z) > weightRadius - 0.6 ? 1 : 0),
    })
    const flipped = web.clone().rotateX(Math.PI)
    const parts: BufferGeometry[] = L.mainX.map((x) => journal(L.mainRadius, x - L.mainHalf, x + L.mainHalf))
    for (const c of L.cylinders) {
      const x = L.cylinderX(c)
      const up = crankThrowOffset(c) === 0
      parts.push(moved(drill(journal(L.crankpinRadius, -L.pinHalf, L.pinHalf), rod('z', 2.6, 8, 40, 0, 1, 20)), x, (up ? 1 : -1) * r, 0))
      for (const side of [-1, 1]) parts.push(moved(up ? web : flipped, x + side * (L.pinHalf + half), 0, 0))
    }
    parts.push(revolve(ends.nose, 'x', { segments: 72, finish: 1 }))
    if (ends.bore) {
      const hole = rod('x', ends.bore.radius, -400, ends.bore.to, 0, 1, 40)
      parts[0] = drill(parts[0]!, hole)
      parts.push(drill(parts.pop()!, hole))
    }
    const last = L.mainX[4]! + L.mainHalf
    const { to, radius, bolts, circle: pcd, thread } = ends.flange
    const holes = Array.from({ length: bolts }, (_, i) => circleLoop(pcd * Math.sin((i / bolts) * Math.PI * 2), pcd * Math.cos((i / bolts) * Math.PI * 2), thread / 2 + 0.1, 24))
    const [disc] = trace(cut(circle(0, 0, radius), circle(0, 0, 11)), plan)
    parts.push(extrude([{ outer: disc!.outer, holes: [...disc!.holes, ...holes] }], 'x', last - 0.5, to, { chamferEnd: 1, finish: 1 }))
    return combine(parts)
  }

  // ------------------------------------------------------------ main bearing caps
  const seat = -34
  const thread = L.dim('main-bolt-thread')
  function mainCap(): BufferGeometry {
    const shape = cut(overlap(blend(10, circle(0, 0, L.mainBore + 14), box(-52, 52, seat, 10, 3)), halfPlane(0, 1, -0.02)), circle(0, 0, L.mainBore), box(32, 70, -80, seat), box(-70, -32, -80, seat))
    const body = extrude(trace(shape, [-80, 80, -80, 30]), 'x', -L.bulkhead, L.bulkhead, {
      chamferStart: 1, chamferEnd: 1,
      finish: (p, n) => ((Math.abs(n.x) < 0.3 && Math.hypot(p.y, p.z) < L.mainBore + 0.5) || p.y > -0.1 || (n.y < -0.9 && Math.abs(p.y - seat) < 0.3) ? 1 : 0),
    })
    return drill(body, ...[-1, 1].map((s) => moved(rod('y', thread / 2 + 0.05, -60, 10, 0, 1, 28), 0, 0, s * mainBoltZ)))
  }
  const mainCapBolts = () => set([-1, 1].map((s) => moved(bolt({ thread, length: 54 - seat, head: thread + 3, headHeight: 8, flange: thread + 6.5 }), 0, seat - 0.02, s * mainBoltZ)))
  return { crankshaft, mainCap, mainCapBolts }
}
export const mainBoltZ = 42
