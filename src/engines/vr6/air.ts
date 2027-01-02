import { Matrix4, type BufferGeometry, type Vector3 } from 'three'
import { bolt } from '../../core/geometry/bolt'
import { bar, blend, box, circle, circleLoop, cut, grow, overlap, trace, withHoles, type Point } from '../../core/geometry/outline'
import { letters } from '../../core/geometry/letters'
import { aim, bore, duct, pipe, plug, solidPipe, type Spot } from '../../core/geometry/pipe'
import { combine, drill, extrude, moved, revolve, rod, set, tube, weld } from '../../core/geometry/solid'
import type { Vr } from './layout'
import type { VrPorts } from './ports'

const smooth = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
type Screws = readonly (readonly [number, number, number])[]
/** Middle lines and places of everything that air and exhaust gas pass through. `lift` raises the rear chamber above the coils. */
export function vrAirways(L: Vr, P: VrPorts, lift = 0) {
  const f = P.flange
  const top = L.camY
  const inlet = (c: number): Spot[] => [[L.cylinderX(c), f.intake.y, f.intake.z + 12], [L.cylinderX(c), f.intake.y + 1, 174], [L.cylinderX(c), f.intake.y + 16, 208], [L.cylinderX(c), 352, 236], [L.cylinderX(c), top + 36, 228], [L.cylinderX(c), top + 98 + lift / 2, 176], [L.cylinderX(c), top + 122 + lift, 92], [L.cylinderX(c), top + 124 + lift, 8], [L.cylinderX(c), top + 110 + lift, -46]]
  /** Chamber that all long pipes start from, and the one behind the change-over barrel */
  const plenum = { y: top + 104 + lift, z: -84, r: 41, from: -190, to: 196 }
  const power = { y: top + 6, z: 186, r: 23, from: -186, to: 186 }
  /** Shaft of the flaps, in the short pipes between the second chamber and the long ones */
  const flap = { y: power.y + 0.8, z: power.z + 22.5, r: 2.6 }
  const throttle = { x: 196, r: 32, y: plenum.y, z: plenum.z }
  /** Two manifolds, each for three cylinders, with a catalyst below each of them */
  const cat = [1, 2].map((n) => ({ n, x: n === 1 ? -100 : 100, top: 214, low: 62, z: -186, r: 41 }))
  const runner = (c: number): Spot[] => {
    const k = cat[c <= 3 ? 0 : 1]!
    const x = L.cylinderX(c)
    const near = x + (k.x - x) * 0.25
    return [[x, f.exhaust.y, f.exhaust.z - 12], [x, f.exhaust.y, f.exhaust.z - 24], [near, f.exhaust.y - 5, f.exhaust.z - 44], [x + (k.x - x) * 0.75, f.exhaust.y - 24, k.z + 1], [k.x + (x - k.x) * 0.06, k.top + 14, k.z]]
  }
  const pipeOf = (n: 1 | 2): Spot[] => {
    const k = cat[n - 1]!
    return [[k.x, k.low - 12, k.z], [k.x, k.low - 34, k.z], [k.x + (n === 1 ? 6 : -6), k.low - 74, k.z - 2], [k.x + (n === 1 ? 10 : -10), k.low - 120, k.z - 4]]
  }
  const probes: [Spot, Spot][] = cat.flatMap((k): [Spot, Spot][] => [[[k.x, k.top + 18, k.z - 18], [k.x - 6, k.top + 30, k.z - 42]], [[k.x, k.low - 32, k.z - 18], [k.x - 4, k.low - 30, k.z - 40]]])
  return { inlet, plenum, power, flap, throttle, cat, runner, pipeOf, probes }
}
export type VrAirways = ReturnType<typeof vrAirways>

