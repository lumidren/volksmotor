import { fourDress } from '../../fours/dress'
import { type BufferGeometry } from 'three'
import { bar, blend, box, circle, overlap, trace, type Outline, type Point } from '../../../core/geometry/outline'
import { bore } from '../../../core/geometry/pipe'
import { extrude, moved, revolve, rod } from '../../../core/geometry/solid'
import { coreBuilders, once, type CoreSpec } from '../../fours/core'
import { flywheelParts } from '../../fours/flywheel'
import { fuelParts } from '../../fours/fuel'
import { intakeParts } from '../../fours/intake'
import * as N from '../../fours/sensors'
import { turboParts } from '../../fours/turbo'
import { dim } from '../facts'
import { coolantBelt, shafts as S } from './drives'
import { layout as L, ports as P } from './layout'
import * as E from './lower'
import * as O from './outside'
import {
  bearings, blockPins, bridgeScrews, coverStuds, exhaustScrews, fillerX, frameBolts, heater, hotChannel, intakeScrews, journal, knock, lowCoverScrews, module as M, pumpCam, pumpLegs, rails, split,
  subframeScrews, subframeZ, sump, sumpBolts, topCoverScrews, vacuumScrews, wide, X,
} from './places'
import { hotWay, routes } from './routes'
import * as B from './shafts'
import * as T from './timing'
import * as H from './top'

const W = flywheelParts({ blockRear: X.blockRear, flywheel: X.flywheel, bolts: dim('flywheel-bolt-count') })
const F = fuelParts(L, routes, pumpCam)
const I = intakeParts(L, P, routes, intakeScrews)
const U = turboParts(L, P, routes, exhaustScrews)
const spark = once(H.spark)
const last = L.mainX[0]! - L.mainHalf
const y = L.camY
/** Openings where the camshafts and the pins pass the wall of the chain room */
const shaftHoles: Outline[] = [circle(L.camZ, y, 21), circle(-L.camZ, y, 21)]
const wallBack = X.headFront + 0.5
const along = (r: number, from: number, to: number, [z, h]: Point, finish = 1) => moved(rod('x', r, from, to, 0, finish, 32), 0, h, z)
const [pz, py] = coolantBelt.pump
/** Room for the belt of the coolant pump, open to the side of the block */
const beltRoom: Outline = blend(6, circle(...S.intake, 20), bar(S.intake, [pz, py], 22), circle(pz, py, 27))

const shaft = (side: 'intake' | 'exhaust') => ({
  core: 11, journal, bearings: bearings[side],
  ...(side === 'intake'
    ? { from: -184, to: 197, pump: pumpCam, ends: [revolve([[0, -183], [12.5, -183], [12.5, -199], [0, -199]].reverse() as Point[], 'x', { segments: 48, finish: 1 })], bore: [{ radius: 5.1, from: -205, to: -150 }] }
    : { from: -184, to: 192, ends: [revolve([[0, -183], [12.5, -183], [12.5, -203], [11, -203.4], [11, -231], [0, -231]].reverse() as Point[], 'x', { segments: 48, finish: 1 })] }),
})
const pumpSeat = () => {
  const plan = [130, 210, 20, 110] as const
  return [extrude(trace(blend(5, circle(X.pumpCam, L.camZ, 20), ...F.pumpFeet.map(([x, z]) => circle(x, z, 8))), plan), 'y', y + 27, y + 40, { chamferEnd: 1, finish: (p, n) => (n.y > 0.8 && p.y > y + 39 ? 1 : 0) })]
}

