import { BufferGeometry } from 'three'
import { blend, circle, circleLoop, cut, halfPlane, overlap, trace, type Point } from '../../../core/geometry/outline'
import { combine, drill, extrude, moved, revolve, rod } from '../../../core/geometry/solid'
import { dim } from '../facts'
import { layout as L } from './layout'

const mainHalf = dim('main-journal-width') / 2
const pinHalf = dim('crankpin-width') / 2
const plan = [-120, 120, -120, 120] as const

/** Direction of each crank throw at crank angle 0: cylinders 1 and 4 up, 2 and 3 down. */
export const throwSign = (cylinder: number) => (cylinder === 1 || cylinder === 4 ? 1 : -1)

/** Journal with small fillets where it meets the webs. */
function journal(radius: number, from: number, to: number): BufferGeometry {
  const f = 1.4
  const profile: Point[] = [
    [0, from - 1], [radius + f, from - 1], [radius + f, from], [radius + f * 0.3, from + f * 0.3], [radius, from + f],
    [radius, to - f], [radius + f * 0.3, to - f * 0.3], [radius + f, to], [radius + f, to + 1], [0, to + 1],
  ]
  return revolve(profile, 'x', { segments: 96, finish: 1 })
}

function web(): BufferGeometry {
  const r = L.crankRadius
  const weight = overlap(circle(0, 0, dim('counterweight-radius')), halfPlane(0, 1, -14), halfPlane(0.86, 0.5, 34), halfPlane(-0.86, 0.5, 34))
  const shape = blend(14, circle(0, 0, 35), circle(0, r, 30), circle(0, r / 2, 31), weight)
  const half = (L.spacing / 2 - mainHalf - pinHalf) / 2
  return extrude(trace(shape, plan), 'x', -half, half, {
    chamferStart: 1.6,
    chamferEnd: 1.6,
    finish: (p, n) => (p.y < 0 && Math.abs(n.x) < 0.3 && Math.hypot(p.y, p.z) > dim('counterweight-radius') - 0.6 ? 1 : 0),
  })
}

export function buildCrankshaft(): BufferGeometry {
  const parts: BufferGeometry[] = []
  const oneWeb = web()
  const flipped = oneWeb.clone().rotateX(Math.PI)
  const first = L.mainX[0]!
  const last = L.mainX[L.mainX.length - 1]!

  for (const x of L.mainX) parts.push(journal(L.mainRadius, x - mainHalf, x + mainHalf))
  for (const c of L.cylinders) {
    const x = L.cylinderX(c)
    const sign = throwSign(c)
    // Oil hole from the journal surface, drilled at the side of the pin
    const pin = drill(journal(L.crankpinRadius, -pinHalf, pinHalf), moved(rod('z', 2.6, 8, 40, 0, 1, 20), 0, 0, 0))
    parts.push(moved(pin, x, sign * L.crankRadius, 0))
    const offset = (mainHalf + L.spacing / 2 - pinHalf) / 2
    for (const side of [-1, 1]) {
      parts.push(moved(sign > 0 ? oneWeb : flipped, x + side * (L.spacing / 2 - offset), 0, 0))
    }
  }

  // Pulley end: shoulder, sprocket seat and nose, with the thread for the pulley bolt
  const a = first - mainHalf
  const nose: Point[] = [
    [0, a + 1], [L.mainRadius + 1, a + 1], [L.mainRadius + 1, a - 6], [22.5, a - 7], [22.5, a - 33.5], [21.7, a - 34.3],
    [16, a - 34.3], [16, a - 59], [15, a - 60], [9.2, a - 60], [8, a - 58.8], [8, a - 12], [0, a - 7],
  ]
  parts.push(revolve(nose, 'x', { segments: 72, finish: 1 }))

  // Flywheel flange with six threaded holes
  const b = last + mainHalf
  const shoulder: Point[] = [[0, b - 1], [L.mainRadius + 2, b - 1], [L.mainRadius + 2, b + 9], [0, b + 9]]
  parts.push(revolve(shoulder, 'x', { segments: 72, finish: 1 }))
  const holes = Array.from({ length: 6 }, (_, i) => {
    const t = (i / 6) * Math.PI * 2
    return circleLoop(30 * Math.sin(t), 30 * Math.cos(t), 4.6, 24)
  })
  const [disc] = trace(cut(circle(0, 0, 41), circle(0, 0, 13)), plan)
  parts.push(extrude([{ outer: disc!.outer, holes: [...disc!.holes, ...holes] }], 'x', b + 8, b + 27, { chamferEnd: 1, finish: 1 }))
  return combine(parts)
}
