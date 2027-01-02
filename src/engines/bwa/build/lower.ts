import { BufferGeometry, Matrix4 } from 'three'
import { bolt } from '../../../core/geometry/bolt'
import { bar, blend, box, circle, circleLoop, cut, grow, halfPlane, join, mirrorU, overlap, polygon, trace, withHoles, type Point } from '../../../core/geometry/outline'
import { combine, drill, extrude, moved, revolve, rod, set, tube, weld } from '../../../core/geometry/solid'
import { grooves, ringHoles } from '../../../core/parts/belts'
import { flangeScrews, floorY, sump, sumpBolts, X } from './places'

const toPulley = new Matrix4().makeRotationZ(-Math.PI / 2)
const toFlywheel = new Matrix4().makeRotationZ(Math.PI / 2)
const face = [-130, 130, -210, 80] as const

// ------------------------------------------------------------ flange over the oil pump chain
const back = X.blockFront - 10.05
const room = mirrorU(polygon([[0, 42], [30, 42], [46, 18], [66, -30], [80, sump - 30], [0, sump - 30]], 6))
/** Aluminium flange with the crankshaft seal. The chain to the oil pump runs behind it. */
export function frontFlange(): BufferGeometry {
  const outer = overlap(blend(7, grow(room, 5), ...flangeScrews.map(([z, y]) => circle(z, y, 9))), halfPlane(0, -1, -sump - 0.05))
  const holes = flangeScrews.map(([z, y]) => circleLoop(z, y, 3.3, 28))
  const wall = extrude(withHoles(trace(cut(outer, room), face), holes), 'x', -219, back, { finish: (p, n) => (n.x > 0.8 && p.x > back - 1 ? 1 : 0) })
  const lid = extrude(withHoles(trace(cut(outer, circle(0, 0, 32)), face), holes), 'x', X.flangeFront, -218.9, { chamferStart: 0.8 })
  const ribs = [0.6, 1.9, 2.5, 3.78, 4.4, 5.68].map((a) => extrude(trace(overlap(bar([34 * Math.sin(a), 34 * Math.cos(a)], [90 * Math.sin(a), 90 * Math.cos(a)], 2), grow(outer, -1)), face), 'x', X.flangeFront - 2.4, X.flangeFront + 0.2, { chamferStart: 1 }))
  // Foot for the screws of the sump
  const foot = extrude(trace(overlap(box(-86, 86, sump, sump + 9, 2), grow(outer, 8)), face), 'x', -222.9, back, { finish: (_, n) => (n.y < -0.8 ? 1 : 0) })
  return drill(weld([wall, lid, foot, ...ribs]),
    extrude(trace(room, face), 'x', -218.95, back + 5),
    ...flangeScrews.map(([z, y]) => moved(revolve([[0, -260], [7, -260], [7, -218], [3.3, -218], [3.3, -190], [0, -190]], 'x', { segments: 28 }), 0, y, z)))
}
export const flangeBolts = () => set(flangeScrews.map(([z, y]) => bolt({ thread: 6, length: 27, head: 8, headHeight: 5.2, flange: 12.5 }).applyMatrix4(toPulley).translate(-218.05, y, z)))
export const frontSeal = () => combine([tube('x', 26.5, 31.95, -222.6, -214, 0.5, 0.3, 80), revolve([[24.04, -218], [26.6, -221.5], [26.6, -216], [25, -215]], 'x', { segments: 80 })])

