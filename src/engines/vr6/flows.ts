import { Vector3 } from 'three'
import type { EngineView } from '../../core/engineView'
import type { Chamber } from '../../core/fire'
import type { Run } from '../../core/flows'
import { firingAngle } from '../../core/kinematics'
import { valveLift } from '../../core/valvetrain'
import type { P3 } from '../fours/flows'
import type { VrAirways } from './air'
import { jacketRadius, waterHolesOf } from './block'
import type { Side, Vr, VrValve } from './layout'
import type { VrPorts } from './ports'
import { peakOf } from './valvetrain'

/** How far something is open right now. `inject` is the part of the cycle in which an injector sprays, counted from the firing top dead centre of its cylinder. */
export const vrOpenings = (L: Vr, inject: readonly [number, number], pumpStrokes = 0) => (gate: string, view: EngineView): number => {
  const [kind, number] = gate.split(/-(?=\d$)/)
  const lift = (name: 'intake' | 'exhaust', c: number) => {
    const v = L.valves[name][L.rowOf(c) as Side]
    return valveLift(view.angle + (name === 'intake' ? view.state.advance * 2 : 0) - peakOf(L, c, v), v.drive) / v.drive.maxLift
  }
  const n = Number(number)
  if (kind === 'intake') return lift('intake', n)
  // The short way opens together with the barrel
  if (kind === 'short') return lift('intake', n) * (1 - view.state.flaps)
  if (kind === 'exhaust') return lift('exhaust', n)
  if (kind === 'bank') return Math.max(...L.cylinders.filter((c) => (n === 1 ? c < 4 : c > 3)).map((c) => lift('exhaust', c)))
  if (gate === 'throttle') return view.drive.turning ? Math.max(0.12, view.drive.load) : 0
  if (kind === 'inject') {
    const own = (((view.angle - firingAngle(n, L.firingOrder)) % 720) + 720) % 720
    return own > inject[0] && own < inject[1] ? 1 : 0
  }
  if (kind === 'thermostat') return view.state.thermostats[n - 1] ?? 0
  const stroke = Math.sin((view.angle * pumpStrokes * Math.PI) / 180)
  return gate === 'pump-out' ? Math.max(0, stroke) : Math.max(0, -stroke)
}

/** Places for fire and smoke. `injector` is missing when the fuel is sprayed into the ports. */
export const vrChambers = (L: Vr, P: VrPorts, injector?: (c: number) => { at: Vector3; towards: Vector3 }): Chamber[] => L.cylinders.map((c) => {
  const s = L.rowOf(c)
  const tip = new Vector3(0, 9, 0).applyMatrix4(P.plugAt(s, L.cylinderX(c), -12))
  const spray = injector?.(c)
  return { x: L.cylinderX(c), radius: L.boreRadius - 0.5, roof: L.headBottom + L.roofHeight(1, L.ridge) + 1, spark: tip, foot: L.axisZ(s, 0), lean: s * Math.tan(L.half), ...(spray ? { injector: spray.at, spray: spray.towards } : {}) }
})
export const vrCrownAt = (L: Vr) => (cylinder: number, degrees: number): number => L.motion(cylinder, degrees).crown - 1

/** From a runner through the port to both valves of a cylinder */
export const port = (L: Vr, P: VrPorts, name: 'intake' | 'exhaust', c: number, k: number): P3[] => P.portPath(L.valves[name][L.rowOf(c) as Side] as VrValve, L.cylinderX(c), k, 2).map((p) => p.toArray() as P3)
/** Exhaust gas from the valves to the open end of each pipe */
export const vrExhaust = (L: Vr, P: VrPorts, W: VrAirways): Run[] => [
  ...L.cylinders.flatMap((c) => [-1, 1].map((k): Run => ({ flow: 'exhaust', gate: `exhaust-${c}`, through: /^exhaust-(valve|manifold-gasket)/, path: [...port(L, P, 'exhaust', c, k), ...W.runner(c).slice(1)] }))),
  ...W.cat.map((k): Run => ({ flow: 'exhaust', gate: `bank-${k.n}`, through: /^catalyst-core-\d$/, path: [[k.x, k.top + 14, k.z], [k.x, k.top, k.z], [k.x, k.low, k.z], ...W.pipeOf(k.n as 1 | 2)] })),
]

/** Coolant around the cylinders. It rises on the outer side of each bore. */
export function vrJacket(L: Vr, duct: readonly P3[], branch: readonly P3[], low = 160): Run[] {
  const radius = jacketRadius(L)
  const ring = (c: number, degrees: number, y: number): P3 => {
    const s = L.rowOf(c)
    const a = (degrees * Math.PI) / 180
    return [L.cylinderX(c) + radius * Math.cos(a), y, s * (L.axisZ(1, y) + radius * Math.sin(a))]
  }
  /** Angle from the middle of a cylinder to its neighbour in the other row, and to both places where their jackets meet */
  const next = (Math.atan2(2 * L.axisZ(1, low), L.spacing) * 180) / Math.PI
  const wing = (Math.acos(Math.hypot(L.spacing, 2 * L.axisZ(1, low)) / 2 / radius) * 180) / Math.PI
  const arc = (c: number, from: number, to: number, y0: number, y1: number): P3[] => {
    const n = Math.max(2, Math.ceil(Math.abs(to - from) / 12))
    return Array.from({ length: n + 1 }, (_, i) => ring(c, from + ((to - from) * i) / n, y0 + (y1 - y0) * Math.min(1, (1.3 * i) / n)))
  }
  /** The bores and the middle head bolts part the jacket in two. Each way passes one cylinder on its outer side and the next one on its inner side. */
  const outer = (c: number, to = wing - next - 360) => arc(c, next - 180 - wing, to, low, low)
  const inner = (c: number) => arc(c, next - 180 + wing, -next - wing, low, low)
  const rise = (c: number): P3[] => {
    const way = c === 6 ? arc(6, -156, -312, low, L.deck - 22) : arc(c, -156, -228, low, L.deck - 22)
    const [x, z] = waterHolesOf(L).find(([a, b]) => b * L.rowOf(c) > 0 && (a - L.cylinderX(c)) * (c === 6 ? 1 : -1) > 0)!
    return [...way, ...[-15, 3, 20].map((h): P3 => [x, L.deck + h, z])]
  }
  return [
    { flow: 'coolant', path: [...duct, ring(1, -117, 172), ring(1, -100, low + 2), ring(1, -next - wing, low), ...outer(2), ...inner(3), ...outer(4), ...inner(5), ...outer(6, -312)], through: /^coolant-pump-impeller$/ },
    { flow: 'coolant', path: [...branch, ring(1, -168, 172), ...outer(1).slice(3), ...inner(2), ...outer(3), ...inner(4), ...outer(5), ...inner(6)], through: /^coolant-pump-impeller$/ },
    ...L.cylinders.map((c): Run => ({ flow: 'coolant', path: rise(c), through: /^head-gasket$/ })),
  ]
}

