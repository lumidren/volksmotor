import { BufferGeometry, Matrix4 } from 'three'
import { bolt } from '../../core/geometry/bolt'
import { circle, circleLoop, cut, trace, withHoles, type Point } from '../../core/geometry/outline'
import { combine, drill, extrude, moved, revolve, rod, set, tube } from '../../core/geometry/solid'
import { ringHoles } from '../../core/parts/belts'

/** Two-mass flywheel and the sealing flange behind it. */
export function flywheelParts(ends: { blockRear: number; flywheel: number; bolts: number }) {
  const toFlywheel = new Matrix4().makeRotationZ(Math.PI / 2)
  /** Ring with the rear crankshaft seal. */
  const rearFlange = () => combine([
    extrude(withHoles(trace(cut(circle(0, 0, 65), circle(0, 0, 45.5)), [-70, 70, -70, 70]), ringHoles(6, 59, 3, Math.PI / 6)), 'x', ends.blockRear + 12.05, ends.blockRear + 16, { chamferEnd: 0.8, finish: 1 }),
    tube('x', 42.1, 46, ends.blockRear + 13, ends.blockRear + 16.6, 0.5, 0.4, 96),
  ])
  const rearFlangeBolts = () => set(ringHoles(6, 59, 3, Math.PI / 6).map((h) => bolt({ thread: 5.6, length: 9, head: 8, headHeight: 3.6, flange: 11 }).applyMatrix4(toFlywheel).translate(ends.blockRear + 16.05, h[0]![1], h[0]![0] - 3)))
  /** Face of the crankshaft that the flywheel sits on */
  const plane = ends.flywheel + 0.05
  /** Two-mass flywheel. The first mass carries the starter ring, the second turns on springs. */
  function flywheel(): BufferGeometry {
    const teeth = 132
    const ring = Array.from({ length: teeth }, (_, i) => i).flatMap((i): Point[] => [[-0.32, 131], [-0.15, 135.5], [0.15, 135.5], [0.32, 131]].map(([t, r]): Point => [r! * Math.sin(((i + t!) / teeth) * 2 * Math.PI), r! * Math.cos(((i + t!) / teeth) * 2 * Math.PI)]))
    const first = revolve([[13.5, plane], [126, plane], [128, plane + 2], [128, plane + 24], [122, plane + 26], [118, plane + 24], [118, plane + 14], [88, plane + 12], [84, plane + 7], [13.5, plane + 7]], 'x', { segments: 128, finish: 0.4 })
    return combine([drill(first, ...ringHoles(ends.bolts, 30, 5.4).map((h) => moved(rod('x', 5.4, plane - 3, plane + 12, 0, 1, 28), 0, h[0]![1], h[0]![0] - 5.4))), extrude([{ outer: ring.reverse(), holes: [circleLoop(0, 0, 128.02, 128)] }], 'x', plane + 3, plane + 14, { finish: 0.4 })])
  }
  /** Second mass, with the face that the clutch runs on. */
  const flywheelSecond = () => drill(revolve([[44, plane + 15], [80, plane + 15], [86, plane + 19], [116.5, plane + 21], [116.5, plane + 30], [124, plane + 32], [124, plane + 42], [122, plane + 44], [70, plane + 44], [68, plane + 40], [44, plane + 38]], 'x', { segments: 128, finish: (_, n) => (n.x > 0.9 ? 1 : 0.3) }), ...ringHoles(8, 56, 5).map((h) => moved(rod('x', 5, plane, plane + 60, 0, 1, 24), 0, h[0]![1], h[0]![0] - 5)))
  /** Curved springs between the two masses. */
  const flywheelSprings = () => set([0, 1].map((k) => revolve([[92, plane + 15], [96, plane + 14], [112, plane + 14.5], [114, plane + 15.5], [114, plane + 19.5], [111, plane + 20.2], [96, plane + 19.2], [92, plane + 18]], 'x', { segments: 72, start: k * Math.PI + 0.12, sweep: Math.PI - 0.24, finish: 0.6 })))
  const flywheelBolts = () => set(ringHoles(ends.bolts, 30, 0).map((h) => bolt({ thread: 9.8, length: 20, head: 14, headHeight: 7, flange: 19, points: 12 }).applyMatrix4(toFlywheel).translate(plane + 7.05, h[0]![1], h[0]![0])))
  return { rearFlange, rearFlangeBolts, flywheel, flywheelSecond, flywheelSprings, flywheelBolts }
}
