import { buildDipstick, buildDipstickTube, buildFrontWiring } from './dress'
import type { BufferGeometry } from 'three'
import { combine, set } from '../../../core/geometry/solid'
import { buildAlternator, buildAlternatorBolts, buildAlternatorBracket, buildAlternatorRotor, buildBelt, buildBeltTensioner } from './ancillaries'
import { buildBlock, coolerSeat, knockBoss } from './block'
import {
  buildCoolantPulley, buildCoolantPulleyBolts, buildCoolantPump, buildCoolantPumpBolts, buildCoolerPipes, buildDistribution, buildDistributionBolts, buildHoses,
  buildImpeller, buildOilCooler, buildPumpPipe, buildThermostat, buildThermostatCover,
} from './cooling'
import { buildCover as buildTimingCover, buildCoverBolts, buildCoverGasket, buildCrankBolt, buildCrankBush, buildCrankPulley, buildCrankSeal, buildFillerCap, buildFilterCap, buildOilFilter } from './cover'
import { buildCrankshaft } from './crankshaft'
import { buildCoil, buildG28, buildG40, buildG61, buildG62, buildSparkPlug } from './electrics'
import { buildCatalyst, buildCatalystBolts, buildEgrPipe, buildEgrPlunger, buildEgrValve, buildExhaustManifold, buildG212, buildG39, buildManifoldNuts } from './exhaust'
import {
  buildFuelLine, buildFuelPump, buildG247, buildG410, buildInjector, buildInletValve, buildN276, buildOutletValve, buildPlunger, buildPlungerSpring, buildPumpLid, buildPumpScrews,
  buildRail, buildRelief, buildTappet,
} from './fuel'
import {
  buildAirFilter, buildCover, buildCoverBase, buildCoverMounts, buildFlaps, buildG299, buildG336, buildG71, buildHotAirRegulator, buildLowerManifold, buildManifoldBolts, buildUpperManifoldScrews, buildN316, buildThrottleBody,
  buildThrottleBolts, buildThrottleLid, buildThrottlePlate, buildUpperManifold, buildVacuumUnit,
} from './intake'
import { buildCamshaft } from './camshafts'
import { buildCamCap, buildCamHousing, buildCamHousingBolts, buildN205 } from './camHousing'
import { buildCylinder, buildLastCylinder, buildHead, buildHeadBolts, buildHeadGasket } from './head'
import { top } from './layout'
import {
  buildControlRing, buildControlSpring, buildDrainPlug, buildFlywheel, buildFlywheelBolts, buildInnerRotor, buildOuterRotor, buildPickup, buildPumpCover, buildPumpCoverBolts, buildPumpHousing,
  buildPumpInnerLink, buildPumpLegBolts, buildPumpOuterLink, buildPumpSprocket, buildPumpSprocketBolt, buildPumpTensioner, buildPumpTensionerSpring, buildSealFlange, buildSump, buildSumpBolts,
} from './lower'
import { buildMainCap, buildMainCapBolts } from './mainCaps'
import { buildCirclips, buildPin, buildPiston, buildRings } from './piston'
import { buildMainShells, buildRod, buildRodBolts, buildRodCap, buildRodShells } from './rod'
import {
  buildAdjusterBolt, buildAdjusterCover, buildAdjusterHousing, buildAdjusterRotor, buildCrankSprocket, buildExhaustSprocket, buildExhaustSprocketBolt,
  buildGuideRail, buildInnerLink, buildOuterLink, buildRailPins, buildTensioner, buildTensionRail,
} from './timing'
import { buildFinger, buildLifter, buildRetainer, buildSpring, buildValve } from './valvegear'

/** Keeps the result of a builder that makes several shapes at once. */
function once<T>(make: () => T): () => T {
  let made: T | undefined
  return () => (made ??= make())
}
const rings = once(() => buildRings() as [BufferGeometry, BufferGeometry, BufferGeometry])
const block = once(buildBlock)
const head = once(buildHead)
const n205 = once(buildN205)
const tensioner = once(buildTensioner)
const beltTensioner = once(buildBeltTensioner)
const catalyst = once(buildCatalyst)
const plug = once(buildSparkPlug)
const one = once(() => buildThermostat('one'))
const two = once(() => buildThermostat('two'))

