import { fourDress } from '../../fours/dress'
import type { BufferGeometry } from 'three'
import { box, circle, blend, trace, type Point } from '../../../core/geometry/outline'
import { bore } from '../../../core/geometry/pipe'
import { extrude, moved, revolve, rod } from '../../../core/geometry/solid'
import { coreBuilders, once, type CoreSpec } from '../../fours/core'
import { headParts } from '../../fours/head'
import { layout as L, ports as P } from './layout'
import { belt } from './drives'
import * as E from './lower'
import { fuelParts } from '../../fours/fuel'
import { flywheelParts } from '../../fours/flywheel'
import * as N from '../../fours/sensors'
import { intakeParts } from '../../fours/intake'
import { turboParts } from '../../fours/turbo'
import { routes } from './routes'
import * as I from './intake'
import * as O from './outer'
import * as R from './electrics'
import { bearings, camDrive, coverScrews, coverStuds, exhaustScrews, filter, flangeScrews, frameBolts, frameTop, intakeScrews, journal, knockBosses, n205, pumpDuct, pumpCam, pumpScrews, sump, sumpBolts, thermostat, vacuumScrews, water, wide, X } from './places'
import * as T from './timing'
import { lowPosts, topPosts } from './timing'
import * as U from './unit'
import { railPivot, unitThreads } from './unit'

const W = flywheelParts({ blockRear: X.blockRear, flywheel: X.flywheel, bolts: 6 })
const F = fuelParts(L, routes, pumpCam)
const { pumpFeet } = F
const M = intakeParts(L, P, routes, intakeScrews)
const H = turboParts(L, P, routes, exhaustScrews)
/** Top of the bearing frame */
const y0 = L.camY + frameTop
const shaft = (side: 'intake' | 'exhaust') => ({
  core: 11, journal, bearings: bearings[side],
  ...(side === 'intake'
    ? { from: -184, to: 189.8, pump: pumpCam, ends: [] as BufferGeometry[], bore: [{ radius: 5.1, from: 150, to: 198 }] }
    : { from: -184, to: 191, ends: [revolve([[0, -183], [12.5, -183], [12.5, X.belt + 13], [11, X.belt + 12], [11, X.belt - 8], [5.1, X.belt - 8], [5.1, -200], [0, -197]], 'x', { segments: 48, finish: 1 })] }),
})
/** Table over the inlet camshaft that carries the high-pressure pump. It stands on the edge of the frame. */
const pumpSeat = () => {
  const plan = [130, 200, 20, 110] as const
  const y = L.camY
  return [
    extrude(trace(blend(5, box(X.pumpCam - 22, X.pumpCam + 20, 33, 95, 7)), plan), 'y', y + 28, y + 40, { chamferEnd: 1, finish: (p, n) => (n.y > 0.8 && p.y > y + 39 ? 1 : 0) }),
    extrude(trace(box(X.pumpCam - 22, X.pumpCam + 20, 86, 95, 3), plan), 'y', y + 0.03, y + 29),
  ]
}
const n205Shapes = once(R.n205Parts)
const spark = once(R.spark)
const knock = (i: 0 | 1) => {
  const [x, y, face] = knockBosses[i]!
  return N.knock(x, y, face)
}
const last = L.mainX[0]! - L.mainHalf

