import type { Point } from '../../../core/geometry/outline'
import type { Spot } from '../../../core/geometry/pipe'
import { layout as L } from './layout'

/** Places along the crank and around it that several builders share. */
export const X = {
  blockFront: -190, blockRear: 190,
  headFront: -190, headRear: 236,
  /** Roller chain of the balance shafts, behind the front flange */
  balanceChain: -209,
  flangeFront: -223,
  /** Middle of the timing belt */
  belt: -239,
  beltHalf: 11.5,
  /** Ribbed belt of the alternator */
  pulley: -272,
  camChain: 196,
  pumpCam: 170.5,
  flywheel: 211,
}
export const sump = -58
export const wide = 96
export const floorY = -197
/** Radius of the camshafts in their bearings */
export const journal = 13
export const bearings = {
  intake: [[-178, 6], ...L.cylinders.map((c) => [L.cylinderX(c), 4.8] as const), [186.8, 2.4]],
  exhaust: [[-178, 6], ...L.cylinders.map((c) => [L.cylinderX(c), 4.8] as const), [176, 4.5]],
} as const
export const frameBolts: Point[] = [
  ...[-182, -88, 0, 88].flatMap((x): Point[] => [[x, -86], [x, 86]]), [-88, 0], [0, 0], [88, 0], [-182, 0], [227, 0],
]
export const sumpBolts: Point[] = [-1, 1].flatMap((s) => Array.from({ length: 7 }, (_, i): Point => [-162 + i * 54, s * (wide + 2.5)]))
/** Top of the bearing frame above the middle of the camshafts, where the cover begins */
export const frameTop = 15
export const coverScrews: Point[] = [-132, -44, 44, 132].flatMap((x): Point[] => [[x, -88], [x, 88]]).concat([[-110, 0], [-22, 0], [66, 0], [172, -88]])
export const camDrive = { teeth: 24, outer: 33.5, room: 37.5 }
/** Cam for the high-pressure pump */
export const pumpCam = { x: X.pumpCam, half: 6.5, base: 15, lift: 3.6, lobes: 3 }
/** Screws of the front flange in the block, as [z, y] */
export const flangeScrews: Point[] = [[-50, 36], [50, 36], [-77, -16], [77, -16], [-88, -46], [88, -46]]
export const pumpScrews: Point[] = [[58 - 29, 127 + 29], [58 + 33, 127 + 24], [58 - 6, 127 - 41]]
/** Ribbed belt: alternator and tensioner roller, as [z, y] */
export const ribbed = { alternator: [192, 62] as Point, roller: [98, 108] as Point }
/** Thermostat housing on the intake side of the block */
export const thermostat = { x: -178, y: 127, z: 104, screws: [[-150, 143], [-154, 104]] as Point[] }
/** Oil filter holder: the filter stands upright and is opened from below */
export const filter = { x: 130, z: 158, low: -4, top: 104, switchY: 92, screws: [[34, 112], [80, 12], [18, 28], [80, 112]] as Point[] }
export const cooler = { x: 54, y: 62, from: 128, plates: 9 }
const outletY = L.headBottom + 42
/** Coolant pipes outside the engine. The flows run along the same lines. */
export const water = {
  radiator: [[-178, 127, 124], [-186, 140, 138], [-196, 158, 156], [-202, 172, 176]] as Spot[],
  bypass: [[-178, 127, 118], [-172, 148, 116], [-162, 168, 114], [-146, 178, 112]] as Spot[],
  outlet: [outletY, 0] as const,
  outletScrews: [[-27, outletY], [6, outletY - 29]] as Point[],
  toPipe: [[236, outletY, 0], [256, outletY, 8], [270, outletY - 8, 34], [268, outletY - 30, 62], [262, outletY - 44, 84]] as Spot[],
  toRadiator: [[254, outletY, 0], [270, outletY + 12, -14], [284, outletY + 20, -30]] as Spot[],
  sender: [[254, outletY, 2], [256, outletY + 32, 6]] as [Spot, Spot],
  long: [[246, 197, 113], [215, 191, 116], [120, 188, 114], [20, 188, 110], [-60, 186, 110], [-118, 184, 111]] as Spot[],
  joints: [[[267, outletY - 34, 66], [242, 196, 113.5]], [[-114, 184, 111], [-150, 176, 112.5]]] as [Spot, Spot][],
  coolerSpigots: [[[66, 76, 160], [66, 76, 172], [66, 86, 180]], [[42, 48, 160], [42, 48, 172], [42, 38, 180]]] as Spot[][],
}
/** Valve for the cam adjuster, upright in the bearing frame */
export const n205 = { x: -166, z: 23 }
/** Studs for the two manifolds on the slanted faces of the head: [x, up, radius] */
export const intakeScrews = L.cylinders.flatMap((c): [number, number, number][] => [[L.cylinderX(c) - 33, 76, 3.05], [L.cylinderX(c) + 33, 76, 3.05]])
export const exhaustScrews = [-1, 1].flatMap((k): [number, number, number][] => [[k * 176, 44, 4.05], [k * 88, 70, 4.05], [k * 88, 14, 4.05]]).concat([[0, 70, 4.05], [0, 14, 4.05]])
export const vacuumScrews: Point[] = [[-L.camZ - 30, L.camY - 22], [-L.camZ + 30, L.camY - 22], [-L.camZ, L.camY - 36]]
/** Studs for the engine cover, on the edge of the head cover, as [x, z] */
export const coverStuds: Point[] = [[-154, 88], [66, 88], [66, -88]]
/** Bosses for the knock sensors on the intake side: [x, y, face] */
export const knockBosses: [number, number, number][] = [[-22, 134, 76], [66, 138, 76]]
/** Way of the coolant from the pump into the jacket around the cylinders */
export const pumpDuct: Spot[] = [[-182, 138, 50], [-169, 150, 35.5]]
