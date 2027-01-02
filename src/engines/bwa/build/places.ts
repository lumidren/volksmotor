import type { Point } from '../../../core/geometry/outline'
import { layout as L } from './layout'

/** Places along the crank and around it that several builders share. */
export const X = {
  blockFront: -190, blockRear: 190,
  headFront: -190, headRear: 228,
  /** Roller chain of the balance shafts, behind the front flange */
  balanceChain: -209,
  flangeFront: -223,
  /** Middle of the timing belt */
  belt: -239,
  beltHalf: 11.5,
  /** Ribbed belt of the alternator */
  pulley: -272,
  camChain: 188,
  pumpCam: 164,
  flywheel: 211,
}
export const sump = -58
export const wide = 96
export const floorY = -192
/** Radius of the camshafts in their bearings */
export const journal = 13
export const bearings = {
  intake: [[-178, 6], ...L.cylinders.map((c) => [L.cylinderX(c), 4.8] as const), [176, 4.5]],
  exhaust: [[-178, 6], ...L.cylinders.map((c) => [L.cylinderX(c), 4.8] as const), [176, 4.5]],
} as const
export const frameBolts: Point[] = [
  ...[-182, -88, 0, 88].flatMap((x): Point[] => [[x, -86], [x, 86]]), [-88, 0], [0, 0], [88, 0], [-182, 0], [180, 0], [219, 0],
]
export const sumpBolts: Point[] = [-1, 1].flatMap((s) => Array.from({ length: 7 }, (_, i): Point => [-162 + i * 54, s * (wide + 2.5)]))
/** Top of the bearing frame above the middle of the camshafts, where the cover begins */
export const frameTop = 15
export const coverScrews: Point[] = [-132, -44, 44, 132].flatMap((x): Point[] => [[x, -88], [x, 88]]).concat([[-110, 0], [-22, 0], [66, 0], [200, 0]])
/** Drives: the exhaust camshaft carries the toothed belt, a chain at the flywheel end turns the inlet camshaft. */
export const belt = {
  cam: [-L.camZ, L.camY] as Point,
  pump: [58, 127] as Point,
  tensioner: [-16, 236] as Point,
  guide: [52, 240] as Point,
}
export const camDrive = { teeth: 24, outer: 33.5, room: 37.5 }
/** Cam for the high-pressure pump */
export const pumpCam = { x: X.pumpCam, half: 6.5, base: 15, lift: 3.6, lobes: 3 }
