import { BufferGeometry } from 'three'
import type { Point } from '../../core/geometry/outline'
import { combine, drill, extrude, moved, revolve, rod, spring } from '../../core/geometry/solid'
import { firingAngle } from '../../core/kinematics'
import { finger, lifter, retainer, valve } from '../../core/parts/valves'
import { camProfile } from '../../core/valvetrain'
import { bearingHalf, journal } from './places'
import type { Side, Vr, VrValve } from './layout'

export const valveShapes = (v: VrValve) => ({
  valve: () => valve(v), spring: () => spring(8.6, 2.9, 5.8, v.springRoom - 0.05), retainer: () => retainer(v.stem, v.retainerTop), lifter: () => lifter(0, -33), finger: () => finger(v.drive),
})
/** Crank angle at which the valves of a cylinder have their full lift */
export const peakOf = (L: Vr, c: number, v: VrValve) => firingAngle(c, L.firingOrder) + 360 + v.peak

/** Camshaft around its own axis at crank angle 0. Lobes for the near and the far row take turns. */
export function vrCamshaft(L: Vr, name: 'intake' | 'exhaust', ends: { from: number; to: number; more: readonly BufferGeometry[]; bore: { radius: number; from: number; to: number } }): BufferGeometry {
  const parts: BufferGeometry[] = [rod('x', 10.5, ends.from, ends.to, 0.4, 0.3, 40), ...ends.more]
  for (const c of L.cylinders) {
    const v = L.valves[name][L.rowOf(c) as Side]
    const back = (-peakOf(L, c, v) / 2) * (Math.PI / 180)
    const loop = camProfile(v.drive).map(([z, y]): Point => [z * Math.cos(back) + y * Math.sin(back), y * Math.cos(back) - z * Math.sin(back)])
    const lobe = extrude([{ outer: loop, holes: [] }], 'x', -6, 6, { finish: (_, n) => (Math.abs(n.x) < 0.5 ? 1 : 0.4) })
    for (const k of [-1, 1]) parts.push(moved(lobe, L.cylinderX(c) + k * v.x))
  }
  const [r, h] = [journal, bearingHalf]
  for (const x of L.boltX) parts.push(revolve([[0, x - h - 0.5], [r - 1, x - h - 0.5], [r, x - h + 0.4], [r, x + h - 0.4], [r - 1, x + h + 0.5], [0, x + h + 0.5]], 'x', { segments: 72, finish: 1 }))
  const hole = rod('x', ends.bore.radius, ends.bore.from, ends.bore.to, 0, 1, 32)
  return combine(parts.map((g) => drill(g, hole)))
}
