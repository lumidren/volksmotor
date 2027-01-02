import { BufferGeometry, Matrix4 } from 'three'
import { bolt } from '../../../core/geometry/bolt'
import { blend, circle, circleLoop, cut, halfPlane, overlap, trace, withHoles, type Point } from '../../../core/geometry/outline'
import { combine, drill, extrude, moved, revolve, rod, set } from '../../../core/geometry/solid'
import { dim } from '../facts'
import { flangeEnd, layout as L, senderWheel as S, throwSign } from './layout'

const mainHalf = dim('main-journal-width') / 2
const pinHalf = dim('crankpin-width') / 2
const plan = [-120, 120, -120, 120] as const
const heavy = dim('counterweight-radius')

/** Journal with small fillets where it meets the webs. */
function journal(radius: number, from: number, to: number): BufferGeometry {
  const f = 1.4
  const profile: Point[] = [
    [0, from - 1], [radius + f, from - 1], [radius + f, from], [radius + f * 0.3, from + f * 0.3], [radius, from + f],
    [radius, to - f], [radius + f * 0.3, to - f * 0.3], [radius + f, to], [radius + f, to + 1], [0, to + 1],
  ]
  return revolve(profile, 'x', { segments: 96, finish: 1 })
}

function web(from: number, to: number): BufferGeometry {
  const r = L.crankRadius
  const weight = overlap(circle(0, 0, heavy), halfPlane(0, 1, -12), halfPlane(0.86, 0.5, 34), halfPlane(-0.86, 0.5, 34))
  const shape = blend(14, circle(0, 0, 33), circle(0, r, 27), circle(0, r / 2, 29), weight)
  return extrude(trace(shape, plan), 'x', from, to, {
    chamferStart: 1.6, chamferEnd: 1.6,
    finish: (p, n) => (p.y < 0 && Math.abs(n.x) < 0.3 && Math.hypot(p.y, p.z) > heavy - 0.6 ? 1 : 0),
  })
}

const wheelHoles: Point[] = [0.35, 2.3, 4].map((a): Point => [34 * Math.sin(a), 34 * Math.cos(a)])

export function buildCrankshaft(): BufferGeometry {
  const parts: BufferGeometry[] = []
  const half = (L.spacing / 2 - mainHalf - pinHalf) / 2
  const offset = (mainHalf + L.spacing / 2 - pinHalf) / 2
  const flip = new Matrix4().makeRotationX(Math.PI)
  const one = web(-half, half)
  const first = L.mainX[0]!
  const last = L.mainX[L.mainX.length - 1]!

  for (const x of L.mainX) parts.push(journal(L.mainRadius, x - mainHalf, x + mainHalf))
  for (const c of L.cylinders) {
    const x = L.cylinderX(c)
    const sign = throwSign(c)
    // Oil hole from the journal surface, drilled at the side of the pin
    parts.push(moved(drill(journal(L.crankpinRadius, -pinHalf, pinHalf), rod('z', 2.4, 8, 40, 0, 1, 20)), x, sign * L.crankRadius, 0))
    for (const side of [-1, 1]) {
      const at = x + side * (L.spacing / 2 - offset)
      // The last web is thinner, because the wheel of the speed sender lies on it
      const lastWeb = c === 4 && side === 1
      const g = lastWeb ? drill(web(-half, S.x - 0.05 - at), ...wheelHoles.map(([z, y]) => moved(rod('x', 2.5, -4, half, 0, 1, 20), 0, y, z))) : one
      parts.push(moved(sign > 0 ? g.clone() : g.clone().applyMatrix4(flip), at))
    }
  }

  // Pulley end: seat of the chain sprocket, face for the seal and the thread for the pulley bolt
  const a = first - mainHalf
  const nose: Point[] = [[0, a + 1], [L.mainRadius + 1, a + 1], [L.mainRadius + 1, a - 2], [20, a - 2.4], [20, -209.9], [6.9, -209.9], [6.9, a - 2], [0, a + 0.4]]
  parts.push(revolve(nose, 'x', { segments: 72, finish: 1 }))

  // Collar that centres the wheel of the speed sender
  parts.push(rod('x', L.mainRadius + 2, S.x - 2, last - mainHalf + 0.5, 0, 1, 72))

  // Flywheel flange with six threaded holes
  const b = last + mainHalf
  parts.push(revolve([[0, b - 1], [L.mainRadius + 2, b - 1], [L.mainRadius + 2, b + 9], [0, b + 9]], 'x', { segments: 72, finish: 1 }))
  const holes = Array.from({ length: 6 }, (_, i) => {
    const t = (i / 6) * Math.PI * 2
    return circleLoop(30 * Math.sin(t), 30 * Math.cos(t), 4.6, 24)
  })
  const [disc] = trace(cut(circle(0, 0, 41), circle(0, 0, 13)), plan)
  parts.push(extrude([{ outer: disc!.outer, holes: [...disc!.holes, ...holes] }], 'x', b + 8, flangeEnd, { chamferEnd: 1, finish: 1 }))
  return combine(parts)
}

/** Toothed wheel that the speed sender counts. Two teeth are missing, which marks the position. */
export function buildSenderWheel(): BufferGeometry {
  const teeth = 60
  const rim: Point[] = Array.from({ length: teeth }, (_, i) => i).flatMap((i): Point[] => {
    const gap = i >= teeth - 2
    return [[0, S.r - 3], [0.08, gap ? S.r - 3 : S.r], [0.42, gap ? S.r - 3 : S.r], [0.5, S.r - 3]].map(([t, r]): Point => {
      const a = ((i + t!) / teeth) * Math.PI * 2
      return [r! * Math.sin(a), r! * Math.cos(a)]
    })
  })
  const holes = [circleLoop(0, 0, L.mainRadius + 2.2, 72), ...wheelHoles.map(([z, y]) => circleLoop(z, y, 2.7, 20)),
    ...[1.6, 3.6, 5.6].map((a) => circleLoop(56 * Math.sin(a), 56 * Math.cos(a), 9, 32))]
  return extrude(withHoles([{ outer: rim.reverse(), holes: [] }], holes), 'x', S.x, S.x + S.thick, { finish: 1 })
}
/** Flat screws: there is little room beside the bearing. */
export function buildSenderScrews(): BufferGeometry {
  return set(wheelHoles.map(([z, y]) => moved(revolve([[0, S.x - 9], [2.4, S.x - 9], [2.4, S.x + 2.05], [4.6, S.x + 2.05], [4.2, S.x + 2.8], [2, S.x + 2.8], [1.8, S.x + 1.4], [0, S.x + 1.4]], 'x', { segments: 24, finish: 1 }), 0, y, z)))
}
export const buildFlywheelBolts = (): BufferGeometry => {
  const one = bolt({ thread: 8.9, length: 27, head: 13, headHeight: 7, flange: 18, points: 12 }).applyMatrix4(new Matrix4().makeRotationZ(Math.PI / 2))
  return set(Array.from({ length: 6 }, (_, i) => moved(one, flangeEnd + 9.6, 30 * Math.cos((i * Math.PI) / 3), 30 * Math.sin((i * Math.PI) / 3))))
}