// ------------------------------------------------------------ sump
const joint = sump - 0.05
const plan = [-250, 230, -130, 130] as const
export const drainPlug = { x: -60, y: floorY + 16, z: -91.5 }
export function oilPan(): BufferGeometry {
  const side = polygon([[-222, joint - 3], [-222, floorY + 22], [-208, floorY + 2], [-40, floorY + 2], [-10, floorY + 26], [20, -124], [188, -104], [190, joint - 3]], 2)
  const across = [-215, 200, -210, -40] as const
  const bowl = extrude(trace(side, [-240, 210, -210, -40]), 'z', -91.5, 91.5, { chamferStart: 10, chamferEnd: 10 })
  const inner = extrude(trace(join(grow(side, -4.5), box(-217.5, 185.5, joint - 12, joint + 20, 4)), [-240, 210, -210, -20]), 'z', -87, 87, { chamferStart: 9, chamferEnd: 9 })
  const holes = sumpBolts.map(([x, z]) => circleLoop(x, z, 3.6, 28))
  const ears = sumpBolts.map(([x, z]) => circle(x, z, 8.5))
  const rim = cut(blend(6, box(-222.8, 198, -98, 98, 10), ...ears), box(-215, 183, -84, 84, 10))
  const flange = extrude(withHoles(trace(rim, plan), holes), 'y', joint - 8, joint, { chamferStart: 1, finish: (p, n) => (n.y > 0.8 && p.y > joint - 1 ? 1 : 0) })
  const fins = [-66, -33, 0, 33, 66].map((z) => moved(extrude(trace(box(-198, -44, floorY, floorY + 4, 1), across), 'z', -2, 2, { chamferStart: 0.8, chamferEnd: 0.8 }), 0, 0, z))
  const { x, y, z } = drainPlug
  const boss = moved(rod('z', 13, z - 3, z + 10, 0.8, (p, n) => (n.z < -0.8 && p.z < z - 2 ? 1 : 0), 40), x, y, 0)
  // Rails that stop the oil from running away in curves
  const walls = [-104, -44].map((w) => extrude(trace(cut(box(-84, 84, floorY + 4, -116, 4), box(-76, 76, -150, -100, 6)), face), 'x', w - 1.8, w + 1.8))
  return drill(weld([drill(bowl, inner), flange, ...fins, boss, ...walls.map((w) => drill(w, moved(rod('x', 30, -400, 400), 0, -150, 46)))]), moved(rod('z', 7.05, z - 10, z + 20, 0, 1, 32), x, y, 0))
}
export const oilPanBolts = () => set(sumpBolts.map(([x, z]) => moved(bolt({ thread: 6.6, length: 24, head: 9, headHeight: 6, flange: 13 }), x, joint - 8.05, z)))
export const drainScrew = () => moved(bolt({ thread: 14, length: 12, head: 19, headHeight: 8, flange: 24 }).applyMatrix4(new Matrix4().makeRotationX(Math.PI / 2)), drainPlug.x, drainPlug.y, drainPlug.z - 3.05)

