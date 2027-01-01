import { BufferGeometry, Matrix4, Vector3 } from 'three'
import { bolt } from '../../../core/geometry/bolt'
import { blend, box, circle, circleLoop, trace, withHoles } from '../../../core/geometry/outline'
import { aim, plug, type Spot } from '../../../core/geometry/pipe'
import { combine, extrude, moved, revolve, sweep } from '../../../core/geometry/solid'
import { senderG62 as at62 } from './cooling'
import { top } from './layout'

const low = top.headBottom
/** Spark plug in its well, for a cylinder at x = 0. */
export function buildSparkPlug(): { metal: BufferGeometry; ceramic: BufferGeometry } {
  const seat = low + 31.05
  const metal = combine([
    revolve([[2.6, low + 13.5], [6.2, low + 13.5], [6.95, low + 14.5], [6.95, seat - 0.9], [9.6, seat], [9.6, seat + 7], [7.6, seat + 8], [7.6, seat + 11], [5.05, seat + 12], [5.05, low + 24], [2.6, low + 22]], 'y', { segments: 40, finish: 0.8 }),
    extrude([{ outer: circleLoop(0, 0, 9.4, 6), holes: [circleLoop(0, 0, 5.05, 32)] }], 'y', seat + 2, seat + 9, { chamferStart: 0.5, chamferEnd: 0.8, finish: 1 }),
    // Earth electrode
    sweep([new Vector3(5.4, low + 14, 0), new Vector3(5.5, low + 11, 0), new Vector3(4.6, low + 9.4, 0), new Vector3(0, low + 9.2, 0)], 0.9, 10, 1),
    // Centre electrode and the terminal on top
    revolve([[0, low + 10.7], [0.8, low + 10.7], [1.2, low + 12], [1.2, low + 20], [0, low + 20]], 'y', { segments: 16, finish: 1 }),
    revolve([[0, seat + 37.05], [3, seat + 37.05], [3, seat + 44], [2, seat + 45], [0, seat + 45]], 'y', { segments: 24, finish: 1 }),
  ])
  const ceramic = revolve([[1.25, low + 12.5], [2.2, low + 13], [2.5, low + 22], [5, low + 24], [5, seat + 13], [4.6, seat + 15], [4.6, seat + 18], [5, seat + 19], [4.4, seat + 21], [4.4, seat + 37], [0, seat + 37], [0, low + 20.1], [1.25, low + 20.1]], 'y', { segments: 36, finish: 1 })
  return { metal, ceramic }
}
/** Ignition coil that reaches down to the plug, at x = 0. */
export function buildCoil(): BufferGeometry {
  const seat = low + 31.05
  const y = top.camY + 18.1
  return combine([
    revolve([[5.2, seat + 15], [8.5, seat + 14], [9.5, seat + 20], [9.5, y - 26], [11.4, y - 24], [11.4, y], [17, y], [17, y + 6], [0, y + 6], [0, seat + 46], [5.2, seat + 46]], 'y', { segments: 44 }),
    extrude(trace(blend(6, box(-15, 15, -20, 20, 6), circle(0, 24, 7)), [-30, 30, -40, 45], 0.8), 'y', y + 5, y + 28, { chamferStart: 1, chamferEnd: 2.5 }),
    aim(plug(17, 12, 18), [0, y + 17, -19], [0, y + 17, -60]),
  ])
}

/** Hall sender G40 over the inlet camshaft. */
export const hall = { x: 132, z: -top.camZ }
export function buildG40(): BufferGeometry {
  const y = top.camY + 33.05
  return moved(combine([
    revolve([[0, top.camY + 19.5], [5.4, top.camY + 19.5], [5.9, top.camY + 20.5], [5.9, y], [10, y], [10, y + 4], [8, y + 6], [8, y + 16], [0, y + 16]], 'y', { segments: 36 }),
    extrude(withHoles(trace(blend(5, circle(0, 0, 10), circle(16, 0, 6)), [-20, 30, -20, 20], 0.8), [circleLoop(16, 0, 2.8, 24)]), 'y', y, y + 4, { chamferEnd: 0.8 }),
    aim(plug(13, 9, 18), [5, y + 11, 0], [40, y + 20, 0]),
  ]), hall.x, 0, hall.z)
}
/** Knock sensor G61 on the intake side of the block. */
export function buildG61(tip: number, x: number, y: number): BufferGeometry {
  const ring = revolve([[4.3, 0], [13.5, 0], [14, 1], [14, 13], [12, 14], [4.3, 14]], 'z', { segments: 44 })
  const g = combine([ring, aim(plug(16, 11, 22), [12, 0, 7], [60, 0, 7])])
  const screw = bolt({ thread: 8, length: 30, head: 13, headHeight: 8, flange: 17 }).applyMatrix4(new Matrix4().makeRotationX(-Math.PI / 2))
  return combine([g, moved(screw, 0, 0, 14.05)]).applyMatrix4(new Matrix4().makeRotationY(Math.PI)).translate(x, y, tip)
}
/** Engine speed sender G28 behind the flywheel. */
export function buildG28(): BufferGeometry {
  const a = -0.95
  const out = (r: number): Spot => [198.2, r * Math.cos(a), r * Math.sin(a)]
  return combine([
    aim(revolve([[0, 0], [3.1, 0], [3.1, 46], [0, 46]], 'y', { segments: 24 }), out(63.5), out(120)),
    aim(extrude(trace(box(-3.4, 3.4, -10, 10, 1.5), [-8, 8, -14, 14], 0.5), 'y', 0, 12, { chamferStart: 0.5, chamferEnd: 0.5 }), out(109), out(140)),
    aim(extrude(trace(box(-3.4, 3.4, -6, 6, 1.2), [-8, 8, -10, 10], 0.5), 'y', 0, 16, { chamferEnd: 0.5 }), out(120.5), out(160)),
  ])
}
/** Coolant temperature sender G62 in the distribution housing. */
export const buildG62 = (): BufferGeometry =>
  aim(combine([
    revolve([[0, 4], [4, 4], [5, 5], [5, 16], [7, 16.5], [7, 31], [11, 31.1], [11, 34], [9, 36], [9, 46], [0, 46]], 'y', { segments: 36, finish: 0.4 }),
    moved(plug(13, 10, 18), 0, 45.5, 0),
  ]), at62[0], at62[1])
