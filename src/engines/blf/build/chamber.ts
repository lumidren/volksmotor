import { top } from './layout'

const slope = Math.tan(top.tilt)
/** Height of one side of the chamber roof. It lies level with the closed valves. */
const plane = (v: typeof top.intake, z: number) => v.faceY + v.s * (v.faceZ - z) * slope
/** Height of the chamber roof above the bottom of the head. */
export const roofHeight = (z: number): number => Math.min(plane(top.intake, z), plane(top.exhaust, z)) - top.headBottom
/** Where the two sides of the roof meet, and where each runs out at the bottom face. */
export const roofLines = {
  ridge: (top.exhaust.faceY + top.exhaust.faceZ * slope - top.intake.faceY + top.intake.faceZ * slope) / (2 * slope),
  intakeEdge: top.intake.faceZ - (top.intake.faceY - top.headBottom) / slope,
  exhaustEdge: top.exhaust.faceZ + (top.exhaust.faceY - top.headBottom) / slope,
}