// ------------------------------------------------------------ flywheel end
/** Ring with the rear crankshaft seal. */
export const rearFlange = () => combine([
  extrude(withHoles(trace(cut(circle(0, 0, 65), circle(0, 0, 45.5)), [-70, 70, -70, 70]), ringHoles(6, 59, 3, Math.PI / 6)), 'x', X.blockRear + 12.05, X.blockRear + 16, { chamferEnd: 0.8, finish: 1 }),
  tube('x', 42.1, 46, X.blockRear + 13, X.blockRear + 16.6, 0.5, 0.4, 96),
])
export const rearFlangeBolts = () => set(ringHoles(6, 59, 3, Math.PI / 6).map((h) => bolt({ thread: 5.6, length: 9, head: 8, headHeight: 3.6, flange: 11 }).applyMatrix4(toFlywheel).translate(X.blockRear + 16.05, h[0]![1], h[0]![0] - 3)))
/** Face of the crankshaft that the flywheel sits on */
export const plane = X.flywheel + 0.05
/** Two-mass flywheel. The first mass carries the starter ring, the second turns on springs. */
export function flywheel(): BufferGeometry {
  const teeth = 132
  const ring = Array.from({ length: teeth }, (_, i) => i).flatMap((i): Point[] => [[-0.32, 131], [-0.15, 135.5], [0.15, 135.5], [0.32, 131]].map(([t, r]): Point => [r! * Math.sin(((i + t!) / teeth) * 2 * Math.PI), r! * Math.cos(((i + t!) / teeth) * 2 * Math.PI)]))
  const first = revolve([[13.5, plane], [126, plane], [128, plane + 2], [128, plane + 24], [122, plane + 26], [118, plane + 24], [118, plane + 14], [88, plane + 12], [84, plane + 7], [13.5, plane + 7]], 'x', { segments: 128, finish: 0.4 })
  return combine([drill(first, ...ringHoles(6, 30, 5.4).map((h) => moved(rod('x', 5.4, plane - 3, plane + 12, 0, 1, 28), 0, h[0]![1], h[0]![0] - 5.4))), extrude([{ outer: ring.reverse(), holes: [circleLoop(0, 0, 128.02, 128)] }], 'x', plane + 3, plane + 14, { finish: 0.4 })])
}
/** Second mass, with the face that the clutch runs on. */
export const flywheelSecond = () => drill(revolve([[44, plane + 15], [80, plane + 15], [86, plane + 19], [116.5, plane + 21], [116.5, plane + 30], [124, plane + 32], [124, plane + 42], [122, plane + 44], [70, plane + 44], [68, plane + 40], [44, plane + 38]], 'x', { segments: 128, finish: (_, n) => (n.x > 0.9 ? 1 : 0.3) }), ...ringHoles(8, 56, 5).map((h) => moved(rod('x', 5, plane, plane + 60, 0, 1, 24), 0, h[0]![1], h[0]![0] - 5)))
/** Curved springs between the two masses. */
export const flywheelSprings = () => set([0, 1].map((k) => revolve([[92, plane + 15], [96, plane + 14], [112, plane + 14.5], [114, plane + 15.5], [114, plane + 19.5], [111, plane + 20.2], [96, plane + 19.2], [92, plane + 18]], 'x', { segments: 72, start: k * Math.PI + 0.12, sweep: Math.PI - 0.24, finish: 0.6 })))
export const flywheelBolts = () => set(ringHoles(6, 30, 0).map((h) => bolt({ thread: 9.8, length: 20, head: 14, headHeight: 7, flange: 19, points: 12 }).applyMatrix4(toFlywheel).translate(plane + 7.05, h[0]![1], h[0]![0])))

// ------------------------------------------------------------ pulley with the vibration damper
export const pulley = { radius: 70, half: 10.7 }
export function crankPulley(): BufferGeometry {
  const [a, b] = [X.pulley - pulley.half, X.pulley + pulley.half]
  /** Face of the sprocket that the hub is screwed to */
  const hub = X.belt - X.beltHalf - 0.55 + 6
  return combine([
    drill(revolve([[18.7, hub - 6], [34, hub - 6], [34, hub - 8], [48, a + 9], [48, a + 5], [32, hub - 12.5], [18.7, hub - 12.5]].reverse() as Point[], 'x', { segments: 96, finish: 0.3 }), ...ringHoles(4, 20.7, 0, Math.PI / 4).map((h) => moved(rod('x', 2.1, -300, -200, 0, 1, 24), 0, h[0]![1], h[0]![0]))),
    // Rubber ring and the outer mass with the grooves
    revolve([[47.5, a + 3], [52, a + 3], [52, b - 3], [47.5, b - 3]], 'x', { segments: 96 }),
    revolve([[51.5, a + 1], [pulley.radius - 7, a], ...grooves(pulley.radius, a, b), [pulley.radius - 7, b], [51.5, b - 1]], 'x', { segments: 96, finish: 1 }),
  ])
}
export const crankPulleyBolts = () => set(ringHoles(4, 20.7, 0, Math.PI / 4).map((h) => bolt({ thread: 4, length: 16, head: 7, headHeight: 4.5, flange: 9 }).applyMatrix4(toPulley).translate(X.belt - X.beltHalf - 7.1, h[0]![1], h[0]![0])))
