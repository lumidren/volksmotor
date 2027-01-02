import type { Spot } from '../../../core/geometry/pipe'
import { dim } from '../facts'

/**
 * Where everything is in the car. The engine stays where it is: +x is the left side of the
 * car, +z the front. Places in the car are easier to read as `u` (sideways from the middle),
 * `h` (height above the road) and `s` (distance from the front end).
 */
export const middle = 65
export const road = -350
const axleFront = -215
const overhang = 883
export const size = { length: dim('car-length'), width: dim('car-width'), height: dim('car-height') }
export const front = axleFront + overhang
export const x = (u: number) => middle + u
export const y = (h: number) => road + h
export const z = (s: number) => front - s
export const at = (u: number, h: number, s: number): Spot => [x(u), y(h), z(s)]

/** Rims of 7 x 17 inches, as on the owner's car, with tyres of 225/45 R17 */
export const wheel = { radius: 317, width: 225, rim: 215.9, offset: 54 }
export const axles = {
  front: { s: overhang, z: axleFront, half: dim('track-front') / 2, disc: { radius: dim('disc-front') / 2, thick: dim('disc-front-thickness') } },
  rear: { s: overhang + dim('wheelbase'), z: axleFront - dim('wheelbase'), half: dim('track-rear') / 2, disc: { radius: dim('disc-rear') / 2, thick: dim('disc-rear-thickness') } },
}

/**
 * Joints of the suspension on the left side, as [u, h, w]: w is the distance ahead of the
 * axle. Estimated from VW's pictures, apart from tracks, wheels and brake discs.
 */
export const ahead = {
  strutTop: [560, 812, -35] as Spot,
  strutFoot: [630, 405, -6] as Spot,
  ball: [704, 205, 4] as Spot,
  armFront: [372, 214, -8] as Spot,
  armRear: [388, 214, -290] as Spot,
  rackEnd: [330, 246, -128] as Spot,
  tieEnd: [690, 256, -128] as Spot,
  barClamp: [290, 272, -264] as Spot,
  barEnd: [550, 250, -160] as Spot,
  linkTop: [566, 540, -66] as Spot,
  shaft: [684, 316, 0] as Spot,
  hub: [axles.front.half, 316, 0] as Spot,
}
/** Where the spring sits, along the strut from its foot */
export const strut = { seat: 236, spring: 250, springEnd: 384 }
/** Joints of the drive shafts at the gearbox. Each in the frame of its own side, so the long right one starts beyond the middle */
export const drive = { left: [327, 246, 70] as Spot, right: [-183, 246, 70] as Spot }

export const behind = {
  trailingBush: [556, 322, 425] as Spot,
  trailingEnd: [664, 303, 40] as Spot,
  upperIn: [330, 418, -6] as Spot,
  upperOut: [668, 432, -18] as Spot,
  tieIn: [352, 252, 108] as Spot,
  tieOut: [672, 238, 84] as Spot,
  lowerIn: [212, 222, -158] as Spot,
  lowerOut: [676, 214, -128] as Spot,
  springFoot: [470, 232, -142] as Spot,
  springTop: [470, 448, -142] as Spot,
  damperFoot: [630, 262, -74] as Spot,
  damperTop: [572, 735, -98] as Spot,
  barClamp: [330, 330, 168] as Spot,
  barEnd: [600, 318, 70] as Spot,
  linkFoot: [616, 244, 60] as Spot,
  hub: [axles.rear.half, 316, 0] as Spot,
}

/** Fuel tank under the rear seat bench, as u, h and s */
export const tank = { u: [-482, 130] as const, h: [185, 408] as const, s: [2760, 3270] as const }
export const pump = { u: -235, s: 3010, top: 408 }
export const filter = { u: -400, h: 226, from: 2560, to: 2700, r: 29 }
const P = (u: number, h: number, s: number) => at(u, h, s)
/** Black line: from the pump over the tank and down its side to the filter */
export const supplyLine: Spot[] = [P(-222, 424, 2992), P(-222, 440, 2975), P(-238, 440, 2920), P(-330, 432, 2860), P(-440, 423, 2800), P(-470, 360, 2745), P(-450, 276, 2742), P(-422, 234, 2736), P(-409, 226, 2719), P(-409, 226, 2700)]
/** Blue line: what the regulator lets go, back into the tank */
export const returnLine: Spot[] = [P(-388, 226, 2716), P(-388, 227, 2734), P(-392, 246, 2744), P(-410, 306, 2746), P(-436, 366, 2742), P(-400, 436, 2810), P(-318, 450, 2882), P(-262, 450, 2960), P(-250, 440, 2988), P(-250, 424, 3000)]
/** Where the line meets the hose of the fuel rail of the 1.6 MPI */
export const feedEnd: Spot = [204, 386.2, 65.4]
/** Single line from the filter under the floor to the engine. Its way is estimated */
export const engineLine = (end: Spot): Spot[] => [
  P(-400, 226, 2560), P(-400, 222, 2530), P(-404, 190, 2470), P(-404, 176, 2380), P(-404, 174, 2000), P(-404, 174, 1600), P(-396, 176, 1330), P(-340, 192, 1256), P(-40, 222, 1250), P(130, 262, 1208), P(206, 380, 1146),
  P(212, 560, 1124), P(208, 690, 1090), P(190, 742, 1000), P(160, 752, 820), [end[0] + 4, end[1] + 2, end[2] - 26], end,
]
export const charcoal = { u: -516, h: 628, s: 596, r: 46, height: 128 }
/** Vapour from the top of the tank to the charcoal filter */
export const breatherLine: Spot[] = [
  P(-60, 410, 2900), P(-70, 428, 2870), P(-200, 430, 2800), P(-400, 420, 2752), P(-478, 340, 2720), P(-470, 220, 2660), P(-440, 180, 2500), P(-432, 174, 2000), P(-432, 174, 1500), P(-430, 190, 1290), P(-440, 340, 1160), P(-448, 600, 1110), P(-470, 730, 960), P(-502, 772, 700), P(-504, 758, 612), P(-504, 736, 600),
]

/** Middle of the closed fuel flap in the right rear wing, and the way it faces, as u, h and s */
export const flap = { at: [-797, 918, 3703] as Spot, out: [-0.945, 0.31, 0.095] as Spot }
/** From the flap down between wheel and damper into the tank. The cap needs 56 mm behind the sheet */
export const fillerNeck: Spot[] = [P(-744, 901, 3698), P(-710, 881, 3694), P(-672, 842, 3660), P(-630, 748, 3490), P(-588, 620, 3390), P(-574, 500, 3340), P(-540, 408, 3290), P(-460, 360, 3236)]

/** Exhaust from the end of the front pipe to the tail pipe */
export const exhaust = {
  start: [[20, -46, -250], [20, -45, -300], [22, -38, -400], [28, -38, -500], [48, -84, -620], [62, -138, -740], [65, -150, -860], [65, -150, -1020]] as Spot[],
  middle: { s: [1680, 2150] as const, u: 0, h: 205 },
  over: [P(0, 205, 2140), P(0, 205, 2200), P(40, 208, 2400), P(150, 214, 2640), P(178, 216, 2800), P(178, 218, 3240), P(140, 222, 3390), P(118, 224, 3560), P(118, 226, 3690), P(150, 250, 3790)] as Spot[],
  rear: { s: [3780, 4080] as const, u: [110, 560] as const, h: 272 },
  tail: [P(520, 268, 4070), P(524, 264, 4160), P(528, 250, 4330), P(528, 238, 4470)] as Spot[],
}