/** Every different shape in the engine. These run in the build step, not in the browser. */
export const builders = {
  block: () => block().shell,
  blockInside: () => block().inside,
  crankshaft: () => buildCrankshaft(),
  mainCap: () => buildMainCap(),
  mainCapBolts: () => buildMainCapBolts(),
  mainShells: () => buildMainShells(),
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
  headCylinder: () => buildCylinder(),
  headLastCylinder: () => buildLastCylinder(),
  headGasket: () => buildHeadGasket(),
  headBolts: () => buildHeadBolts(),
  camHousing: () => buildCamHousing(),
  camHousingBolts: () => buildCamHousingBolts(),
  camCap: () => buildCamCap(),
  n205Valve: () => n205().valve,
  n205Coil: () => n205().coil,
  intakeValve: () => buildValve(top.intake),
  exhaustValve: () => buildValve(top.exhaust),
  intakeSpring: () => buildSpring(top.intake),
  exhaustSpring: () => buildSpring(top.exhaust),
  intakeRetainer: () => buildRetainer(top.intake),
  exhaustRetainer: () => buildRetainer(top.exhaust),
  intakeFinger: () => buildFinger(top.intake),
  exhaustFinger: () => buildFinger(top.exhaust),
  intakeLifter: () => buildLifter(top.intake),
  exhaustLifter: () => buildLifter(top.exhaust),
  intakeCamshaft: () => buildCamshaft(top.intake),
  exhaustCamshaft: () => buildCamshaft(top.exhaust),
  innerLink: () => buildInnerLink(),
  outerLink: () => buildOuterLink(),
  crankSprocket: () => buildCrankSprocket(),
  exhaustSprocket: () => buildExhaustSprocket(),
  exhaustSprocketBolt: () => buildExhaustSprocketBolt(),
  adjusterHousing: () => buildAdjusterHousing(),
  adjusterCover: () => buildAdjusterCover(),
  adjusterRotor: () => buildAdjusterRotor(),
  adjusterBolt: () => buildAdjusterBolt(),
  tensionRail: () => buildTensionRail(),
  guideRail: () => buildGuideRail(),
  railPins: () => buildRailPins(),
  tensionerBody: () => tensioner().body,
  tensionerPiston: () => tensioner().piston,
  tensionerBolts: () => tensioner().bolts,
  flywheel: () => buildFlywheel(),
  flywheelBolts: () => buildFlywheelBolts(),
  sealFlange: () => buildSealFlange(),
  sump: () => buildSump(),
  drainPlug: () => buildDrainPlug(),
  sumpBolts: () => buildSumpBolts(),
  oilPumpHousing: () => buildPumpHousing(),
  oilPumpCover: () => buildPumpCover(),
  oilPumpBolts: () => combine([buildPumpLegBolts(), buildPumpCoverBolts()]),
  oilPumpPickup: () => buildPickup(),
  oilPumpOuterRotor: () => buildOuterRotor(),
  oilPumpInnerRotor: () => buildInnerRotor(),
  oilPumpRing: () => buildControlRing(),
  oilPumpSpring: () => buildControlSpring(),
  oilPumpSprocket: () => buildPumpSprocket(),
  oilPumpSprocketBolt: () => buildPumpSprocketBolt(),
  oilPumpInnerLink: () => buildPumpInnerLink(),
  oilPumpOuterLink: () => buildPumpOuterLink(),
  oilPumpTensioner: () => buildPumpTensioner(),
  oilPumpTensionerSpring: () => buildPumpTensionerSpring(),
  timingCover: () => buildTimingCover(),
  timingCoverGasket: () => buildCoverGasket(),
  timingCoverBolts: () => buildCoverBolts(),
  fillerCap: () => buildFillerCap(),
  oilFilter: () => buildOilFilter(),
  oilFilterCap: () => buildFilterCap(),
  crankBush: () => buildCrankBush(),
  crankSeal: () => buildCrankSeal(),
  crankPulley: () => buildCrankPulley(),
  crankBolt: () => buildCrankBolt(),
  coolantPump: () => buildCoolantPump(),
  coolantPumpBolts: () => buildCoolantPumpBolts(),
  impeller: () => buildImpeller(),
  coolantPulley: () => buildCoolantPulley(),
  coolantPulleyBolts: () => buildCoolantPulleyBolts(),
  distribution: () => buildDistribution(),
  distributionBolts: () => buildDistributionBolts(),
  thermostatCovers: () => set([buildThermostatCover('one'), buildThermostatCover('two')]),
  thermostatOne: () => one().valve,
  thermostatOneSpring: () => one().spring,
  thermostatTwo: () => two().valve,
  thermostatTwoSpring: () => two().spring,
  pumpPipe: () => buildPumpPipe(),
  oilCooler: () => buildOilCooler(coolerSeat()),
  oilCoolerPipes: () => buildCoolerPipes(),
  hoses: () => buildHoses(),
  alternator: () => buildAlternator(),
  alternatorRotor: () => buildAlternatorRotor(),
  alternatorBracket: () => buildAlternatorBracket(),
  alternatorBolts: () => buildAlternatorBolts(),
  belt: () => buildBelt(),
  beltTensionerArm: () => beltTensioner().arm,
  beltTensionerRoller: () => beltTensioner().roller,
  beltTensionerBolt: () => beltTensioner().bolt,
  lowerManifold: () => buildLowerManifold(),
  flaps: () => buildFlaps(),
  vacuumUnit: () => buildVacuumUnit(),
  g336: () => buildG336(),
  upperManifold: () => buildUpperManifold(),
  g71: () => buildG71(),
  n316: () => buildN316(),
  manifoldBolts: () => buildManifoldBolts(),
  upperManifoldScrews: () => buildUpperManifoldScrews(),
  throttleBody: () => combine([buildThrottleBody(), buildThrottleLid()]),
  throttlePlate: () => buildThrottlePlate(),
  throttleBolts: () => buildThrottleBolts(),
  engineCover: () => buildCover(), wiringFront: () => buildFrontWiring(), dipstickTube: () => buildDipstickTube(), dipstick: () => buildDipstick(),
  engineCoverBase: () => buildCoverBase(),
  coverMounts: () => buildCoverMounts(),
  airFilter: () => buildAirFilter(),
  hotAirRegulator: () => buildHotAirRegulator(),
  g299: () => buildG299(),
  fuelPump: () => combine([buildFuelPump(), buildPumpLid()]),
  fuelPumpScrews: () => buildPumpScrews(),
  tappet: () => buildTappet(),
  plunger: () => buildPlunger(),
  plungerSpring: () => buildPlungerSpring(),
  fuelInletValve: () => buildInletValve(),
  fuelOutletValve: () => buildOutletValve(),
  n276: () => buildN276(),
  g410: () => buildG410(),
  fuelRail: () => buildRail(),
  reliefValve: () => buildRelief(),
  fuelLine: () => buildFuelLine(),
  injector: () => buildInjector(),
  g247: () => buildG247(),
  exhaustManifold: () => buildExhaustManifold(),
  manifoldNuts: () => buildManifoldNuts(),
  catalyst: () => catalyst().shell,
  catalystCore: () => catalyst().core,
  catalystBolts: () => buildCatalystBolts(),
  g39: () => buildG39(),
  egrValve: () => buildEgrValve(),
  egrPlunger: () => buildEgrPlunger(),
  g212: () => buildG212(),
  egrPipe: () => buildEgrPipe(),
  sparkPlug: () => plug().metal,
  sparkPlugCeramic: () => plug().ceramic,
  ignitionCoil: () => buildCoil(),
  g28: () => buildG28(),
  g40: () => buildG40(),
  g61: () => buildG61(knockBoss.tip() - 0.05, knockBoss.x, knockBoss.y),
  g62: () => buildG62(),
} satisfies Record<string, () => BufferGeometry>

export type ShapeName = keyof typeof builders
export type Shapes = Record<ShapeName, BufferGeometry>