const spec: CoreSpec = {
  block: {
    front: X.blockFront, rear: X.blockRear, sump, wide, wall: L.dim('block-wall'), frontHole: 38, sumpBolts, frontBolts: [], frontPins: blockPins,
    bellBolts: [[-68, 196], [-114, 158], [-139, 92], [-136, 8], [-112, -44], [68, 196], [114, 158], [139, 92], [136, 8], [112, -44]] as Point[],
    bosses: {
      intake: [...subframeScrews.map(([x, h]): [number, number, number, number] => [x, h, subframeZ - 0.05, 11]), [knock.x, knock.y, knock.face, 11], [-52, 50, 110, 10], [148, 40, 14], [30, 40, 12]],
      exhaust: [[-44, 176, 70.9, 9], [44, 62, 101.9, 10], [0, 20, 10], [132, 60, 16], [-132, 40, 14], [88, 20, 10], [-88, 20, 10]],
    },
    lowThreads: pumpLegs,
    tunnels: [
      { z: S.exhaust[0], y: S.exhaust[1], r: B.size.exhaust.room, from: -212, to: 118.5 }, { z: S.exhaust[0], y: S.exhaust[1], r: 12.05, from: 117, to: 150 },
      { z: S.intake[0], y: S.intake[1], r: B.size.intake.room, from: -212, to: 118.5 }, { z: S.intake[0], y: S.intake[1], r: 12.05, from: 117, to: 170 },
    ],
    solids: [
      ...T.chainRoom(sump, split, lowCoverScrews, X.blockFront - 4, [circle(0, 0, 38)]),
      // Foot of the chain room on the sump
      extrude(trace(overlap(box(X.caseFront, -192, -121, 121, 6), (x, z) => Math.min(x + 242, 116 - Math.abs(z))), [-270, -170, -140, 140]), 'y', sump, sump + 8, { finish: (_, n) => (n.y < -0.8 ? 1 : 0) }),
      // Wall around the belt of the coolant pump
      extrude(trace(circle(...S.intake, 24), [50, 130, 40, 120]), 'x', 156, X.blockRear),
      // Channel for the hot coolant from the head
      moved(rod('y', 9.5, 158, L.deck, 0, 0, 36), hotChannel.x, 0, hotChannel.z),
      // Seat of the tensioner that is screwed in from outside
      moved(rod('z', 14, -128, -100, 0.6, (p, n) => (n.z < -0.8 && p.z < -127 ? 1 : 0), 44), X.balance, rails.balanceTensioner, 0),
    ],
    tools: [
      ...T.coverThreads(lowCoverScrews), moved(rod('z', 9.05, -140, -90, 0, 1, 40), X.balance, rails.balanceTensioner, 0), moved(rod('z', 14.5, -170, -128, 0, 1, 44), X.balance, rails.balanceTensioner, 0),
      extrude(trace(beltRoom, [40, 190, 40, 190]), 'x', 161, X.blockRear + 15),
      moved(rod('y', hotChannel.r, 166, L.deck + 2, 0, 0, 32), hotChannel.x, 0, hotChannel.z), bore(hotWay, hotChannel.r, 4, 28),
      bore([[M.cold[0], M.cold[1], 108], [M.cold[0] - 6, M.cold[1] + 2, 78], [M.cold[0] - 11, M.cold[1] + 3, 50]], 8.5, 2, 30),
      // Oil from the block into the subframe and back
      moved(rod('z', 6.5, 96, 116, 0, 0, 28), -128, 118, 0), moved(rod('z', 5.5, 100, 116, 0, 0, 28), -106, 84, 0),
    ],
    pads: [
      { s: 1, outline: blend(7, circle(...M.hot, 15), circle(...M.cold, 18), ...M.screws.map(([x, h]) => circle(x, h, 8)), bar([0, 162], [88, 152], 9)), bounds: [-50, 130, 105, 200], to: M.z - 0.05, holes: M.screws.map(([x, h]) => [x, h, 3.05] as const) },
      { s: 1, outline: blend(6, circle(-128, 118, 12), circle(-106, 84, 10), bar([-128, 118], [-106, 84], 8)), bounds: [-150, -80, 70, 135], to: subframeZ - 0.05, holes: [] },
    ],
  },
  crank: {
    nose: [[0, last + 1], [27, last + 1], [27, -200.5], [0, -200.5]], bore: { radius: 8.1, to: -165 },
    flange: { to: X.flywheel, radius: 42, bolts: dim('flywheel-bolt-count'), circle: 30, thread: 10 },
  },
  head: {
    front: X.headFront, rear: X.headRear, bearings, journal, frameBolts, manifoldScrews: { intake: intakeScrews, exhaust: exhaustScrews },
    channels: [[hotChannel.x, hotChannel.z, hotChannel.r]], coolantOut: [42, 0, 12],
    ends: [['exhaust', 'front', 20.95], ['exhaust', 'rear', 20], ['intake', 'front', 20.95], ['intake', 'rear', 9]],
    extra: T.chainRoom(split + 1, y, topCoverScrews.filter(([, h]) => h < y + 7), wallBack, shaftHoles),
    tools: [
      ...T.coverThreads(topCoverScrews.filter(([, h]) => h < y + 7)),
      ...[...bridgeScrews, rails.camGuide[0]!].map((p) => along(3.05, -197, X.headFront + 14, p)), along(4.05, -197, X.headFront + 14, rails.camPivot),
      ...[...heater.screws, ...vacuumScrews].map((p) => along(3.05, X.headRear - 12, X.headRear + 4, p)),
    ],
  },
  frame: {
    more: [
      ...pumpSeat(), ...T.chainRoom(y + 0.03, 470, topCoverScrews.filter(([, h]) => h > y - 5), wallBack, shaftHoles), ...coverStuds.map(([x, z]) => moved(rod('y', 7, y + 0.03, y + 30, 0.8, (_, n) => (n.y > 0.8 ? 1 : 0), 32), x, 0, z)),
      moved(rod('y', 17, y + 14, y + 34, 0.8, (_, n) => (n.y > 0.8 ? 1 : 0), 44), fillerX, 0, 0),
    ],
    holes: [
      ...T.coverThreads(topCoverScrews.filter(([, h]) => h > y - 5)), ...F.pumpFeet.map(([x, z]) => moved(rod('y', 3.05, y + 29.5, y + 45, 0, 1, 20), x, 0, z)), moved(rod('y', 14.03, y + 8, y + 50, 0, 2, 64), X.pumpCam, 0, L.camZ),
      moved(rod('y', 13, y + 8, y + 40, 0, 1, 44), fillerX, 0, 0),
    ],
  },
  shafts: { intake: shaft('intake'), exhaust: shaft('exhaust') },
}
const core = coreBuilders(L, P, spec)

