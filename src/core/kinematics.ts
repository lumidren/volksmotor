/**
 * Engine motion as pure functions of the crank angle.
 *
 * The crank angle runs from 0 to 720 degrees. Cylinder 1 is at firing top dead
 * centre at 0. Nothing here keeps state, so nothing can drift.
 */

const RAD = Math.PI / 180

export const wrap = (value: number, period: number): number => ((value % period) + period) % period

/** Height of the piston pin above the crank centre. `deg` is measured from top dead centre. */
export function pinHeight(deg: number, crankRadius: number, rodLength: number): number {
  const s = crankRadius * Math.sin(deg * RAD)
  return crankRadius * Math.cos(deg * RAD) + Math.sqrt(rodLength * rodLength - s * s)
}

/** Distance the piston has moved down from top dead centre. */
export function pistonDrop(deg: number, crankRadius: number, rodLength: number): number {
  return crankRadius + rodLength - pinHeight(deg, crankRadius, rodLength)
}

/** Lean of the rod from vertical, in radians. Positive when the crankpin is on the positive side. */
export function rodLean(deg: number, crankRadius: number, rodLength: number): number {
  return Math.asin((crankRadius * Math.sin(deg * RAD)) / rodLength)
}

/** Swept volume of the whole engine in cubic centimetres. Lengths in millimetres. */
export function displacementCc(bore: number, stroke: number, cylinders: number): number {
  return ((Math.PI / 4) * bore * bore * stroke * cylinders) / 1000
}

/** Volume left above one piston at top dead centre, in cubic centimetres. */
export function clearanceCc(bore: number, stroke: number, compression: number): number {
  return displacementCc(bore, stroke, 1) / (compression - 1)
}

/** "1-3-4-2" becomes [1, 3, 4, 2]. */
export const parseFiringOrder = (order: string): number[] => order.split('-').map(Number)

/** Crank angle at which a cylinder is at firing top dead centre. */
export function firingAngle(cylinder: number, order: readonly number[]): number {
  const index = order.indexOf(cylinder)
  if (index < 0) throw new Error(`Cylinder ${cylinder} is not in the firing order`)
  return (index * 720) / order.length
}

/** Angle inside one cylinder's own cycle: 0 is its firing top dead centre. */
export const cycleAngle = (crankDeg: number, cylinder: number, order: readonly number[]): number =>
  wrap(crankDeg - firingAngle(cylinder, order), 720)

export type Stroke = 'power' | 'exhaust' | 'intake' | 'compression'
const STROKES: readonly Stroke[] = ['power', 'exhaust', 'intake', 'compression']

export const strokeOf = (crankDeg: number, cylinder: number, order: readonly number[]): Stroke =>
  STROKES[Math.floor(cycleAngle(crankDeg, cylinder, order) / 180)] as Stroke

/** Camshafts turn at half crank speed. `advance` is in camshaft degrees. */
export const camAngle = (crankDeg: number, advance = 0): number => crankDeg / 2 + advance

/** Links that have passed a fixed point, for a sprocket with this many teeth on the crankshaft. */
export const chainLinksMoved = (crankDeg: number, teeth: number): number => (crankDeg * teeth) / 360

/** Where a link sits along the closed chain, in links, from 0 up to the number of links. */
export const linkPosition = (link: number, crankDeg: number, teeth: number, links: number): number =>
  wrap(link + chainLinksMoved(crankDeg, teeth), links)

export interface DisplayStep {
  /** Crank degrees to move in this frame. */
  degrees: number
  /** How many times slower than real life the picture is. 1 is real time. */
  slowdown: number
}

/** Limits how far the crank is drawn to move in one frame, and says how much that slows it. */
export function displayStep(rpm: number, seconds: number, maxDegrees: number): DisplayStep {
  const real = rpm * 6 * seconds
  if (real <= maxDegrees) return { degrees: real, slowdown: 1 }
  return { degrees: maxDegrees, slowdown: real / maxDegrees }
}
