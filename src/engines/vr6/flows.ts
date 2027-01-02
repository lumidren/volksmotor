import { Vector3 } from 'three'
import type { EngineView } from '../../core/engineView'
import type { Chamber } from '../../core/fire'
import type { Run } from '../../core/flows'
import { firingAngle } from '../../core/kinematics'
import { valveLift } from '../../core/valvetrain'
import { back, type P3 } from '../fours/flows'
import { vrCooling } from './cooling'
import { pumpBranch, pumpDuct, ribbed } from './front'
import type { VrAirways } from './air'
import { jacketRadius, waterHolesOf } from './block'
import type { Side, Vr, VrValve } from './layout'
import type { VrPorts } from './ports'
import { peakOf } from './valvetrain'

/** How far something is open right now. `inject` is the part of the cycle in which an injector sprays, counted from the firing top dead centre of its cylinder. `plunger` is the speed of the fuel pump's plunger, 1 at its fastest way up. */
export const vrOpenings = (L: Vr, inject: readonly [number, number], plunger: (view: EngineView) => number = () => 0) => (gate: string, view: EngineView): number => {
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
  const stroke = plunger(view)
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
    const [x, z] = waterHolesOf(L).find(([a, b]) => b * L.rowOf(c) > 0 && (a - L.cylinderX(c)) * (c === 6 ? 1 : -1) > 0 && Math.abs(a - L.cylinderX(c)) < L.spacing)!
    return [...way, ...[-15, 3, 20].map((h): P3 => [x, L.deck + h, z])]
  }
  return [
    { flow: 'coolant', path: [...duct, ring(1, -117, 172), ring(1, -100, low + 2), ring(1, -next - wing, low), ...outer(2), ...inner(3), ...outer(4), ...inner(5), ...outer(6, -312)], through: /^coolant-pump-impeller$/ },
    { flow: 'coolant', path: [...branch, ring(1, -168, 172), ...outer(1).slice(3), ...inner(2), ...outer(3), ...inner(4), ...outer(5), ...inner(6)], through: /^coolant-pump-impeller$/ },
    ...L.cylinders.map((c): Run => ({ flow: 'coolant', path: rise(c), through: /^head-gasket$/ })),
  ]
}


/** Ways through the head, found by a search for open space in the model. The tests check them again. */
const nearWay: P3[] = [[195, 265, 80], [203, 275, 73], [195, 285, 63], [185, 287, 58], [165, 287, 55], [145, 287, 53], [135, 280, 50], [125, 270, 58], [115, 267, 68], [95, 267, 68], [85, 267, 68], [78, 270, 68], [70, 275, 65], [60, 285, 58], [50, 290, 58], [30, 292, 58], [10, 290, 58], [0, 282, 65], [-5, 272, 72], [-20, 267, 75], [-50, 267, 75], [-60, 275, 65], [-70, 285, 58], [-80, 290, 58], [-100, 292, 58], [-120, 290, 58], [-130, 282, 65], [-135, 272, 72], [-150, 267, 65], [-160, 270, 63], [-170, 267, 53], [-180, 267, 50], [-190, 270, 43], [-200, 280, 33], [-210, 285, 25]]
const farWay: P3[] = [[65, 265, -80], [60, 275, -70], [65, 285, -60], [65, 292, -50], [65, 292, -30], [63, 295, -20], [53, 297, -10], [43, 297, -7], [13, 297, -7], [3, 295, -17], [-7, 292, -27], [-12, 292, -37], [-20, 292, -47], [-30, 292, -55], [-50, 290, -55], [-60, 287, -62], [-67, 277, -71], [-69, 275, -70], [-65, 285, -60], [-65, 292, -50], [-65, 292, -30], [-67, 295, -20], [-77, 297, -10], [-87, 297, -7], [-117, 297, -7], [-127, 295, -17], [-137, 292, -27], [-142, 292, -37], [-150, 292, -47], [-160, 292, -55], [-180, 290, -55], [-190, 287, -62], [-200, 280, -70], [-200, 270, -60], [-202, 272, -40], [-205, 275, -20], [-207, 280, 10], [-212, 284, 22]]

/** Coolant from the pump round the cylinders, through the head, past the thermostat housing and back */
export function vrCoolant(L: Vr): Run[] {
  const C = vrCooling(L)
  /** Hole beside the last cylinder, where the longest way through the head begins */
  const last = waterHolesOf(L).reduce((a, b) => (b[0] > a[0] ? b : a))
  const { y: hy, z: hz } = C.at
  const wheel: P3[] = [[-213, 177, 100], [-213, 176, 84], [-217, 176, ribbed.pump[0]]]
  return [
    ...vrJacket(L, [[-217, 176, ribbed.pump[0]], ...(pumpDuct as P3[])], [[-217, 176, ribbed.pump[0]], pumpDuct[0]! as P3, ...(pumpBranch as P3[])]),
    { flow: 'coolant', path: [[last[0], 266, last[1]], ...nearWay.slice(1)] }, { flow: 'coolant', path: farWay },
    { flow: 'coolant', path: [[-210, 285, 25], [-222, hy, hz], [-236, hy, hz + 4], ...(C.ways.down as P3[]).slice(1), ...wheel], through: /^(coolant-pump-impeller|thermostat(-spring)?|sensor-g62)$/ },
    // To the radiator and back, when the thermostat is open
    { flow: 'coolant', gate: 'thermostat-1', path: [[-236, hy, hz], ...(C.ways.out as P3[]).slice(2)], through: /^sensor-g62$/ },
    { flow: 'coolant', gate: 'thermostat-1', path: [...(C.ways.back as P3[]), [-238, hy + 2, hz + 8]], through: /^thermostat(-spring)?$/ },
  ]
}

/** Air through the throttle into the long pipes, and from the second chamber through the short ones */
export function vrAir(L: Vr, P: VrPorts, W: VrAirways, change: RegExp): Run[] {
  const { plenum: N, power: Q, throttle: T } = W
  const t0 = N.to + 8.05
  return [
    { flow: 'air', gate: 'throttle', through: /^throttle-plate$/, path: [[t0 + 108, T.y - 16, T.z + 36], [t0 + 96, T.y - 6, T.z + 12], [t0 + 74, T.y, T.z], [t0 + 28, T.y, T.z], [N.to - 20, N.y, N.z], [-160, N.y, N.z]] },
    ...L.cylinders.flatMap((c) => [-1, 1].map((k): Run => {
      const x = L.cylinderX(c)
      const near = (p: P3): P3 => [p[0] + k * 5, p[1], p[2]]
      const line = back(W.inlet(c) as P3[])
      return { flow: 'air', gate: `intake-${c}`, through: /^intake-valve/, path: [[x + k * 5, N.y, N.z], ...line.slice(0, -1).map(near), ...back(port(L, P, 'intake', c, k))] }
    })),
    // The short way, from the second chamber through the open barrel
    ...L.cylinders.map((c): Run => {
      const x = L.cylinderX(c)
      return { flow: 'air', gate: `short-${c}`, through: change, path: [[x, Q.y, Q.z], [x, Q.y, Q.z + 24], [x, Q.y - 6, Q.z + 44], [x, 352, 234], [x, P.flange.intake.y + 16, 208]] }
    }),
  ]
}