const spec: CoreSpec = {
  block: {
    front: X.blockFront, rear: X.blockRear, sump, wide, wall: L.dim('block-wall'), frontHole: 38, sumpBolts,
    frontBolts: [[-62, 200], [66, 206], [-70, 120], [-100, 30], [100, 30], [-100, -30], [100, -30]] as Point[],
    bellBolts: [[-68, 196], [-114, 158], [-139, 92], [-136, 8], [-112, -44], [68, 196], [114, 158], [139, 92], [136, 8], [112, -44]] as Point[],
    frontPins: [...flangeScrews, ...pumpScrews, ...lowPosts].map(([z, y]): [number, number, number] => [z, y, 3.05]).concat([[92, 44, 5.05], [railPivot[0], railPivot[1], 4.05]]),
    pocket: { z: 58, y: 127, r: 30, depth: 17 },
    bosses: {
      intake: [[-150, 70, 112, 11], [-150, 4, 112, 11], [-96, 70, 112, 11], [-96, 4, 112, 11], [-52, 40, 112, 10.5], ...knockBosses.map(([x, y, face]): [number, number, number, number] => [x, y, face, 11]), [-44, -36, 8, 8.5], [148, 60, 16]],
      exhaust: [[-132, 96, 16], [-44, 120, 16], [44, 96, 16], [132, 60, 16], [-88, 20, 10], [0, 20, 10], [88, 20, 10], [-44, -36, 8, 8.5], [44, -36, 8, 8.5]],
    },
    lowThreads: unitThreads,
    tools: [moved(rod('z', 15, 72, 120, 0, 0, 40), thermostat.x, thermostat.y, 0), bore(pumpDuct, 5.6, 3, 24)],
    pads: [
      { s: 1, outline: blend(6, circle(thermostat.x, thermostat.y, 21), ...thermostat.screws.map(([x, y]) => circle(x, y, 8))), bounds: [-215, -130, 85, 165], to: thermostat.z, holes: thermostat.screws.map(([x, y]) => [x, y, 3.05] as const) },
      // Oil filter housing with the cooler
      { s: 1, outline: blend(6, box(26, 126, 22, 104, 12), ...filter.screws.map(([x, y]) => circle(x, y, 9))), bounds: [10, 140, 0, 125], to: 108, holes: [[52, 78, 7], [98, 78, 7], ...filter.screws.map(([x, y]) => [x, y, 4.05] as const)] },
    ],
  },
  crank: {
    nose: [[0, last + 1], [L.mainRadius + 1, last + 1], [L.mainRadius + 1, last - 5], [24, last - 6], [24, -224], [16, -224], [16, -249], [7.1, -249], [7.1, -205], [0, -201]],
    flange: { to: X.flywheel, radius: 42, bolts: 6, circle: 30, thread: 10 },
  },
  head: {
    front: X.headFront, rear: X.headRear, bearings, journal, frameBolts,
    manifoldScrews: { intake: intakeScrews, exhaust: exhaustScrews },
    drive: { from: X.camChain - 6.5, to: X.headRear - 7.5, r: camDrive.room },
    coolantOut: [42, 0, 15],
    ends: [['exhaust', 'front', 21], ['exhaust', 'rear', 20], ['intake', 'front', 9]],
    tools: [
      // Threads for the tensioner and the guide roller of the belt, its guards, and the coolant outlet
      ...[[belt.centre.tensioner[0] + 5, belt.centre.tensioner[1] + 3, 4.05], [...belt.centre.guide, 4.05], ...topPosts.map((p) => [...p, 3.05])].map(([z, y, r]) => moved(rod('x', r!, X.headFront - 4, X.headFront + 14, 0, 1, 28), 0, y, z)),
      ...[...water.outletScrews, ...vacuumScrews].map(([z, y]) => moved(rod('x', 3.05, X.headRear - 12, X.headRear + 4, 0, 1, 24), 0, y, z)),
    ],
  },
  frame: { split: frameTop, more: [...pumpSeat(), ...coverScrews.map(([x, z]) => moved(rod('y', 6.8, L.camY + 0.03, y0, 0, (_, n) => (n.y > 0.8 ? 1 : 0), 28), x, 0, z)), moved(rod('y', 13.5, L.camY + 0.03, L.camY + 44, 1, (_, n) => (n.y > 0.8 ? 1 : 0), 48), n205.x, 0, n205.z)], holes: [...coverScrews.map(([x, z]) => moved(rod('y', 3.05, L.camY + 2, y0 + 3, 0, 1, 20), x, 0, z)), ...pumpFeet.map(([x, z]) => moved(rod('y', 3.05, L.camY + 29.5, L.camY + 45, 0, 1, 20), x, 0, z)), moved(rod('y', 10.53, L.camY + 8, L.camY + 60, 0, 1, 48), n205.x, 0, n205.z), moved(rod('y', 14.03, L.camY + 8, L.camY + 50, 0, 2, 64), X.pumpCam, 0, L.camZ)] },
  shafts: { intake: shaft('intake'), exhaust: shaft('exhaust') },
}
const core = coreBuilders(L, P, spec)
const head = headParts(L, P, spec.head)
/** Cover over the camshafts. The coils and the valve of the cam adjuster stand in its openings. */
const camCover = () => head.cover(frameTop, coverScrews,
  coverStuds.map(([x, z]) => moved(rod('y', 7, y0 + 0.03, L.camY + 30, 0.8, (_, n) => (n.y > 0.8 ? 1 : 0), 32), x, 0, z)),
  [moved(rod('y', 14.2, y0 - 5, y0 + 80, 0, 0, 44), n205.x, 0, n205.z), extrude(trace(box(X.pumpCam - 22.6, X.pumpCam + 20.6, 32.4, 120, 2), [130, 200, 20, 130]), 'y', y0 - 5, y0 + 80)])