/** Where the tube of the dipstick goes into the block */
const dipFoot = [-52, 50, 110.7] as const
const D = fourDress(L, { plug: L.camY + 44.1, end: 232, foot: dipFoot, before: [[-54, 56, 140], [-66, 84, 184], [-76, 140, 214]], hall: [212.1, 392.2, 62] })

export const builders = {
  ...core,
  // ------------------------------------------------------------ chains
  linkInner: T.linkInner, linkOuter: T.linkOuter, crankSprocket: T.crankSprocket, camTensionRail: T.camTensionRail, camGuideRail: T.camGuideRail, balanceTensionRail: T.balanceTensionRail, balanceGuideRail: T.balanceGuideRail,
  balanceSlideRail: T.balanceSlideRail, pumpTensionRail: T.pumpTensionRail, pumpRailSpring: T.pumpRailSpring, camPivotPin: T.camPivotPin, camGuideScrews: T.camGuideScrews, balancePivotPin: T.balancePivotPin,
  balanceGuideScrews: T.balanceGuideScrews, slideScrews: T.slideScrews, pumpPivotPin: T.pumpPivotPin, camTensioner: T.camTensioner, camTensionerScrews: T.camTensionerScrews, camTensionerPiston: T.camTensionerPiston,
  camTensionerSpring: T.camTensionerSpring, balanceTensionerBody: T.balanceTensionerBody, balanceTensionerPiston: T.balanceTensionerPiston, balanceTensionerSpring: T.balanceTensionerSpring, camExhaustSprocket: T.exhaustSprocket,
  adjusterHousing: T.adjusterHousing, adjusterCover: T.adjusterCover, adjusterRotor: T.adjusterRotor, centralValve: T.centralValve, bearingBridge: T.bearingBridge, bridgeBolts: T.bridgeBolts, topSlideRail: T.topSlideRail,
  topRailScrews: T.topRailScrews, topCover: T.topCover, topCoverBolts: T.topCoverBolts, lowCover: T.lowCover, lowCoverBolts: T.lowCoverBolts, frontSeal: T.frontSeal, n205: T.n205, damper: T.damper, centralBolt: T.centralBolt,
  // ------------------------------------------------------------ balance shafts and oil pump
  exhaustShaft: B.exhaustShaft, intakeShaft: B.intakeShaft, shaftTube: B.shaftTube, exhaustHolder: B.exhaustHolder, intakeHolder: B.intakeHolder, holderScrews: B.holderScrews, balanceSprocket: B.exhaustSprocket, idler: B.idler, idlerPin: B.idlerPin,
  intakeGear: B.intakeGear, intakeGearScrew: B.intakeGearScrew, coolantDrive: B.coolantDrive, coolantDriveScrew: B.coolantDriveScrew, pumpBody: B.pumpBody, pumpFront: B.pumpFront, pumpFrontScrews: B.pumpFrontScrews, pumpDriveGear: B.pumpDriveGear,
  pumpDrivenGear: B.pumpDrivenGear, pumpSprocket: B.pumpSprocket, pumpSprocketNut: B.pumpSprocketNut, pumpScrews: B.pumpScrews, reliefPiston: B.reliefPiston, reliefSpring: B.reliefSpring, reliefPlug: B.reliefPlug, pickup: B.pickup,
  // ------------------------------------------------------------ sump and flywheel
  upperPan: E.upperPan, upperPanBolts: E.upperPanBolts, lowerPan: E.lowerPan, lowerPanBolts: E.lowerPanBolts, drainScrew: E.drainScrew, baffle: E.baffle, levelSender: E.levelSender,
  rearFlange: W.rearFlange, rearFlangeBolts: W.rearFlangeBolts, flywheel: W.flywheel, flywheelSecond: W.flywheelSecond, flywheelSprings: W.flywheelSprings, flywheelBolts: W.flywheelBolts,
  // ------------------------------------------------------------ outside
  ribBelt: O.ribBelt, alternator: O.alternatorHousing, alternatorRotor: O.alternatorRotor, subframe: O.subframe, subframeBolts: O.subframeBolts, alternatorBolts: O.alternatorBolts, ribTensioner: O.ribTensioner, ribRoller: O.ribRoller,
  ribTensionerBolt: O.ribTensionerBolt, oilFilter: O.oilFilter, oilCooler: O.oilCooler, oilSwitch: O.oilSwitch, coolantModule: O.coolantModule, moduleScrews: O.moduleScrews, pumpWheel: O.wheel, pumpPulley: O.pumpPulley, coolantBeltPiece: O.beltPiece,
  thermostatValve: O.thermostatValve, thermostatSpring: O.thermostatSpring, g62: O.g62, heaterOutlet: O.heaterOutlet, heaterScrews: O.heaterScrews,
  // ------------------------------------------------------------ exhaust and turbocharger
  exhaustManifold: U.manifold, clampBar: U.clampBar, exhaustGasket: U.manifoldGasket, exhaustNuts: U.manifoldNuts, bearingHousing: U.bearingHousing, turbineShaft: U.turbineShaft, compressorWheel: U.compressorWheel,
  compressorHousing: U.compressorHousing, backPlate: U.backPlate, turboClamp: U.turboClamp, wastegateUnit: U.wastegateUnit, wastegateLever: U.wastegateLever, n249: U.n249, n249Plunger: U.n249Plunger, n249Spring: U.n249Spring,
  n75: U.n75, oilFeed: U.oilFeed, oilReturn: U.oilReturn, waterIn: U.waterIn, waterOut: U.waterOut, intakeHose: U.intakeHose, catalyst: U.catalyst, catalystCore: U.catalystCore, catalystNuts: U.catalystNuts, probeOne: () => U.probe(0), probeTwo: () => U.probe(1),
  // ------------------------------------------------------------ intake and fuel
  intakeManifold: I.manifold, intakeGasket: I.manifoldGasket, intakeScrews: I.manifoldScrews, flaps: I.flaps, flapMotor: H.flapMotor, g336: I.g336, g42: I.g42, throttleBody: I.throttleBody, throttleLid: I.throttleLid,
  throttlePlate: I.throttlePlate, throttleScrews: I.throttleScrews, chargePipe: I.chargePipe, engineCover: H.cover, coverMounts: () => H.coverMounts(y + 30.05),
  fuelPump: F.pump, fuelPumpLid: F.pumpLid, fuelPumpScrews: F.pumpScrews, tappet: F.tappet, plunger: F.plunger, plungerSpring: F.plungerSpring, fuelInletValve: F.inletValve, fuelOutletValve: F.outletValve, n276: F.n276,
  fuelRail: F.rail, railPlug: F.relief, fuelLine: F.line, injector: F.injectorShape, g247: F.g247,
  // ------------------------------------------------------------ ignition and sensors
  sparkPlug: () => spark().metal, sparkPlugCeramic: () => spark().ceramic, coil: H.coil, g40: H.g40, knock: () => N.knock(knock.x, knock.y, knock.face), senderRing: N.senderRing, g28: N.g28, vacuumBody: H.vacuumBody, vacuumRotor: H.vacuumRotor,
  vacuumBolts: H.vacuumBolts, fillerCap: H.fillerCap,
  ...D,
} satisfies Record<string, () => BufferGeometry>

export type ShapeName = keyof typeof builders
export type Shapes = Record<ShapeName, BufferGeometry>
