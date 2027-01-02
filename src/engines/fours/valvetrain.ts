import { BufferGeometry } from 'three'
import type { Point } from '../../core/geometry/outline'
import { combine, drill, extrude, moved, revolve, rod, spring } from '../../core/geometry/solid'
import { firingAngle } from '../../core/kinematics'
import { finger, lifter, retainer, valve } from '../../core/parts/valves'
import { camProfile } from '../../core/valvetrain'
import type { Four, ValveSide } from './layout'

export const valveParts = (v: ValveSide) => ({
  valve: () => valve(v),
  spring: () => spring(8.6, 2.9, 5.8, v.springRoom - 0.05),
  retainer: () => retainer(v.stem, v.retainerTop),
  lifter: () => lifter(0, -33),
  finger: () => finger(v.drive),
})

/** Crank angle at which a valve has its full lift */
export const peakOf = (L: Four, cylinder: number, v: ValveSide) => firingAngle(cylinder, L.firingOrder) + 360 + v.peak

export interface ShaftSpec {
  /** Plain shaft between the cams, and where it starts and ends */
  core: number
  from: number
  to: number
  journal: number
  bearings: readonly (readonly [number, number])[]
  /** Cam with several lobes for a pump */
  pump?: { x: number; half: number; base: number; lift: number; lobes: number }
  ends: readonly BufferGeometry[]
  bore?: { radius: number; from: number; to: number }[]
}
/** Height of a flat tappet above the camshaft, for a camshaft angle in radians. */
export const tappetHeight = (p: { base: number; lift: number; lobes: number }, angle: number) => p.base + p.lift * (0.5 + 0.5 * Math.cos(p.lobes * angle))

/** Camshaft around its own axis, in the position it has at crank angle 0. */
export function camshaft(L: Four, v: ValveSide, S: ShaftSpec): BufferGeometry {
  const profile = camProfile(v.drive)
  const parts: BufferGeometry[] = [rod('x', S.core, S.from, S.to, 0.4, 0.3, 40), ...S.ends]
  for (const c of L.cylinders) {
    const back = (-peakOf(L, c, v) / 2) * (Math.PI / 180)
    const loop = profile.map(([z, y]): Point => [z * Math.cos(back) + y * Math.sin(back), y * Math.cos(back) - z * Math.sin(back)])
    const lobe = extrude([{ outer: loop, holes: [] }], 'x', -6, 6, { finish: (_, n) => (Math.abs(n.x) < 0.5 ? 1 : 0.4) })
    for (const k of [-1, 1]) parts.push(moved(lobe, L.cylinderX(c) + k * v.x))
  }
  const r = S.journal
  for (const [x, half] of S.bearings) parts.push(revolve([[0, x - half - 0.5], [r - 1, x - half - 0.5], [r, x - half + 0.4], [r, x + half - 0.4], [r - 1, x + half + 0.5], [0, x + half + 0.5]], 'x', { segments: 72, finish: 1 }))
  if (S.pump) {
    const p = S.pump
    const loop = Array.from({ length: 240 }, (_, i): Point => {
      const a = (i / 240) * Math.PI * 2
      const h = tappetHeight(p, a)
      const slope = (tappetHeight(p, a + 1e-4) - tappetHeight(p, a - 1e-4)) / 2e-4
      return [h * Math.sin(a) + slope * Math.cos(a), h * Math.cos(a) - slope * Math.sin(a)]
    })
    parts.push(extrude([{ outer: loop, holes: [] }], 'x', p.x - p.half, p.x + p.half, { finish: 1 }))
  }
  const holes = (S.bore ?? []).map((b) => rod('x', b.radius, b.from, b.to, 0, 1, 32))
  return combine(holes.length ? parts.map((g) => drill(g, ...holes)) : parts)
}
