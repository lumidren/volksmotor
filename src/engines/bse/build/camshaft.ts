import { BufferGeometry } from 'three'
import { circle, trace, type Point, circleLoop, withHoles } from '../../../core/geometry/outline'
import { combine, drill, extrude, moved, revolve, rod } from '../../../core/geometry/solid'
import { firingAngle } from '../../../core/kinematics'
import { camProfile } from '../../../core/valvetrain'
import { senderDisc } from './head'
import { camBearings, camJournal as R, layout as L, top, valveX } from './layout'

/** Seat of the toothed pulley on the camshaft. */
export const camNose = { from: -214, to: -186 }

/** Camshaft around its own axis, in the position it has at crank angle 0. */
export function buildCamshaft(): BufferGeometry {
  const parts: BufferGeometry[] = []
  for (const v of [top.intake, top.exhaust]) {
    const profile = camProfile(v.drive)
    for (const c of L.cylinders) {
      // Full lift comes at this crank angle; the lobe is set back by half of it
      const peak = firingAngle(c, L.firingOrder) + 360 + v.peak
      const back = (-peak / 2) * (Math.PI / 180)
      const loop = profile.map(([z, y]): Point => [z * Math.cos(back) + y * Math.sin(back), y * Math.cos(back) - z * Math.sin(back)])
      parts.push(moved(extrude([{ outer: loop, holes: [] }], 'x', -7, 7, { finish: (_, n) => (Math.abs(n.x) < 0.5 ? 1 : 0.4) }), valveX(c, v)))
    }
  }
  camBearings.forEach(([x, half], i) => {
    // The first bearing continues as the running face of the seal
    const from = i === 0 ? -200 : x - half - 0.6
    parts.push(revolve([[0, from], [R - 1, from], [R, from + 1], [R, x + half - 0.4], [R - 1, x + half + 0.6], [0, x + half + 0.6]], 'x', { segments: 72, finish: 1 }))
  })
  // Collars beside the first bearing keep the shaft in its place
  const [x0, half0] = camBearings[0]
  parts.push(revolve([[0, x0 + half0 + 0.1], [18, x0 + half0 + 0.1], [18, x0 + half0 + 4], [0, x0 + half0 + 4]], 'x', { segments: 60, finish: 1 }))
  parts.push(rod('x', 10, -181, 181, 0, 0.3, 40))
  // Nose with the thread for the pulley bolt
  parts.push(revolve([[0, -199], [11, -199], [11, camNose.from], [5.1, camNose.from], [5.1, -200], [0, -199.6]], 'x', { segments: 48, finish: 1 }))
  // Disc for the Hall sender: wide and narrow windows
  const windows = ([[0.2, 1.5], [2.1, 2.7], [3.3, 4.6], [5.1, 5.7]] as const).map(([a, b]): Point[] => {
    const arc = (r: number, from: number, to: number) => Array.from({ length: 9 }, (_, i): Point => {
      const t = from + ((to - from) * i) / 8
      return [r * Math.sin(t), r * Math.cos(t)]
    })
    return [...arc(20, a, b), ...arc(28, b, a)]
  })
  parts.push(extrude(withHoles(trace(circle(0, 0, senderDisc.r), [-32, 32, -32, 32]), windows), 'x', senderDisc.x - 1, senderDisc.x + 1, { finish: 1 }))
  parts.push(drill(rod('x', 12, 179, senderDisc.x + 2, 0.4, 1, 48), ...[0].map(() => extrude([{ outer: circleLoop(0, 0, 5, 6), holes: [] }], 'x', senderDisc.x - 1, senderDisc.x + 5))))
  return combine(parts)
}
