import { Vector3, type BufferGeometry } from 'three'
import { bar, blend, box, circle, circleLoop, trace, withHoles, type Point } from '../geometry/outline'
import { aim, curve, solidPipe, type Spot } from '../geometry/pipe'
import { combine, drill, extrude, moved, revolve, rod, sweep, tube } from '../geometry/solid'
import { grooves } from './belts'

/** Connector on the end of a cable. `at` is where it meets its counterpart, `towards` the side the cable comes from. */
export const connector = (at: Spot, towards: Spot, width = 16, depth = 12): BufferGeometry => aim(combine([
  extrude(trace(box(-width / 2, width / 2, -depth / 2, depth / 2, 2.2), [-16, 16, -12, 12], 0.8), 'y', 0.1, 15, { chamferStart: 0.6, chamferEnd: 2 }),
  extrude(trace(box(-3.4, 3.4, depth / 2 - 0.5, depth / 2 + 2.6, 0.8), [-8, 8, 0, 14], 0.6), 'y', 1, 12, { chamferEnd: 1 }),
  rod('y', 4.2, 14.5, 21, 1, 0, 14),
]), at, towards)

/** Cables in a ribbed tube, as they lie around an engine. */
export const conduit = (path: readonly Spot[], radius: number): BufferGeometry => {
  const length = new Vector3(...path[0]!).distanceTo(new Vector3(...path.at(-1)!))
  const way = path.slice(1).reduce((n, p, i) => n + new Vector3(...path[i]!).distanceTo(new Vector3(...p)), 0)
  const steps = Math.round(Math.max(way, length) / 2.6)
  return sweep(curve(path, steps), (t) => radius + (Math.round(t * steps) % 2 ? 0.55 : -0.25), 10)
}
/** A few cables wound in tape */
export const cable = (path: readonly Spot[], radius = 2.6): BufferGeometry => solidPipe(path, radius, 10)
/** Holder for a cable or a hose: a band with a foot */
export const holder = (at: Spot, axis: 'x' | 'y' | 'z', radius: number): BufferGeometry => moved(tube(axis, radius, radius + 1.8, -5, 5, 0.5, 0, 24), ...at)

/** Tube of the dipstick along a path, and the stick with its ring. The ring stands across `facing`. */
export function dipstick(path: readonly Spot[], turn = 0) {
  const end = path.at(-1)!
  const before = path.at(-2)!
  const beyond: Spot = [2 * end[0] - before[0], 2 * end[1] - before[1], 2 * end[2] - before[2]]
  const guide = () => combine([solidPipe(path, 4.6, 16, 0.4), aim(tube('y', 2.6, 6.6, 0.05, 14, 1, 0, 24), end, beyond)])
  const stick = () => {
    const ring = extrude(withHoles(trace(blend(5, circle(0, 27, 14.5), bar([0, 0], [0, 15], 5)), [-20, 20, -8, 46], 0.8), [circleLoop(0, 27, 8.6, 32)]), 'z', -3.4, 3.4, { chamferStart: 1.4, chamferEnd: 1.4 })
    return aim(combine([rod('y', 2.5, 0.2, 15, 0, 0, 14), rod('y', 7.4, 14.1, 20, 1.2, 0, 28), moved(ring, 0, 22, 0)]).rotateY(turn), end, beyond)
  }
  return { guide, stick }
}

/**
 * Compressor of the air conditioning around its own axis: a die-cast body with ribs, the block where the two pipes join, and the clutch with its pulley.
 * `ears` are long bolt holes beside the body, as [x, y from the axis].
 */
export function compressor(A: { from: number; to: number; r: number; ears: readonly Point[]; earFrom: number; earTo: number; pulley: { radius: number; x: number; half: number } }) {
  const { from, to, r, pulley: P } = A
  const middle = (from + to) / 2
  const body = () => combine([drill(combine([
    revolve([[0, from], [r * 0.62, from], [r * 0.7, from + 9], [r - 3, from + 15], [r, from + 19], [r, from + 34], [r - 4, from + 37], [r - 4, middle - 7], [r, middle - 4], [r, middle + 4], [r - 4, middle + 7], [r - 4, to - 34], [r, to - 30], [r, to - 12], [r - 7, to - 3], [r * 0.5, to], [0, to]], 'x', { segments: 72 }),
  ])), ...Array.from({ length: 7 }, (_, i) => {
    const a = (i / 7) * 2 * Math.PI + 0.3
    return moved(rod('x', 5.6, from + 16, to - 10, 1.2, 0, 18), 0, (r - 2) * Math.cos(a), (r - 2) * Math.sin(a))
  }), ...Array.from({ length: 7 }, (_, i) => {
    const a = (i / 7) * 2 * Math.PI + 0.3
    return moved(rod('x', 4, from + 12, from + 17, 0.8, 1, 6), 0, (r - 2) * Math.cos(a), (r - 2) * Math.sin(a))
  }),
  // Ears with their long holes
  ...A.ears.map(([x, y]) => drill(extrude(trace(blend(3, circle(x, y, 9), box(x - 7, x + 7, Math.sign(y) * (r - 18) - 6, Math.sign(y) * (r - 18) + 6, 2)), [x - 20, x + 20, -r - 30, r + 30]), 'z', A.earFrom, A.earTo, { chamferStart: 0.8, chamferEnd: 0.8, finish: (_, n) => (Math.abs(n.z) > 0.8 ? 1 : 0) }), moved(rod('z', 4.3, A.earFrom - 5, A.earTo + 5, 0, 1, 24), x, y, 0))),
  // Block for the pipes at the back
  extrude(trace(box(to - 52, to - 6, -17, 17, 5), [to - 60, to, -24, 24]), 'z', r - 10, r + 10, { chamferEnd: 1.5, finish: (_, n) => (n.z > 0.8 ? 1 : 0) }),
  ...[-12, 12].map((d) => moved(rod('z', 8.6, r + 9.5, r + 15, 1, 0.6, 28), to - 29 + d, 0, 0)),
  ])
  const x0 = P.x - P.half
  const x1 = P.x + P.half
  const clutch = () => combine([
    revolve([[24, x0 + 2], [P.radius - 7, x0], ...grooves(P.radius, x0, x1), [P.radius - 7, x1], [24, x1 - 1]], 'x', { segments: 88, finish: 1 }),
    extrude(withHoles(trace(circle(0, 0, P.radius - 11), [-70, 70, -70, 70]), [0, 1, 2].flatMap((k) => [circleLoop((P.radius - 24) * Math.sin(k * 2.094 + 1), (P.radius - 24) * Math.cos(k * 2.094 + 1), 5.5, 20)])), 'x', x0 - 3, x0 - 0.2, { chamferStart: 0.8, finish: 0.4 }),
    ...[0, 1, 2].map((k) => moved(rod('x', 4.2, x0 - 5, x0 - 2.9, 0.8, 1, 18), 0, (P.radius - 24) * Math.cos(k * 2.094), (P.radius - 24) * Math.sin(k * 2.094))),
    revolve([[0, x0 - 9], [8, x0 - 9], [9, x0 - 8], [15, x0 - 3], [15, x1], [12, from - 0.4], [0, from - 0.4]], 'x', { segments: 44, finish: 0.6 }),
  ])
  return { body, clutch }
}
