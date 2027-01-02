import type { BufferGeometry } from 'three'
import {
  buildAlternator, buildAlternatorBolts, buildAlternatorRotor, buildAncillaryBracket, buildAncillaryBracketBolts, buildCompressor, buildCompressorBolts, buildCompressorPulley,
  buildRibbedBelt, buildRibbedTensioner,
} from './ancillaries'
import {
  buildBeltTooth, buildCamPulley, buildCamPulleyBolt, buildCoolantPump, buildCoolantPumpBolts, buildCrankBolt, buildCrankPulley, buildCrankPulleyBolts, buildCrankToothed, buildEngineBracket,
  buildEngineBracketBolts, buildGuardBolts, buildGuardLower, buildGuardMiddle, buildGuardRear, buildGuardRearBolts, buildGuardUpper, buildImpeller, buildPumpWheel, buildTensioner, buildTensionerNut, buildTensionerRoller,
} from './beltDrive'
import { buildBlock } from './block'
import { buildCamFrame, buildCamSeal, buildCover, buildCoverBolts, buildCoverGasket, buildFillerCap, buildFrameNuts } from './camFrame'
import { buildCamshaft } from './camshaft'
import {
  buildConnection, buildConnectionBolts, buildCoolerHoses, buildF1, buildFilterBracket, buildFilterBracketBolts, buildFilterPaper, buildG62, buildOilCooler, buildOilFilter, buildSteelPipe,
  buildThermostatBolts, buildThermostatCover, buildThermostatFrame, buildThermostatSpring, buildThermostatValve,
} from './cooling'
import { buildCrankshaft, buildFlywheelBolts, buildSenderScrews, buildSenderWheel } from './crankshaft'
import { buildCoil, buildCoilBolts, buildG28, buildG40, buildG61, buildLead, buildSparkPlug } from './electrics'
import {
  buildAirHose, buildAirPump, buildAirPumpBolts, buildCombiValve, buildCombiValveBolts, buildExhaustManifold, buildFrontPipe, buildFrontPipeNuts, buildG130, buildG39, buildHeatShield, buildHeatShieldBolts, buildManifoldNuts,
} from './exhaust'
import { buildHead, buildHeadBolts, buildHeadCylinder, buildHeadGasket } from './head'
import {
  buildBreatherHose, buildFlaps, buildFuelFeed, buildG71, buildInjector, buildIntakeHose, buildLowerManifold, buildManifoldBolts, buildN156, buildRail, buildRailBolts, buildThrottleBody, buildThrottleBolts, buildThrottlePlate,
  buildUpperManifold, buildUpperScrews, buildVacuumUnit,
} from './intake'
import { top } from './layout'
import {
  buildBaffle, buildChainInnerLink, buildChainOuterLink, buildChainTensioner, buildChainTensionerBolt, buildCrankSprocket, buildDrainPlug, buildDriveGear, buildFlywheel, buildFrontFlange, buildFrontFlangeBolts, buildFrontSeal,
  buildG266, buildIdleGear, buildPickup, buildPumpBolts, buildPumpCover, buildPumpCoverBolts, buildPumpHousing, buildPumpSprocket, buildPumpSprocketBolt, buildRearFlange, buildRearFlangeBolts, buildSump, buildSumpBolts,
} from './lower'
import { buildMainCap, buildMainCapBolts, buildThrustWashers } from './mainCaps'
import { buildCirclips, buildPin, buildPiston, buildRings } from './piston'
import { buildMainShells, buildRod, buildRodBolts, buildRodCap, buildRodShells } from './rod'
import { buildFinger, buildLifter, buildRetainer, buildSpring, buildStemSeal, buildValve } from './valvegear'

/** Keeps the result of a builder that makes several shapes at once. */
function once<T>(make: () => T): () => T {
  let made: T | undefined
  return () => (made ??= make())
}
const rings = once(() => buildRings() as [BufferGeometry, BufferGeometry, BufferGeometry])
const block = once(buildBlock)
const head = once(buildHead)
const plug = once(buildSparkPlug)
const pipe = once(buildFrontPipe)
const tensioner = once(buildRibbedTensioner)

