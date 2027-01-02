import { blend, circle, overlap, type Outline } from '../../../core/geometry/outline'
import { layout as L, plugAxis, top } from './layout'

/** Shape of the combustion chamber in the head from below, as [x, z], for a cylinder that is not mirrored. */
export const chamberShape: Outline = overlap(
  blend(10, circle(top.intake.x, top.valveZ, top.intake.radius + 1.6), circle(top.exhaust.x, top.valveZ, top.exhaust.radius + 1.8), circle(plugAxis.x, plugAxis.z - 3, 9)),
  circle(0, 0, L.boreRadius - 0.4),
)
/** The roof is flat and level with the closed valves. */
export const roof = top.intake.faceY - top.headBottom
/** Height of the roof above the bottom of the head at one place. */
export const roofAbove = (x: number, z: number): number => (chamberShape(x, z) < 0 ? roof : 0)
