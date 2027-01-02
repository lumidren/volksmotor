import { BufferGeometry, Matrix4 } from 'three'
import { bolt } from '../../core/geometry/bolt'
import { box, circleLoop, trace, type Point } from '../../core/geometry/outline'
import { aim, plug, type Spot } from '../../core/geometry/pipe'
import { combine, extrude, moved, revolve } from '../../core/geometry/solid'

/** Knock sensor with its screw on a boss of the intake side. */
export const knock = (x: number, y: number, face: number) => combine([
  revolve([[4.3, 0.05], [13.5, 0.05], [14, 1], [14, 13], [12, 14], [4.3, 14]], 'z', { segments: 44 }), aim(plug(16, 11, 20), [0, 12, 7], [0, 60, 9]),
  moved(bolt({ thread: 8, length: 30, head: 13, headHeight: 8, flange: 17 }).applyMatrix4(new Matrix4().makeRotationX(-Math.PI / 2)), 0, 0, 14.05),
]).translate(x, y, face)
/** Ring with 60 teeth less two on the crankshaft, for the speed sender. */
export const senderRing = () => {
  const loop: Point[] = []
  for (let i = 0; i < 60; i++) for (const [t, r] of i > 57 ? ([[0, 49.5], [0.5, 49.5]] as const) : ([[0, 49.5], [0.02, 52.4], [0.5, 52.4], [0.52, 49.5]] as const)) loop.push([r * Math.sin(((i + t) / 60) * 2 * Math.PI), r * Math.cos(((i + t) / 60) * 2 * Math.PI)])
  return extrude([{ outer: loop.reverse(), holes: [circleLoop(0, 0, 42.03, 96)] }], 'x', 207, 209.5, { finish: 1 })
}
/** Engine speed sender G28, pointing at the ring. */
export function g28(): BufferGeometry {
  const a = 2.1
  const out = (r: number): Spot => [208.5, r * Math.cos(a), r * Math.sin(a)]
  return combine([
    aim(revolve([[0, 0], [2.3, 0], [2.3, 40], [0, 40]], 'y', { segments: 24 }), out(53.2), out(120)),
    aim(extrude(trace(box(-2.3, 2.3, -10, 10, 1.2), [-8, 8, -14, 14], 0.5), 'y', 0, 12, { chamferStart: 0.5, chamferEnd: 0.5 }), out(100), out(140)),
  ])
}