/** Every different shape in the engine. These run in the build step, not in the browser. */
export const builders = {
  block: () => block().shell,
  blockInside: () => block().inside,
  crankshaft: () => buildCrankshaft(),
  senderWheel: () => buildSenderWheel(),
  senderScrews: () => buildSenderScrews(),
  mainCap: () => buildMainCap(),
  mainCapBolts: () => buildMainCapBolts(),
  mainShells: () => buildMainShells(),
  thrustWashers: () => buildThrustWashers(),
  rod: () => buildRod(),
  rodCap: () => buildRodCap(),
  rodBolts: () => buildRodBolts(),
  rodShells: () => buildRodShells(),
  piston: () => buildPiston(),
  pin: () => buildPin(),
  clips: () => buildCirclips(),
  ringTop: () => rings()[0],
  ringSecond: () => rings()[1],
  ringOil: () => rings()[2],
  head: () => head().shell,
  headInside: () => head().inside,
  headCylinder: () => buildHeadCylinder(1),
  headCylinderMirrored: () => buildHeadCylinder(-1),
  headGasket: () => buildHeadGasket(),
  headBolts: () => buildHeadBolts(),
  camFrame: () => buildCamFrame(),
  camFrameNuts: () => buildFrameNuts(),
  camSeal: () => buildCamSeal(),
  cover: () => buildCover(),
  coverGasket: () => buildCoverGasket(),
  coverBolts: () => buildCoverBolts(),
  fillerCap: () => buildFillerCap(),
  camshaft: () => buildCamshaft(),
  intakeValve: () => buildValve(top.intake),
  exhaustValve: () => buildValve(top.exhaust),
  spring: () => buildSpring(top.intake),
  intakeRetainer: () => buildRetainer(top.intake),
  exhaustRetainer: () => buildRetainer(top.exhaust),
  intakeStemSeal: () => buildStemSeal(top.intake),
  exhaustStemSeal: () => buildStemSeal(top.exhaust),
  finger: () => buildFinger(top.intake),
  lifter: () => buildLifter(top.intake),
  beltTooth: () => buildBeltTooth(),
  camPulley: () => buildCamPulley(),
  camPulleyBolt: () => buildCamPulleyBolt(),
  crankToothed: () => buildCrankToothed(),
  crankBolt: () => buildCrankBolt(),
  crankPulley: () => buildCrankPulley(),
  crankPulleyBolts: () => buildCrankPulleyBolts(),
  pumpWheel: () => buildPumpWheel(),
  impeller: () => buildImpeller(),
  coolantPump: () => buildCoolantPump(),
  coolantPumpBolts: () => buildCoolantPumpBolts(),
  tensioner: () => buildTensioner(),
  tensionerRoller: () => buildTensionerRoller(),
  tensionerNut: () => buildTensionerNut(),
  guardUpper: () => buildGuardUpper(),
  guardMiddle: () => buildGuardMiddle(),
  guardLower: () => buildGuardLower(),
  guardRear: () => buildGuardRear(),
  guardBolts: () => buildGuardBolts(),
  guardRearBolts: () => buildGuardRearBolts(),
  engineBracket: () => buildEngineBracket(),
  engineBracketBolts: () => buildEngineBracketBolts(),
  flywheel: () => buildFlywheel(),
  flywheelBolts: () => buildFlywheelBolts(),
  rearFlange: () => buildRearFlange(),
  rearFlangeBolts: () => buildRearFlangeBolts(),
  frontFlange: () => buildFrontFlange(),
  frontSeal: () => buildFrontSeal(),
  frontFlangeBolts: () => buildFrontFlangeBolts(),
  sump: () => buildSump(),
  baffle: () => buildBaffle(),
  sumpBolts: () => buildSumpBolts(),
  drainPlug: () => buildDrainPlug(),
  g266: () => buildG266(),
  oilPumpHousing: () => buildPumpHousing(),
  oilPumpCover: () => buildPumpCover(),
  oilPumpBolts: () => buildPumpBolts(),
  oilPumpCoverBolts: () => buildPumpCoverBolts(),
  oilPumpPickup: () => buildPickup(),
  oilPumpDriveGear: () => buildDriveGear(),
  oilPumpIdleGear: () => buildIdleGear(),
  crankSprocket: () => buildCrankSprocket(),
  oilPumpSprocket: () => buildPumpSprocket(),
  oilPumpSprocketBolt: () => buildPumpSprocketBolt(),
  chainTensioner: () => buildChainTensioner(),
  chainTensionerBolt: () => buildChainTensionerBolt(),
  chainInnerLink: () => buildChainInnerLink(),
  chainOuterLink: () => buildChainOuterLink(),
  lowerManifold: () => buildLowerManifold(),
  manifoldBolts: () => buildManifoldBolts(),
  upperManifold: () => buildUpperManifold(),
  upperManifoldScrews: () => buildUpperScrews(),
  flaps: () => buildFlaps(),
  vacuumUnit: () => buildVacuumUnit(),
  n156: () => buildN156(),
  g71: () => buildG71(),
  throttleBody: () => buildThrottleBody(),
  throttlePlate: () => buildThrottlePlate(),
  throttleBolts: () => buildThrottleBolts(),
  intakeHose: () => buildIntakeHose(),
  breatherHose: () => buildBreatherHose(),
  fuelRail: () => buildRail(),
  fuelRailBolts: () => buildRailBolts(),
  fuelFeed: () => buildFuelFeed(),
  injector: () => buildInjector(),
  exhaustManifold: () => buildExhaustManifold(),
  manifoldNuts: () => buildManifoldNuts(),
  heatShield: () => buildHeatShield(),
  heatShieldBolts: () => buildHeatShieldBolts(),
  frontPipe: () => pipe().shell,
  catalystCore: () => pipe().core,
  frontPipeNuts: () => buildFrontPipeNuts(),
  g39: () => buildG39(),
  g130: () => buildG130(),
  airPump: () => buildAirPump(),
  airPumpBolts: () => buildAirPumpBolts(),
  airHose: () => buildAirHose(),
  combiValve: () => buildCombiValve(),
  combiValveBolts: () => buildCombiValveBolts(),
  thermostatValve: () => buildThermostatValve(),
  thermostatFrame: () => buildThermostatFrame(),
  thermostatSpring: () => buildThermostatSpring(),
  thermostatCover: () => buildThermostatCover(),
  thermostatBolts: () => buildThermostatBolts(),
  connection: () => buildConnection(),
  connectionBolts: () => buildConnectionBolts(),
  steelPipe: () => buildSteelPipe(),
  coolerHoses: () => buildCoolerHoses(),
  oilCooler: () => buildOilCooler(),
  filterBracket: () => buildFilterBracket(),
  filterBracketBolts: () => buildFilterBracketBolts(),
  oilFilter: () => buildOilFilter(),
  oilFilterPaper: () => buildFilterPaper(),
  alternator: () => buildAlternator(),
  alternatorRotor: () => buildAlternatorRotor(),
  alternatorBolts: () => buildAlternatorBolts(),
  compressor: () => buildCompressor(),
  compressorPulley: () => buildCompressorPulley(),
  compressorBolts: () => buildCompressorBolts(),
  ancillaryBracket: () => buildAncillaryBracket(),
  ancillaryBracketBolts: () => buildAncillaryBracketBolts(),
  ribbedBelt: () => buildRibbedBelt(),
  ribbedTensioner: () => tensioner().arm,
  ribbedTensionerRoller: () => tensioner().roller,
  ribbedTensionerBolt: () => tensioner().bolt,
  sparkPlug: () => plug().metal,
  sparkPlugCeramic: () => plug().ceramic,
  lead1: () => buildLead(1),
  lead2: () => buildLead(2),
  lead3: () => buildLead(3),
  lead4: () => buildLead(4),
  coil: () => buildCoil(),
  coilBolts: () => buildCoilBolts(),
  g28: () => buildG28(),
  g40: () => buildG40(),
  g61: () => buildG61(),
  g62: () => buildG62(),
  f1: () => buildF1(),
} satisfies Record<string, () => BufferGeometry>

export type ShapeName = keyof typeof builders
export type Shapes = Record<ShapeName, BufferGeometry>