/** Overhead intake manifold with two ways of different length, throttle, and the exhaust side. */
export function vrAir(L: Vr, P: VrPorts, W: VrAirways, screws: Readonly<Record<'intake' | 'exhaust', Screws>>, change: 'barrel' | 'flaps' = 'barrel', name = 'V6') {
  const fi = P.flange.intake
  const fe = P.flange.exhaust
  const low = L.headBottom
  const xs = L.cylinders.map((c) => L.cylinderX(c))
  const plan = [-240, 260, low, L.camY + 170] as const
  const inBore = (x: number, r: number) => bar([x - fi.half, fi.y], [x + fi.half, fi.y], r)
  const outBore = (x: number, r: number) => bar([x - fe.half, fe.y], [x + fe.half, fe.y], r)
  const { plenum: N, power: Q, flap: K, throttle: T } = W
  const flaps = change === 'flaps'
  /** Ducts: wide where they wrap around the front, so that they nearly touch, and narrower over the coils */
  const ductAt = (less: number) => (at: Vector3): [number, number, number] => {
    const over = smooth(70, 34, at.z) * smooth(L.camY, L.camY + 60, at.y)
    const low = smooth(300, 236, at.y)
    const w = 30.6 - 9 * over - 6.4 * low
    return [w - less, 20.5 - 1.5 * low - less, 13 - 2 * over - less * 0.6]
  }
  /** Rear chamber: a round tank that runs out into the ducts */
  const tank = blend(14, circle(N.z, N.y, N.r), bar([N.z + 14, N.y + 8], [N.z + 42, N.y + 13], 23))
  const tankArea = [-160, 30, N.y - 70, N.y + 70] as const
  // Panel with the name, across all ducts
  const ridge: Point[] = [[40, N.y + 20], [92, N.y + 18], [140, N.y + 6.5], [166, N.y - 2]]
  const thick = (r: number) => blend(2, ...ridge.slice(1).map((p, i) => bar(ridge[i]!, p, r)))
  const between = (a: number, b: number) => (u: number) => Math.max(a - u, u - b)
  const sheet = (a: number, b: number, from: number, to: number) => overlap(cut(thick(to), thick(from)), between(a, b), (_, v) => N.y + 10 - v)
  const sheetArea = [30, 190, N.y - 10, N.y + 60] as const
  const lean = Math.atan2(ridge[1]![1] - ridge[2]![1], ridge[2]![0] - ridge[1]![0])
  const middle: Point = [(ridge[1]![0] + ridge[2]![0]) / 2, (ridge[1]![1] + ridge[2]![1]) / 2]
  const onPanel = (g: BufferGeometry, out: number) => g.applyMatrix4(new Matrix4().makeRotationX(lean - Math.PI / 2)).translate(0, middle[1] + out * Math.cos(lean), middle[0] + out * Math.sin(lean))
  const panel = () => [
    extrude(trace(sheet(44, 158, 15, 25.5), sheetArea), 'x', -187, 187, { chamferStart: 1.5, chamferEnd: 1.5 }),
    onPanel(extrude(trace(letters(name, 26, 4.6).shape, [-150, 150, -30, 30], 0.6), 'z', 0, 3.4, { chamferEnd: 0.5 }), 22.9),
  ]
  /** Dark field around the letters */
  const field = () => onPanel(extrude(trace(box(-164, 164, -23, 23, 7), [-180, 180, -40, 40]), 'z', 0, 20, { finish: 1 }), 23.5)
  const manifold = () => combine([drill(weld([
    extrude(trace(blend(7, ...xs.map((x) => inBore(x, fi.r + 6)), ...screws.intake.map(([x, u]) => circle(x, low + u, 8)), bar([xs[0]! - 15, fi.y], [xs[5]! + 15, fi.y], 7)), plan), 'z', fi.z + 1.05, fi.z + 11, { chamferEnd: 1, finish: (p, n) => (n.z < -0.8 && p.z < fi.z + 2 ? 1 : 0) }),
    ...xs.map((x) => extrude(trace(inBore(x, fi.r + 3.6), plan), 'z', fi.z + 10, fi.z + 22)), ...L.cylinders.map((c) => duct(W.inlet(c), ductAt(0), { steps: 44 })),
    extrude(trace(tank, tankArea), 'x', N.from, N.to, { chamferStart: 4, chamferEnd: 4 }), panel()[0]!, moved(rod('x', Q.r, Q.from, Q.to, 4, 0, 48), 0, Q.y, Q.z), ...xs.map((x) => solidPipe([[x, Q.y, Q.z], [x, Q.y + 1, Q.z + 30]], 16, 24)),
    moved(rod('x', T.r + 17.5, N.to - 6, N.to + 8, 1, (_, n) => (n.x > 0.8 ? 1 : 0), 64), 0, T.y, T.z),
    moved(rod('x', 13, N.from - 5, N.from + 8, 0.8, 0, 40), 0, N.y + 6, N.z), ...(flaps ? [moved(rod('x', 6.5, Q.from, xs[5]! + 20, 0.8, (_, n) => (n.x < -0.8 ? 1 : 0), 36), 0, K.y, K.z)] : []),
  ]), field(), ...xs.map((x) => extrude(trace(inBore(x, fi.r), plan), 'z', fi.z - 4, fi.z + 23)), ...L.cylinders.map((c) => duct(W.inlet(c), ductAt(3.4), { steps: 44, beyond: 4 })), extrude(trace(grow(tank, -3.6), tankArea), 'x', N.from + 4, N.to - 4), moved(rod('x', T.r, N.to - 10, N.to + 12, 0, 0, 64), 0, T.y, T.z),
  moved(rod('x', Q.r - 3.4, Q.from + 4, flaps ? Q.to - 4 : Q.to + 10, 0, 0, 48), 0, Q.y, Q.z), ...(flaps ? [moved(rod('x', K.r + 0.05, Q.from - 10, xs[5]! + 16, 0, 1, 28), 0, K.y, K.z)] : []), ...xs.map((x) => bore([[x, Q.y, Q.z], [x, Q.y + 1, Q.z + 34]], 12.4, 1, 24)), moved(rod('x', 8.05, N.from - 12, N.from + 12, 0, 1, 32), 0, N.y + 6, N.z),
  ...screws.intake.map(([x, u]) => moved(revolve([[0, fi.z - 4], [3.4, fi.z - 4], [3.4, fi.z + 11], [7.5, fi.z + 11], [7.5, fi.z + 120], [0, fi.z + 120]], 'z', { segments: 28, finish: 1 }), x, low + u, 0)), ...corners.map(([z, y]) => moved(rod('x', 2.95, N.to - 5, N.to + 12, 0, 1, 20), 0, y, z))), panel()[1]!])
  const corners: Point[] = [0.785, 2.356, 3.927, 5.498].map((a) => [T.z + 43.5 * Math.sin(a), T.y + 43.5 * Math.cos(a)])
  const gasket = () => extrude(trace(cut(blend(6, ...xs.map((x) => inBore(x, fi.r + 5))), ...xs.map((x) => inBore(x, fi.r + 0.5)), ...screws.intake.map(([x, u]) => circle(x, low + u, 3.6))), plan), 'z', fi.z + 0.05, fi.z + 1)
  const manifoldScrews = () => set(screws.intake.map(([x, u]) => moved(bolt({ thread: 6, length: 30, head: 8, headHeight: 5.5, flange: 13 }).applyMatrix4(new Matrix4().makeRotationX(-Math.PI / 2)), x, low + u, fi.z + 11.05)))
  /** Barrel that opens the short way. Drawn around its axis, closed: its windows look away from the pipes. */
  const barrel = () => drill(combine([tube('x', Q.r - 6.4, Q.r - 3.9, Q.from + 5, Q.to - 1, 0.4, 0.5, 48), rod('x', 4, Q.to - 2, Q.to + 16, 0.5, 1, 24), moved(rod('x', Q.r - 6.3, Q.to - 6, Q.to - 2, 0, 0.5, 48), 0, 0, 0)]), ...xs.map((x) => moved(rod('y', 12, -40, 0, 0, 0, 28), x, 0, 0)))
  /** Six flaps on one shaft, drawn around its axis. They close the short pipes when they stand across. */
  const flapShaft = () => combine([rod('x', K.r, Q.from - 18, xs[5]! + 15, 0.4, 1, 24), ...xs.map((x) => moved(revolve([[0, -0.9], [12.1, -0.9], [12.1, 0.9], [0, 0.9]], 'z', { segments: 48, finish: 0.4 }), x, 0, 0))])
  /** Vacuum motor at the end of the flap shaft */
  const flapMotor = () => combine([
    moved(extrude(withHoles(trace(blend(3, circle(0, 0, 7), bar([0, 0], [0, -16], 4)), [-20, 20, -30, 20], 0.5), [circleLoop(0, 0, K.r + 0.05, 24)]), 'x', Q.from - 16, Q.from - 12, { chamferEnd: 0.6, finish: 0.5 }), 0, K.y, K.z), moved(rod('x', 2.6, Q.from - 37, Q.from - 15, 0.4, 1, 18), 0, K.y - 16, K.z),
    solidPipe([[Q.from - 34, K.y - 16, K.z], [Q.from - 34, K.y - 16, K.z - 22]], 2, 14, 1), aim(revolve([[0, 0], [9, 0], [20, 5], [22, 9], [22, 15], [18, 22], [0, 26]], 'y', { segments: 52 }), [Q.from - 34, K.y - 16, K.z - 22], [Q.from - 34, K.y - 16, K.z - 90]),
  ])
  /** Vacuum motor at the end of the barrel */
  const motor = () => combine([
    moved(drill(rod('x', Q.r - 0.5, Q.to + 0.05, Q.to + 6, 0.8, 0, 48), rod('x', 4.1, Q.to - 5, Q.to + 20, 0, 1, 24)), 0, Q.y, Q.z), moved(extrude(trace(blend(3, circle(0, 0, 7), bar([0, 0], [0, -16], 4)), [-20, 20, -30, 20], 0.5), 'x', Q.to + 16.1, Q.to + 20, { chamferEnd: 0.6, finish: 0.5 }), 0, Q.y, Q.z),
    solidPipe([[Q.to + 31, Q.y - 16, Q.z], [Q.to + 31, Q.y - 16, Q.z + 26]], 2, 14, 1), moved(rod('x', 2.6, Q.to + 18, Q.to + 34, 0.4, 1, 18), 0, Q.y - 16, Q.z),
    aim(revolve([[0, 0], [9, 0], [20, 5], [22, 9], [22, 15], [18, 22], [0, 26]], 'y', { segments: 52 }), [Q.to + 31, Q.y - 16, Q.z + 26], [Q.to + 31, Q.y - 16, Q.z + 90]),
  ])
  const airSender = () => {
    const x = N.from - 5.05
    return combine([moved(revolve([[0, x - 12], [9, x - 12], [11, x - 10], [11, x], [7.9, x], [7.9, x + 9], [4, x + 10], [4, x + 22], [0, x + 22]], 'x', { segments: 40 }), 0, N.y + 6, N.z), aim(plug(10, 15, 18), [x - 7, N.y + 15, N.z], [x - 7, N.y + 60, N.z])])
  }
  // ------------------------------------------------------------ throttle, with the plate around an upright shaft
  const t0 = N.to + 8.05
  const throttleBody = () => drill(weld([
    extrude(trace(box(T.z - 35, T.z + 35, T.y - 35, T.y + 35, 10), [-140, -30, L.camY, L.camY + 170]), 'x', t0, t0 + 9, { finish: (_, n) => (n.x < -0.8 ? 1 : 0) }), moved(rod('x', T.r + 4.5, t0 + 2, t0 + 54, 1, 0.4, 64), 0, T.y, T.z), moved(rod('x', T.r + 7.5, t0 + 48, t0 + 54, 1, 0.5, 64), 0, T.y, T.z),
    extrude(trace(blend(5, box(T.z - 62, T.z - 26, T.y - 24, T.y + 24, 9), circle(T.z, T.y, T.r + 4)), [-160, -30, L.camY, L.camY + 170]), 'x', t0 + 15, t0 + 44, { chamferStart: 1.5, chamferEnd: 1.5 }),
  ]), moved(rod('x', T.r, t0 - 5, t0 + 60, 0, 2, 72), 0, T.y, T.z), moved(rod('z', 4.2, T.z - 42, T.z + 36, 0, 1, 32), t0 + 28, T.y, 0), ...corners.map(([z, y]) => moved(rod('x', 3, t0 - 5, t0 + 20, 0, 1, 24), 0, y, z)))
  const throttleLid = () => combine([extrude(trace(box(T.z - 62, T.z - 41, T.y - 22, T.y + 22, 8), [-160, -30, L.camY, L.camY + 170]), 'x', t0 + 44.05, t0 + 53, { chamferEnd: 2 }), aim(plug(20, 11, 18), [t0 + 30, T.y, T.z - 62.1], [t0 + 30, T.y, T.z - 100])])
  const throttlePlate = () => combine([revolve([[0, -1], [T.r - 0.35, -1], [T.r - 0.2, 0], [T.r - 0.35, 1], [0, 1]], 'x', { segments: 72, finish: 1 }), rod('z', 4, -36, 34, 0.4, 1, 24)])
  const throttleScrews = () => set(corners.map(([z, y]) => bolt({ thread: 5.6, length: 20, head: 7.5, headHeight: 5, flange: 9.6 }).applyMatrix4(new Matrix4().makeRotationZ(Math.PI / 2)).translate(t0 + 9.05, y, z)))
  const airPipe = () => pipe([[t0 + 54.05, T.y, T.z], [t0 + 74, T.y, T.z], [t0 + 96, T.y - 6, T.z + 12], [t0 + 108, T.y - 16, T.z + 36]], 37, 33.5, 40)

  // ------------------------------------------------------------ exhaust manifolds and catalysts
  const own = (n: 1 | 2) => L.cylinders.filter((c) => (n === 1 ? c <= 3 : c > 3))
  const studs = (n: 1 | 2) => screws.exhaust.filter(([x]) => (n === 1 ? x < 0 : x > 0))
  const flangeOut = { near: fe.z - 1.55, far: fe.z - 11 }
  const collar = (k: VrAirways['cat'][number]): Point[] => [0.6, 2.7, 4.8].map((a) => [k.x + 50 * Math.sin(a), k.z + 50 * Math.cos(a)])
  const ringArea = (k: VrAirways['cat'][number]) => [k.x - 70, k.x + 70, k.z - 70, k.z + 70] as const
  const exhaustManifold = (n: 1 | 2) => {
    const k = W.cat[n - 1]!
    const cs = own(n)
    return drill(weld([
      extrude(trace(blend(7, ...cs.map((c) => outBore(L.cylinderX(c), fe.r + 7)), ...studs(n).map(([x, u]) => circle(x, low + u, 10)), bar([L.cylinderX(cs[0]!), fe.y], [L.cylinderX(cs[2]!), fe.y], 9)), plan), 'z', flangeOut.far, flangeOut.near, { chamferStart: 1, finish: (p, q) => (q.z > 0.8 && p.z > flangeOut.near - 1 ? 1 : 0) }),
      ...cs.map((c) => extrude(trace(outBore(L.cylinderX(c), fe.r + 3), plan), 'z', fe.z - 22, flangeOut.far + 1)), ...cs.map((c) => solidPipe(W.runner(c), 15.5, 28)), moved(revolve([[0, k.top], [34, k.top], [34, k.top + 14], [28, k.top + 26], [0, k.top + 30]], 'y', { segments: 56 }), k.x, 0, k.z),
      extrude(withHoles(trace(blend(6, circle(k.x, k.z, 40), ...collar(k).map((p) => circle(...p, 9))), ringArea(k)), collar(k).map((p) => circleLoop(...p, 4.05, 24))), 'y', k.top, k.top + 9, { finish: 0.5 }), solidPipe(W.probes[(n - 1) * 2]!, 10.5, 28),
    ]), ...cs.map((c) => extrude(trace(outBore(L.cylinderX(c), fe.r), plan), 'z', fe.z - 24, fe.z + 2)), ...cs.map((c) => bore(W.runner(c), 11.6, 3, 24)), moved(revolve([[0, k.top - 4], [29, k.top - 4], [29, k.top + 13], [23, k.top + 22], [0, k.top + 25]], 'y', { segments: 48 }), k.x, 0, k.z), bore(W.probes[(n - 1) * 2]!, 9.05, 2.5, 28),
    ...studs(n).map(([x, u]) => moved(revolve([[0, fe.z - 60], [9, fe.z - 60], [9, flangeOut.far], [4.4, flangeOut.far], [4.4, fe.z + 2], [0, fe.z + 2]], 'z', { segments: 28 }), x, low + u, 0)))
  }
  const exhaustGasket = () => extrude(trace(cut(blend(6, ...xs.map((x) => outBore(x, fe.r + 6))), ...xs.map((x) => outBore(x, fe.r + 0.6)), ...screws.exhaust.map(([x, u]) => circle(x, low + u, 4.6))), plan), 'z', fe.z - 1.5, fe.z - 0.05, { finish: 0.4 })
  const exhaustNuts = (n: 1 | 2) => set(studs(n).map(([x, u]) => moved(combine([
    revolve([[0, fe.z + 14.5], [4, fe.z + 14.5], [4, flangeOut.far - 12], [3.4, flangeOut.far - 13], [0, flangeOut.far - 13]], 'z', { segments: 24, finish: 1 }), extrude([{ outer: circleLoop(0, 0, 7.4, 6), holes: [circleLoop(0, 0, 4.02, 24)] }], 'z', flangeOut.far - 8.5, flangeOut.far - 0.05, { chamferStart: 0.7, finish: 1 }),
  ]), x, low + u, 0)))
  const catalyst = (n: 1 | 2) => {
    const k = W.cat[n - 1]!
    const can = (r: number) => moved(revolve([[0, k.low - 16], [26 + r - k.r, k.low - 16], [r, k.low + 2], [r, k.top - 34], [33 + r - k.r, k.top - 12], [33 + r - k.r, k.top - 0.05], [0, k.top - 0.05]], 'y', { segments: 72, finish: 0.5 }), k.x, 0, k.z)
    return drill(weld([can(k.r), extrude(withHoles(trace(blend(6, circle(k.x, k.z, 40), ...collar(k).map((p) => circle(...p, 9))), ringArea(k)), collar(k).map((p) => circleLoop(...p, 4.4, 24))), 'y', k.top - 8, k.top - 0.05, { finish: 0.5 }), solidPipe(W.pipeOf(n), 25, 36, 0.5), solidPipe(W.probes[(n - 1) * 2 + 1]!, 10.5, 28)]),
      moved(revolve([[0, k.low - 20], [23.6, k.low - 20], [23.6, k.low - 15], [k.r - 2.2, k.low + 3], [k.r - 2.2, k.top - 35], [30.5, k.top - 13], [30.5, k.top + 3], [0, k.top + 3]], 'y', { segments: 72 }), k.x, 0, k.z), bore(W.pipeOf(n), 22.6, 6, 36), bore(W.probes[(n - 1) * 2 + 1]!, 9.05, 2.5, 28))
  }
  const core = (n: 1 | 2) => {
    const k = W.cat[n - 1]!
    return moved(extrude([{ outer: circleLoop(0, 0, k.r - 2.6, 72), holes: Array.from({ length: 7 }, (_, i) => Array.from({ length: 7 }, (_, j): Point => [(i - 3) * 9.6, (j - 3) * 9.6])).flat().filter(([a, b]) => Math.hypot(a, b) < k.r - 9).map(([a, b]) => circleLoop(a, b, 3.5, 8)) }], 'y', k.low + 6, k.top - 37), k.x, 0, k.z)
  }
  const catNuts = (n: 1 | 2) => set(collar(W.cat[n - 1]!).map(([x, z]) => moved(bolt({ thread: 7.9, length: 15, head: 13, headHeight: 7, flange: 16.5 }), x, W.cat[n - 1]!.top - 8.05, z)))
  const probe = (i: 0 | 1 | 2 | 3) => {
    const [a, b] = W.probes[i]!
    return aim(combine([revolve([[0, -20], [4, -20], [5, -18], [5, -6], [9, -5], [9, 0.05], [0, 0.05]], 'y', { segments: 32, finish: 1 }), extrude([{ outer: circleLoop(0, 0, 12, 6), holes: [] }], 'y', 0.05, 8, { chamferStart: 0.8, chamferEnd: 0.8, finish: 1 }), revolve([[0, 7.9], [8.5, 7.9], [8.5, 30], [6.5, 33], [6.5, 40], [0, 40]], 'y', { segments: 32, finish: 0.7 }), solidPipe([[0, 39, 0], [0, 54, 0], [5, 70, 3]], 2.8, 14)]), b, [2 * b[0] - a[0], 2 * b[1] - a[1], 2 * b[2] - a[2]])
  }
  return { manifold, gasket, manifoldScrews, barrel: flaps ? flapShaft : barrel, motor: flaps ? flapMotor : motor, airSender, throttleBody, throttleLid, throttlePlate, throttleScrews, airPipe, exhaustManifold, exhaustGasket, exhaustNuts, catalyst, core, catNuts, probe, throttleAt: { x: t0 + 28, y: T.y, z: T.z } }
}
