import { BufferGeometry, Matrix4, Vector3 } from 'three'
import { bolt } from '../../../core/geometry/bolt'
import { bar, blend, box, circle, circleLoop, trace, withHoles, type Point } from '../../../core/geometry/outline'
import { aim, plug, solidPipe, type Spot } from '../../../core/geometry/pipe'
import { combine, extrude, moved, revolve, set, sweep } from '../../../core/geometry/solid'
import { coilFace, coilScrews, knockBoss, senderAt } from './block'
import { hall, plugSeat as seat } from './head'
import { layout as L, hand, plugAxis, senderWheel as S, top } from './layout'
import { coil as C, connectorEnd, plugLead, tower } from './outerLayout'
import { onPlug } from './routes'

const toPlug = new Matrix4().makeRotationX(Math.acos(plugAxis.dy))
const onAxis = (g: BufferGeometry) => moved(g, 0, plugAxis.y, plugAxis.z, toPlug)

/** Spark plug on its axis, with x = 0 in its middle. 0 is where the thread ends in the chamber. */
export function buildSparkPlug(): { metal: BufferGeometry; ceramic: BufferGeometry } {
  const metal = combine([
    revolve([[2.6, 3], [6.2, 3], [6.95, 4], [6.95, seat - 0.3], [9.6, seat + 1.05], [9.6, seat + 7], [7.6, seat + 8], [7.6, seat + 11], [5.05, seat + 12], [5.05, 13.5], [2.6, 11.5]], 'y', { segments: 40, finish: 0.8 }),
    extrude([{ outer: circleLoop(0, 0, 9.4, 6), holes: [circleLoop(0, 0, 5.05, 32)] }], 'y', seat + 2, seat + 9, { chamferStart: 0.5, chamferEnd: 0.8, finish: 1 }),
    sweep([new Vector3(5.4, 3.5, 0), new Vector3(5.5, 1, 0), new Vector3(4.6, -0.6, 0), new Vector3(0, -0.8, 0)], 0.9, 10, 1),
    revolve([[0, 1.1], [0.8, 1.1], [1.2, 2], [1.2, 9.5], [0, 9.5]], 'y', { segments: 16, finish: 1 }),
    revolve([[0, seat + 37.05], [3, seat + 37.05], [3, seat + 44], [2, seat + 45], [0, seat + 45]], 'y', { segments: 24, finish: 1 }),
  ])
  const ceramic = revolve([[1.25, 2.5], [2.2, 3], [2.5, 11.5], [5, 13.5], [5, seat + 13], [4.6, seat + 15], [4.6, seat + 18], [5, seat + 19], [4.4, seat + 21], [4.4, seat + 37], [0, seat + 37], [0, 9.6], [1.25, 9.6]], 'y', { segments: 36, finish: 1 })
  return { metal: onAxis(metal), ceramic: onAxis(ceramic) }
}
/** Ignition lead with its connector on the plug and the cap on the transformer, in place. */
export function buildLead(cylinder: number): BufferGeometry {
  const x = L.cylinderX(cylinder)
  const at = x + hand(cylinder) * plugAxis.x
  const end = connectorEnd
  const connector = moved(onAxis(combine([
    revolve([[5.2, seat + 15], [8, seat + 14], [8.6, seat + 18], [8.6, end - 16], [9.4, end - 14], [9.4, end - 2], [7, end], [0, end], [0, seat + 46], [5.2, seat + 46]], 'y', { segments: 40 }),
  ])), at, 0, 0)
  const path = plugLead(cylinder)
  const t = tower(cylinder)
  const bend: Spot = onPlug(cylinder, x, end - 9)
  return combine([
    connector,
    solidPipe([bend, path[0]!, path[1]!], 7, 24),
    solidPipe(path, 3.5, 16, 0, 70),
    moved(revolve([[4.6, 0.1], [7.6, 0.1], [7.6, 14], [5.5, 18], [4.6, 24], [0, 24], [0, 15.1], [4.6, 15.1]], 'z', { segments: 32 }), ...t),
  ])
}
/** Ignition transformer N152: two coils in one housing with four towers. */
export function buildCoil(): BufferGeometry {
  const plan = [-60, 90, 150, 220] as const
  const z = coilFace + 0.05
  return combine([
    extrude(withHoles(trace(blend(6, box(C.x - 36, C.x + 36, C.y - 16, C.y + 18, 6), ...coilScrews.map(([x, y]) => circle(x, y, 8))), plan), coilScrews.map(([x, y]) => circleLoop(x, y, 3.3, 24))), 'z', z, z + 7, { chamferEnd: 1 }),
    extrude(trace(blend(2, box(C.x - 35, C.x + 35, C.y - 2, C.y + 17, 4), box(C.x - 14, C.x + 14, C.y - 16, C.y + 10, 4)), plan), 'z', z + 6, C.front - 4, { chamferEnd: 2 }),
    ...L.cylinders.map((c) => moved(combine([revolve([[0, -9], [7.5, -9], [7.5, 0], [4.5, 0], [4.5, 13], [3.8, 14], [0, 14]], 'z', { segments: 32 })]), ...tower(c))),
    aim(plug(24, 9, 16), [C.x, C.y - 15, 110.5], [C.x, C.y - 50, 110.5]),
  ])
}
export const buildCoilBolts = (): BufferGeometry => {
  const one = bolt({ thread: 6, length: 18, head: 8, headHeight: 5, flange: 12 }).applyMatrix4(new Matrix4().makeRotationX(-Math.PI / 2))
  return set(coilScrews.map(([x, y]) => moved(one, x, y, coilFace + 7.1)))
}

