import { blend, box, cut, grow, halfPlane, mirrorU, overlap, polygon, type Outline, type Point } from '../../../core/geometry/outline'
import type { Spot } from '../../../core/geometry/pipe'
import { shafts } from './drives'
import { layout as L } from './layout'

/** Places along the crank and around it that several builders share. */
export const X = {
  blockFront: -190, blockRear: 190,
  headFront: -190, headRear: 204,
  /** The room for the chains stands in front of the block and the head */
  caseBack: -200, caseFront: -247,
  /** The three planes of the chains, from the block outwards */
  balance: -208, cams: -221, pump: -234,
  pulley: -270, pulleyHalf: 10.7,
  pumpCam: 170.5,
  coolantBelt: 176,
  flywheel: 211,
}
export const sump = -58
export const wide = 96
/** Joint between the two parts of the sump, and the lowest place */
export const panJoint = -122
export const floorY = -200
export const journal = 13
export const bearings = {
  intake: [[-178, 6], ...L.cylinders.map((c) => [L.cylinderX(c), 4.8] as const), [190, 4.5]],
  exhaust: [[-178, 6], ...L.cylinders.map((c) => [L.cylinderX(c), 4.8] as const), [184, 5]],
} as const
export const frameBolts: Point[] = [...[-182, -88, 0, 88].flatMap((x): Point[] => [[x, -86], [x, 86]]), [-170, 0], [0, 0], [88, 0], [196, 0], [180, -86]]
export const sumpBolts: Point[] = [-1, 1].flatMap((s) => Array.from({ length: 7 }, (_, i): Point => [-162 + i * 54, s * (wide + 2.5)]))
/** Twenty screws of the lower part, as in the manual */
export const panBolts: Point[] = [
  ...[-1, 1].flatMap((s) => Array.from({ length: 6 }, (_, i): Point => [-135 + i * 54, s * 98.5])),
  [189, -98.5], [189, 98.5], ...[-75, -25, 25, 75].map((z): Point => [X.caseFront - 7, z]), [-215, -127], [-215, 127],
]
/** Cam for the high-pressure pump, with four lobes */
export const pumpCam = { x: X.pumpCam, half: 6.5, base: 16, lift: 2.1, lobes: 4 }

// ------------------------------------------------------------ room for the chains, as [z, y]
const half = polygon([[0, sump - 30], [115, sump - 30], [115, 150], [100, 213], [100, 262], [112, 330], [112, 390], [92, 423], [58, 438], [0, 440]], 6)
/** On the exhaust side it is wider, where the tensioner of the cam chain sits */
export const caseOuter: Outline = blend(6, mirrorU(half), box(-145, -100, 56, 134, 8))
export const caseInner: Outline = grow(caseOuter, -5)
export const caseWall: Outline = cut(caseOuter, caseInner)
export const split = L.deck
export const between = (from: number, to: number): Outline => overlap(halfPlane(0, -1, -from), halfPlane(0, 1, to))
/** Screws of the two covers, as [z, y] */
export const lowCoverScrews: Point[] = [[121, -45], [121, 100], [109, 204], [-121, -45], [-121, 12], [-118, 160], [-109, 204]]
export const topCoverScrews: Point[] = [[106, 234], [113, 306], [118, 370], [79, 437], [0, 447], [-79, 437], [-118, 370], [-113, 306], [-106, 234]]

