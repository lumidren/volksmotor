import { BufferGeometry, Matrix4 } from 'three'
import { bolt } from '../../core/geometry/bolt'
import { blend, box, circle, circleLoop, cut, halfPlane, overlap, trace, type Point } from '../../core/geometry/outline'
import { combine, drill, extrude, moved, revolve, rod, set } from '../../core/geometry/solid'
import type { Vr } from './layout'

export const mainBoltZ = 44
const plan = [-120, 120, -120, 120] as const
export interface VrCrankEnds {
  /** Profiles of both ends, as [radius, x], from the outer main bearings outwards */
  nose: Point[]
  tail: Point[]
  bore: { radius: number; to: number }
  /** Further shapes that turn with it in one piece, such as the sprocket of the lower chain */
  more?: readonly BufferGeometry[]
  flange: { from: number; to: number; radius: number; bolts: number; circle: number; thread: number }
}

/** Crankshaft with six throws, in the position of crank angle 0. Each throw has its own angle. */
export function vrCrank(L: Vr, ends: VrCrankEnds) {
  const R = L.dim('counterweight-radius')
  const journal = (radius: number, from: number, to: number) => {
    const f = 1.5
    return revolve([
      [0, from - 1], [radius + f, from - 1], [radius + f, from], [radius + f * 0.3, from + f * 0.3], [radius, from + f],
      [radius, to - f], [radius + f * 0.3, to - f * 0.3], [radius + f, to], [radius + f, to + 1], [0, to + 1],
    ], 'x', { segments: 96, finish: 1 })
  }
  function crankshaft(): BufferGeometry {
    const r = L.crankRadius
    const weight = overlap(circle(0, 0, R), halfPlane(0, 1, -20), halfPlane(0.86, 0.51, 38), halfPlane(-0.86, 0.51, 38))
    const shape = blend(15, circle(0, 0, L.mainRadius + 6), circle(0, r, L.crankpinRadius + 6), circle(0, r / 2, 33), weight)
    const half = (L.spacing / 2 - L.mainHalf - L.pinHalf) / 2
    const web = extrude(trace(shape, plan), 'x', -half, half, { chamferStart: 2, chamferEnd: 2, finish: (p, n) => (p.y < 0 && Math.abs(n.x) < 0.3 && Math.hypot(p.y, p.z) > R - 0.6 ? 1 : 0) })
    const hole = rod('x', ends.bore.radius, -500, ends.bore.to, 0, 1, 40)
    const parts: BufferGeometry[] = L.mainX.map((x, i) => (i === 0 ? drill(journal(L.mainRadius, x - L.mainHalf, x + L.mainHalf), hole) : journal(L.mainRadius, x - L.mainHalf, x + L.mainHalf)))
    for (const c of L.cylinders) {
      const turn = new Matrix4().makeRotationX((L.throwAngle(c) * Math.PI) / 180)
      const own = (g: BufferGeometry, x: number, y = 0) => parts.push(g.clone().applyMatrix4(new Matrix4().makeTranslation(L.cylinderX(c) + x, 0, 0).multiply(turn).multiply(new Matrix4().makeTranslation(0, y, 0))))
      own(drill(journal(L.crankpinRadius, -L.pinHalf, L.pinHalf), rod('z', 2.6, 8, 40, 0, 1, 20)), 0, r)
      for (const side of [-1, 1]) own(web, side * (L.pinHalf + half))
    }
    parts.push(drill(revolve(ends.nose, 'x', { segments: 72, finish: 1 }), hole), revolve(ends.tail, 'x', { segments: 80, finish: 1 }))
    parts.push(...(ends.more ?? []))
    const { from, to, radius, bolts, circle: pcd, thread } = ends.flange
    const holes = Array.from({ length: bolts }, (_, i) => circleLoop(pcd * Math.sin((i / bolts) * Math.PI * 2), pcd * Math.cos((i / bolts) * Math.PI * 2), thread / 2 + 0.1, 24))
    const [disc] = trace(cut(circle(0, 0, radius), circle(0, 0, 11)), plan)
    parts.push(extrude([{ outer: disc!.outer, holes: [...disc!.holes, ...holes] }], 'x', from, to, { chamferEnd: 1, finish: 1 }))
    return combine(parts)
  }
  const seat = -36
  const thread = L.dim('main-bolt-thread')
  function mainCap(): BufferGeometry {
    const shape = cut(overlap(blend(10, circle(0, 0, L.mainBore + 13), box(-55, 55, seat, 10, 3)), halfPlane(0, 1, -0.02)), circle(0, 0, L.mainBore), box(34, 70, -80, seat), box(-70, -34, -80, seat))
    const body = extrude(trace(shape, [-80, 80, -80, 30]), 'x', -L.bulkhead, L.bulkhead, {
      chamferStart: 1, chamferEnd: 1, finish: (p, n) => ((Math.abs(n.x) < 0.3 && Math.hypot(p.y, p.z) < L.mainBore + 0.5) || p.y > -0.1 || (n.y < -0.9 && Math.abs(p.y - seat) < 0.3) ? 1 : 0),
    })
    return drill(body, ...[-1, 1].map((s) => moved(rod('y', thread / 2 + 0.05, -60, 10, 0, 1, 28), 0, 0, s * mainBoltZ)))
  }
  const mainCapBolts = () => set([-1, 1].map((s) => moved(bolt({ thread, length: 54 - seat, head: thread + 3, headHeight: 8, flange: thread + 6.5 }), 0, seat - 0.02, s * mainBoltZ)))
  return { crankshaft, mainCap, mainCapBolts }
}
