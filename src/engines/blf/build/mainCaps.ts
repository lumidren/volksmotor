import { BufferGeometry } from 'three'
import { bolt } from '../../../core/geometry/bolt'
import { blend, box, circle, cut, halfPlane, overlap, trace } from '../../../core/geometry/outline'
import { combine, drill, extrude, moved, rod } from '../../../core/geometry/solid'
import { layout as L, mainBore } from './layout'

const seat = -30
const plan = [-80, 80, -80, 30] as const

export function buildMainCap(): BufferGeometry {
  const shape = cut(
    overlap(blend(10, circle(0, 0, mainBore + 13), box(-46, 46, seat, 10, 3)), halfPlane(0, 1, -0.02)),
    circle(0, 0, mainBore),
    // Flat seats for the bolt heads
    box(29, 60, -80, seat),
    box(-60, -29, -80, seat),
  )
  const body = extrude(trace(shape, plan), 'x', -L.bulkhead, L.bulkhead, {
    chamferStart: 1,
    chamferEnd: 1,
    finish: (p, n) => (Math.abs(n.x) < 0.3 && Math.hypot(p.y, p.z) < mainBore + 0.5) || p.y > -0.1 || (n.y < -0.9 && Math.abs(p.y - seat) < 0.3) ? 1 : 0,
  })
  return drill(body, ...[-1, 1].map((s) => moved(rod('y', 5.05, -60, 10, 0, 1, 28), 0, 0, s * L.mainBoltZ)))
}

export function buildMainCapBolts(): BufferGeometry {
  const one = bolt({ thread: 10, length: 54 - seat, head: 13, headHeight: 8, flange: 16.5 })
  return combine([-1, 1].map((s) => moved(one, 0, seat - 0.02, s * L.mainBoltZ)))
}