// ------------------------------------------------------------ rails and tensioners, as [z, y]
export const rails = {
  camPivot: [-77, 277] as Point, camGuide: [[98, 297], [66, 168], [45, 42]] as Point[], camTensioner: [[-127, 117], [-125, 72]] as Point[], camPush: 92,
  balancePivot: [-72, -1] as Point, balanceGuide: [[-16, 122], [46, 97]] as Point[], slide: [[87, -23], [71, -38]] as Point[],
  /** Screwed in from outside */
  balanceTensioner: 40,
  pumpPivot: [60, 9] as Point,
}
/** Screws of the plates that hold the front bearings of the balance shafts */
export const holders: Record<'exhaust' | 'intake', Point> = { exhaust: [shafts.exhaust[0] + 4, 161], intake: [104, 111] }
/** Bearing bridge in front of the camshafts: its screws in the head, and those of the slide rail on top */
export const bridgeScrews: Point[] = [[-26, 302], [0, 320], [26, 302]]
export const topRail: Point[] = [[-16, 427], [16, 427]]
/** Pins and screws that go into the front wall of the block, with the radius of their hole */
export const blockPins: [number, number, number][] = [
  [...rails.camGuide[1]!, 3.05], [...rails.camGuide[2]!, 3.05], ...rails.camTensioner.map(([z, y]): [number, number, number] => [z, y, 3.05]),
  [...rails.balancePivot, 4.05], ...rails.balanceGuide.map(([z, y]): [number, number, number] => [z, y, 3.05]), ...rails.slide.map(([z, y]): [number, number, number] => [z, y, 3.05]),
  [...rails.pumpPivot, 4.05], [...shafts.idler, 5.05], [...holders.exhaust, 3.05], [...holders.intake, 3.05],
]

// ------------------------------------------------------------ outside
/** Ribbed belt: alternator and tensioner, as [z, y] */
export const ribbed = { alternator: [192, 62] as Point, roller: [99, 106] as Point, pivot: [147, 130] as Point }
export const subframeScrews: Point[] = [[-152, 111], [-150, 28], [-92, 137], [-96, 28]]
export const subframeZ = 112.05
export const filter = { x: -140, z: 158, low: 142, top: 232, r: 38 }
export const cooler = { x: -80, y: 102, z: 148, plates: 9 }
/** Coolant pump with the thermostat, under the intake manifold. `hot` and `cold` are its openings to the block, as [x, y] */
export const module = {
  z: 106.05, hot: [0, 164] as Point, cold: [56, 153] as Point,
  screws: [[-20, 150], [26, 176], [30, 134], [88, 172], [84, 140]] as Point[],
  thermostat: { x: 34, z: 150, low: 94, top: 146 },
}
export const moduleWays = {
  hot: [[0, 164, 107], [3, 162, 122], [7, 146, 138], [6, 108, 143], [2, 66, 150], [0, 40, 162]] as Spot[],
  short: [[7, 144, 139], [18, 141, 145], [34, 140, 150]] as Spot[],
  radiator: [[34, 98, 150], [34, 70, 154], [36, 42, 164]] as Spot[],
}
/** Outlet for the heater at the gearbox end of the head */
export const heater = { y: L.headBottom + 42, screws: [[-27, L.headBottom + 42], [6, L.headBottom + 13]] as Point[] }
export const heaterWay: Spot[] = [[X.headRear + 2, heater.y, 0], [X.headRear + 16, heater.y, 0], [X.headRear + 28, heater.y + 4, 10], [X.headRear + 32, heater.y + 10, 34]]
export const intakeScrews = L.cylinders.flatMap((c): [number, number, number][] => [[L.cylinderX(c) - 33, 76, 3.05], [L.cylinderX(c) + 33, 76, 3.05]])
export const exhaustScrews = [-1, 1].flatMap((k): [number, number, number][] => [[k * 176, 44, 4.05], [k * 88, 70, 4.05], [k * 88, 14, 4.05]]).concat([[0, 70, 4.05], [0, 14, 4.05]])
export const vacuumScrews: Point[] = [[-L.camZ - 30, L.camY - 22], [-L.camZ + 30, L.camY - 22], [-L.camZ, L.camY - 36]]
export const coverStuds: Point[] = [[-130, 90.5], [66, 90.5], [66, -90.5]]
export const knock = { x: -50, y: 140, face: 76 }
export const fillerX = -88
/** Channel in which the hot coolant comes down from the head, and its way out to the side */
export const hotChannel = { x: 0, z: 66, r: 5 }
/** Screws of the oil pump in the first bearing wall, as [x, z] */
export const pumpLegs: Point[] = [[-173, -64], [-173, 64]]