/** Where the tube of the dipstick goes into the block */
const dipFoot = [-52, 40, 112.7] as const
const D = fourDress(L, { plug: L.camY + frameTop + 38.1, end: 252, foot: dipFoot, before: [[-58, 62, 138], [-72, 110, 168], [-79, 160, 214]], pressure: [130, 92, 245.2] })

export const builders = {
  ...core,
  // ------------------------------------------------------------ timing
  beltPiece: T.beltPiece, crankSprocket: T.crankSprocket, diamondWasher: T.diamondWasher, crankBolt: T.crankBolt, camSprocket: T.camSprocket, camSprocketBolt: T.camSprocketBolt,
  tensionerRoller: T.tensionerRoller, tensionerHub: T.tensionerHub, tensionerNut: T.tensionerNut, guideRoller: T.guideRoller, guideBolt: T.guideBolt,
  topGuard: T.topGuard, lowGuard: T.lowGuard, rearGuard: T.rearGuard, topGuardScrews: T.topGuardScrews, lowGuardScrews: T.lowGuardScrews, camSeal: T.camSeal,
  camLinkInner: T.camLinkInner, camLinkOuter: T.camLinkOuter, exhaustChainSprocket: T.exhaustChainSprocket, adjusterHousing: T.adjusterHousing, adjusterCover: T.adjusterCover, adjusterRotor: T.adjusterRotor,
  adjusterBolt: T.adjusterBolt, camTensioner: T.camTensioner, camTensionerShoe: T.camTensionerShoe, camTensionerSpring: T.camTensionerSpring, camTensionerBolts: T.camTensionerBolts,
  // ------------------------------------------------------------ balance shafts and oil pump
  pumpHousing: U.pumpHousing, pumpCover: U.pumpCover, pumpCoverBolts: U.pumpCoverBolts, pumpOuterRotor: U.pumpOuterRotor, pumpInnerRotor: U.pumpInnerRotor, balanceHousing: U.balanceHousing,
  housingBolts: U.housingBolts, unitBolts: U.unitBolts, balanceShaft: U.balanceShaft, inputShaft: U.inputShaft, unitLinkInner: U.unitLinkInner, unitLinkOuter: U.unitLinkOuter, crankChainSprocket: U.crankChainSprocket,
  pumpSprocket: U.pumpSprocket, pumpSprocketBolt: U.pumpSprocketBolt, balanceSprocket: U.balanceSprocket, balanceSprocketBolt: U.balanceSprocketBolt, unitRail: U.unitRail, unitRailPin: U.unitRailPin, pickup: U.pickup,
  // ------------------------------------------------------------ both ends and the sump
  frontFlange: E.frontFlange, flangeBolts: E.flangeBolts, frontSeal: E.frontSeal, oilPan: E.oilPan, oilPanBolts: E.oilPanBolts, drainScrew: E.drainScrew, rearFlange: W.rearFlange, rearFlangeBolts: W.rearFlangeBolts,
  flywheel: W.flywheel, flywheelSecond: W.flywheelSecond, flywheelSprings: W.flywheelSprings, flywheelBolts: W.flywheelBolts, crankPulley: E.crankPulley, crankPulleyBolts: E.crankPulleyBolts,
  // ------------------------------------------------------------ outside
  ribBelt: O.ribBelt, alternator: O.alternatorHousing, alternatorRotor: O.alternatorRotor, bracket: O.bracket, bracketBolts: O.bracketBolts, alternatorBolts: O.alternatorBolts, ribTensioner: O.ribTensioner, ribRoller: O.ribRoller, ribTensionerBolt: O.ribTensionerBolt, ribPost: O.ribPost,
  coolantPump: O.coolantPump, coolantPumpBolts: O.coolantPumpBolts, impeller: O.impeller, thermostatHousing: O.thermostatHousing, thermostatBolts: O.thermostatBolts, thermostatValve: O.thermostatValve, thermostatSpring: O.thermostatSpring,
  outlet: O.outlet, outletBolts: O.outletBolts, coolantPipe: O.coolantPipe, hoses: O.hoses, filterHolder: O.filterHolder, filterHolderBolts: O.filterHolderBolts, filterInsert: O.filterInsert, filterCap: O.filterCap,
  oilCooler: O.oilCooler, oilSwitch: O.oilSwitch,
  camCover, camCoverScrews: () => head.coverScrews(frameTop, coverScrews),
  // ------------------------------------------------------------ exhaust and turbocharger
  exhaustManifold: H.manifold, clampBar: H.clampBar, exhaustGasket: H.manifoldGasket, exhaustNuts: H.manifoldNuts, bearingHousing: H.bearingHousing, turbineShaft: H.turbineShaft, compressorWheel: H.compressorWheel,
  compressorHousing: H.compressorHousing, backPlate: H.backPlate, turboClamp: H.turboClamp, wastegateUnit: H.wastegateUnit, wastegateLever: H.wastegateLever, n249: H.n249, n249Plunger: H.n249Plunger, n249Spring: H.n249Spring,
  n75: H.n75, oilFeed: H.oilFeed, oilReturn: H.oilReturn, waterIn: H.waterIn, waterOut: H.waterOut, intakeHose: H.intakeHose, catalyst: H.catalyst, catalystCore: H.catalystCore, catalystNuts: H.catalystNuts, probeOne: () => H.probe(0), probeTwo: () => H.probe(1),
  // ------------------------------------------------------------ intake
  intakeManifold: M.manifold, intakeGasket: M.manifoldGasket, intakeScrews: M.manifoldScrews, flaps: M.flaps, flapMotor: M.flapMotor, g336: M.g336, g42: M.g42, throttleBody: M.throttleBody, throttleLid: M.throttleLid,
  throttlePlate: M.throttlePlate, throttleScrews: M.throttleScrews, chargePipe: M.chargePipe, engineCover: I.cover, engineCoverBase: I.coverBase, airFilter: I.airFilter, coverMounts: () => I.coverMounts(L.camY + 30.05), airHoseClip: I.airHoseClip,
  // ------------------------------------------------------------ fuel
  fuelPump: F.pump, fuelPumpLid: F.pumpLid, fuelPumpScrews: F.pumpScrews, tappet: F.tappet, plunger: F.plunger, plungerSpring: F.plungerSpring, fuelInletValve: F.inletValve, fuelOutletValve: F.outletValve, n276: F.n276,
  fuelRail: F.rail, relief: F.relief, fuelLine: F.line, injector: F.injectorShape, g247: F.g247, g410: F.g410,
  // ------------------------------------------------------------ ignition and sensors
  sparkPlug: () => spark().metal, sparkPlugCeramic: () => spark().ceramic, coil: R.coil, n205Valve: () => n205Shapes().valve, n205Coil: () => n205Shapes().coil, g40: R.g40,
  knockOne: () => knock(0), knockTwo: () => knock(1), senderRing: N.senderRing, g28: N.g28, g62: R.g62, vacuumBody: R.vacuumBody, vacuumRotor: R.vacuumRotor, vacuumBolts: R.vacuumBolts,
  ...D,
} satisfies Record<string, () => BufferGeometry>

export type ShapeName = keyof typeof builders
export type Shapes = Record<ShapeName, BufferGeometry>