/** Hall sender G40 in the end wall of the head. */
export function buildG40(): BufferGeometry {
  const x = top.rear + 0.05
  const screw: Point = [hall.z + 17, hall.y]
  return combine([
    moved(revolve([[0, 185.2], [5.5, 185.2], [6, 186], [6, x], [10, x], [10, x + 4], [8, x + 6], [8, x + 13], [0, x + 13]], 'x', { segments: 36 }), 0, hall.y, hall.z),
    extrude(withHoles(trace(blend(5, circle(hall.z, hall.y, 10), circle(...screw, 6)), [-10, 45, 310, 360], 0.8), [circleLoop(...screw, 2.8, 24)]), 'x', x, x + 4, { chamferEnd: 0.8 }),
    aim(plug(13, 9, 18), [x + 9, hall.y + 6, hall.z], [x + 9, hall.y + 40, hall.z]),
    moved(bolt({ thread: 5, length: 11, head: 7, headHeight: 4.5, flange: 10 }).applyMatrix4(new Matrix4().makeRotationZ(Math.PI / 2)), x + 4.05, screw[1], screw[0]),
  ])
}
/** Knock sensor G61 on the front of the block. */
export function buildG61(): BufferGeometry {
  return moved(combine([
    revolve([[4.3, 0], [13.5, 0], [14, 1], [14, 13], [12, 14], [4.3, 14]], 'z', { segments: 44 }),
    aim(plug(16, 11, 22), [-12, 0, 7], [-60, 0, 7]),
    moved(bolt({ thread: 8, length: 24, head: 13, headHeight: 8, flange: 17 }).applyMatrix4(new Matrix4().makeRotationX(-Math.PI / 2)), 0, 0, 14.05),
  ]), knockBoss.x, knockBoss.y, knockBoss.tip() + 0.05)
}
/** Engine speed sender G28 in the front wall of the block, above the toothed wheel. */
export function buildG28(): BufferGeometry {
  const x = S.x + S.thick / 2
  const tip = Math.sqrt(S.r ** 2 - senderAt.y ** 2) + 1.3
  const face = senderAt.face() + 0.05
  return moved(combine([
    revolve([[0, tip], [8, tip], [8.9, tip + 1], [8.9, face], [13, face], [13, face + 5], [10, face + 7], [10, face + 20], [8, face + 22], [0, face + 22]], 'z', { segments: 40 }),
    extrude(trace(blend(5, circle(0, 0, 13), bar([0, 0], [-19, 0], 6)), [-30, 20, -20, 20], 0.7), 'z', face, face + 5, { chamferEnd: 0.8 }),
    moved(bolt({ thread: 5, length: 6, head: 7, headHeight: 4.5, flange: 10 }).applyMatrix4(new Matrix4().makeRotationX(-Math.PI / 2)), -19, 0, face + 5.05),
    aim(plug(13, 10, 18), [0, 9, face + 14], [0, 50, face + 14]),
  ]), x, senderAt.y, 0)
}
