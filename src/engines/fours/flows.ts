import { Vector3 } from 'three'
import type { EngineView } from '../../core/engineView'
import type { Chamber } from '../../core/fire'
import { firingAngle, pinHeight } from '../../core/kinematics'
import { valveLift } from '../../core/valvetrain'
import { crankThrowOffset, type Four, type ValveSide } from './layout'
import type { Ports } from './ports'

export type P3 = readonly [number, number, number]
export const back = (path: readonly P3[]): P3[] => [...path].reverse()
export const shift = (path: readonly P3[], x: number, y = 0, z = 0): P3[] => path.map((p) => [p[0] + x, p[1] + y, p[2] + z])

/** How far something is open right now, for the 2.0 litre engines. */
export const openings = (L: Four, pumpStrokes: number) => (gate: string, view: EngineView): number => {
  const [kind, number] = gate.split(/-(?=\d$)/)
  const lift = (v: ValveSide, c: number, early: number) => valveLift(view.angle + early - firingAngle(c, L.firingOrder) - 360 - v.peak, v.drive) / v.drive.maxLift
  const own = (c: number) => (((view.angle - firingAngle(c, L.firingOrder)) % 720) + 720) % 720
  if (kind === 'intake') return lift(L.intake, Number(number), view.state.advance * 2)
  if (gate === 'exhaust') return Math.max(...L.cylinders.map((c) => lift(L.exhaust, c, 0)))
  if (kind === 'exhaust') return lift(L.exhaust, Number(number), 0)
  if (gate === 'throttle') return view.drive.turning ? Math.max(0.12, view.drive.load) : 0
  if (kind === 'inject') return own(Number(number)) > 418 && own(Number(number)) < 462 ? 1 : 0
  if (kind === 'thermostat') return view.state.thermostats[Number(number) - 1] ?? 0
  const stroke = Math.sin(((view.angle / 2 + view.state.advance) * pumpStrokes * Math.PI) / 180)
  return gate === 'pump-out' ? Math.max(0, stroke) : Math.max(0, -stroke)
}

/** Places for fire, spray and smoke, taken from the same numbers as the metal around them. */
export const chambersOf = (L: Four, ports: Ports): Chamber[] => L.cylinders.map((c) => {
  const x = L.cylinderX(c)
  const roof = L.headBottom + L.roofHeight(L.ridge)
  return { x, radius: L.boreRadius - 0.5, roof: roof + 1, spark: new Vector3(x, roof - 3, 0), injector: ports.injectorAt(x, 0), spray: new Vector3(0, -0.52, -0.854) }
})
/** Height of the crown's flat rim. */
export const crownAt = (L: Four) => (cylinder: number, degrees: number): number => pinHeight(degrees + crankThrowOffset(cylinder), L.crankRadius, L.rodLength) + L.pinToCrown - 3
