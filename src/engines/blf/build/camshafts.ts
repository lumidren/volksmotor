import { BufferGeometry } from 'three'
import type { Point } from '../../../core/geometry/outline'
import { combine, drill, extrude, moved, revolve, rod } from '../../../core/geometry/solid'
import { firingAngle } from '../../../core/kinematics'
import { camProfile } from '../../../core/valvetrain'
import { layout as L, type ValveSide } from './layout'

const journal = 18
/** Middle and half width of each bearing. The inlet shaft has the pump cam where its fourth bearing would be. */
export const bearings = {
  intake: [[-172, 9], [-82, 7], [0, 7], [165, 9]],
  exhaust: [[-172, 9], [-82, 7], [0, 7], [82, 7], [165, 9]],
} as const
/** Double cam for the fuel pump, on the inlet camshaft. */
export const pumpCam = { x: 82, half: 7.5, base: 12.5, lift: 3.5 }

/** Camshaft around its own axis, in the position it has at crank angle 0. */
export function buildCamshaft(v: ValveSide): BufferGeometry {
  const profile = camProfile(v.drive)
  const parts: BufferGeometry[] = []
  for (const c of L.cylinders) {
    // Full lift comes at this crank angle; the lobe is set back by half of it
    const peak = firingAngle(c, L.firingOrder) + 360 + v.peak
    const back = (-peak / 2) * (Math.PI / 180)
    const loop = profile.map(([z, y]): Point => [z * Math.cos(back) + y * Math.sin(back), y * Math.cos(back) - z * Math.sin(back)])
    const lobe = extrude([{ outer: loop, holes: [] }], 'x', -6, 6, { finish: (_, n) => (Math.abs(n.x) < 0.5 ? 1 : 0.4) })
    for (const k of [-1, 1]) parts.push(moved(lobe, L.cylinderX(c) + k * v.x))
  }
  for (const [x, half] of bearings[v.name]) {
    parts.push(revolve([[0, x - half - 0.6], [journal - 1, x - half - 0.6], [journal, x - half + 0.4], [journal, x + half - 0.4], [journal - 1, x + half + 0.6], [0, x + half + 0.6]], 'x', { segments: 72, finish: 1 }))
  }
  // Shaft between the cams, nose for the sprocket, thrust collar and slot at the rear
  parts.push(rod('x', 11, -181, 174, 0, 0.3, 40))
  const nose = revolve(
    [[0, -180], [13, -180], [13, -204.9], [5.1, -204.9], [5.1, -182], [0, -180.5]],
    'x', { segments: 48, finish: 1 },
  )
  parts.push(nose)
  if (v.name === 'intake') {
    const { x, half, base, lift } = pumpCam
    const loop = Array.from({ length: 160 }, (_, i): Point => {
      const a = (i / 160) * Math.PI * 2
      const r = base + lift * (0.5 + 0.5 * Math.cos(2 * a))
      return [r * Math.sin(a), r * Math.cos(a)]
    })
    parts.push(extrude([{ outer: loop, holes: [] }], 'x', x - half, x + half, { finish: 1 }))
  }
  // Off-centre hole that takes the setting tool
  const rear = revolve([[0, 173], [journal - 1, 173], [journal - 1, 180], [0, 180]], 'x', { segments: 60, finish: 1 })
  parts.push(drill(rear, rod('x', 6, 174, 184, 0, 1, 24), moved(rod('x', 2.6, 175, 184, 0, 1, 16), 0, 9, 7)))
  return combine(parts)
}
