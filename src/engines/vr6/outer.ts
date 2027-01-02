import { Vector3, type BufferGeometry, type Group } from 'three'
import type { Assembly } from '../../core/assembly'
import type { SurfaceName } from '../../core/materials'
import { phase } from '../fours/phase'
import type { vrAir } from './air'
import type { vrChainEnd } from './chainEnd'
import type { vrCooling } from './cooling'
import { cooler, type vrDress } from './dress'
import { ribbed, type filterModule, type vrFront } from './front'
import type { Vr } from './layout'
import { X, type VrChains } from './places'
import type { vrTop } from './top'
import type { vrUnder } from './under'
import type { Point } from '../../core/geometry/outline'

interface Shared {
  E: ReturnType<typeof vrChainEnd>
  F: ReturnType<typeof vrFront>
  U: ReturnType<typeof vrUnder>
  A: ReturnType<typeof vrAir>
  T: ReturnType<typeof vrTop>
  W: ReturnType<typeof vrCooling>
  M: ReturnType<typeof filterModule>
  D: ReturnType<typeof vrDress>
  valves: readonly [Point, Point]
  knock: { x: number; y: number; face: number }
  baffleHoles: readonly Point[][]
}
/** Builders for the outside of both VR6 engines */
export const vrOuterBuilders = ({ E, F, U, A, T, W, M, D, valves, knock, baffleHoles }: Shared) => ({
  linkInner: E.linkInner, linkOuter: E.linkOuter, shaftWheels: E.shaftWheels, shaftBolt: E.shaftBolt, adjusterHousing: E.adjusterHousing, adjusterCover: E.adjusterCover, adjusterRotor: E.adjusterRotor, adjusterBolt: E.adjusterBolt,
  camTensionRail: E.camTensionRail, primaryTensionRail: E.primaryTensionRail, camGuideRail: E.camGuideRail, lowGuideRail: E.lowGuideRail, topRail: E.topRail, camRailPin: E.camRailPin, primaryRailPin: E.primaryRailPin, camGuideScrews: E.camGuideScrews,
  lowGuideScrews: E.lowGuideScrews, camTensioner: E.camTensioner, camTensionerPiston: E.camTensionerPiston, camTensionerSpring: E.camTensionerSpring, lowTensioner: E.lowTensioner, lowTensionerPiston: E.lowTensionerPiston, lowTensionerSpring: E.lowTensionerSpring,
  lowTensionerScrews: E.lowTensionerScrews, controlHousing: () => E.controlHousing(valves), controlBolts: E.controlBolts, topRailScrews: E.topRailScrews, inletControl: () => E.controlValve(valves[0]), exhaustControl: () => E.controlValve(valves[1]),
  lowCover: E.lowCover, topCover: () => E.topCover(valves), lowCoverBolts: E.lowCoverBolts, topCoverBolts: E.topCoverBolts, rearSeal: E.rearSeal,
  sealFlange: F.sealFlange, sealScrews: F.sealScrews, frontSeal: F.seal, crankPulley: F.pulley, crankBolt: F.pulleyBolt, ribBelt: F.belt, alternator: F.alternatorHousing, alternatorRotor: F.alternatorRotor, bracket: F.bracket, bracketBolts: F.bracketBolts,
  alternatorBolts: F.alternatorBolts, idler: F.idler, idlerBolt: F.idlerBolt, beltTensioner: F.tensioner, tensionerRoller: F.tensionerRoller, tensionerBolt: F.tensionerBolt, coolantPump: F.pump, coolantPumpBolts: F.pumpBolts, pumpWheel: F.pumpWheel, pumpPulley: F.pumpPulley, pumpPulleyBolts: F.pumpPulleyBolts,
  oilPan: U.pan, oilPanBolts: U.panBolts, drainScrew: U.drainScrew, levelSender: U.sender, baffle: () => U.baffle(baffleHoles), flywheel: U.flywheel, flywheelSecond: U.second, flywheelSprings: U.springs, flywheelBolts: U.bolts, senderRing: U.senderRing,
  intakeManifold: A.manifold, intakeGasket: A.gasket, intakeScrews: A.manifoldScrews, barrel: A.barrel, barrelMotor: A.motor, airSender: A.airSender, throttleBody: A.throttleBody, throttleLid: A.throttleLid, throttlePlate: A.throttlePlate, throttleScrews: A.throttleScrews, airPipe: A.airPipe,
  exhaustOne: () => A.exhaustManifold(1), exhaustTwo: () => A.exhaustManifold(2), exhaustGasket: A.exhaustGasket, exhaustNutsOne: () => A.exhaustNuts(1), exhaustNutsTwo: () => A.exhaustNuts(2), catalystOne: () => A.catalyst(1), catalystTwo: () => A.catalyst(2), coreOne: () => A.core(1), coreTwo: () => A.core(2),
  catNutsOne: () => A.catNuts(1), catNutsTwo: () => A.catNuts(2), probeOne: () => A.probe(0), probeTwo: () => A.probe(1), probeThree: () => A.probe(2), probeFour: () => A.probe(3),
  plugNear: () => T.plugs(1).metal, plugFar: () => T.plugs(-1).metal, ceramicNear: () => T.plugs(1).ceramic, ceramicFar: () => T.plugs(-1).ceramic, coilNear: () => T.coil(1), coilFar: () => T.coil(-1), headCover: T.cover, headCoverScrews: T.coverScrews, fillerCap: T.fillerCap,
  hallInlet: () => T.hall(1, E.coverOut + 0.05), hallExhaust: () => T.hall(-1, E.coverOut + 0.05), g28: () => T.g28(208.7), knockFront: () => T.knock(knock.x, knock.y, knock.face, 1), knockBack: () => T.knock(knock.x, knock.y, knock.face, -1),
  coolantHousing: W.housing, coolantHousingScrews: W.housingScrews, coolantPipe: W.downPipe, coolantHoses: W.hoses, thermostatElement: W.element, thermostatSpring: W.elementSpring, g62: W.sender,
  filterHolder: M.holder, filterBolts: M.bolts, filterInsert: M.insert, filterCap: M.cap, oilCooler: M.plates, oilSwitch: M.pressureSwitch, ...D,
}) satisfies Record<string, () => BufferGeometry>
export type VrOuter = Record<keyof ReturnType<typeof vrOuterBuilders>, BufferGeometry>

/** Puts the outside together. `turn` gives the turning groups, and the returned function moves them. */
export function addVrOuter(A: Assembly, L: Vr, C: VrChains, s: VrOuter, turn: { crank: Group; cams: { intake: Group; exhaust: Group } }, places: { throttle: { x: number; y: number; z: number }; power: { y: number; z: number }; flaps?: boolean; thermostat: { x: number; y: number; z: number }; way: readonly (readonly [number, number, number])[] }) {
  const { add } = A
  const hidden = (id: string, shape: BufferGeometry, surface: SurfaceName, group: string) => add(id, shape, surface, group, A.root, false)
  const spin = (x: number, [z, y]: readonly [number, number]) => A.group(x, y, z)
  const { crank, cams } = turn
  // ---------------------------------------------------------- chains
  const shaft = spin(0, C.shaft)
  add('intermediate-sprockets', s.shaftWheels, 'chainSteel', 'sprockets', shaft, false)
  add('intermediate-shaft-bolt', s.shaftBolt, 'boltSteel', 'bolts', shaft, false)
  const links = [s.linkInner, s.linkOuter]
  const movePrimary = A.run('primary-chain', links, 'chainSteel', { x: X.primary, pitch: C.pitch, count: C.primary.count, track: C.primary.path })
  const moveCams = A.run('cam-chain', links, 'chainSteel', { x: X.cams, pitch: C.pitch, count: C.cams.count, track: C.cams.path })
  const rings: Group[] = []
  for (const side of ['inlet', 'exhaust'] as const) {
    const sign = side === 'inlet' ? 1 : -1
    const own = side === 'inlet' ? cams.intake : cams.exhaust
    const ring = A.group(0, L.camY, sign * L.camZ)
    const at = phase(C.cams.path, C.cams.count, C.pitch, [sign * L.camZ, L.camY], C.radius.cam, C.teeth.cam)
    add(`${side}-adjuster-housing`, s.adjusterHousing, 'forgedSteel', 'adjuster-housing', ring).rotation.x = at
    add(`${side}-adjuster-cover`, s.adjusterCover, 'polishedSteel', 'adjuster-cover', ring).rotation.x = at
    add(`${side}-adjuster-rotor`, s.adjusterRotor, 'rodSteel', 'adjuster-rotor', own).rotation.x = at
    add(`${side}-adjuster-bolt`, s.adjusterBolt, 'boltSteel', 'bolts', own)
    rings.push(ring)
  }
  const rails: [string, BufferGeometry, SurfaceName, string][] = [
    ['cam-chain-rail', s.camTensionRail, 'railPlastic', 'rails'], ['cam-chain-rail-pin', s.camRailPin, 'boltSteel', 'bolts'], ['cam-chain-guide-rail', s.camGuideRail, 'railPlastic', 'rails'], ['cam-chain-guide-rail-screws', s.camGuideScrews, 'boltSteel', 'bolts'],
    ['cam-chain-top-rail', s.topRail, 'railPlastic', 'rails'], ['cam-chain-top-rail-screws', s.topRailScrews, 'boltSteel', 'bolts'], ['cam-chain-tensioner-piston', s.camTensionerPiston, 'polishedSteel', 'pins'], ['cam-chain-tensioner-spring', s.camTensionerSpring, 'springSteel', 'springs'],
    ['primary-chain-rail', s.primaryTensionRail, 'railPlastic', 'rails'], ['primary-chain-rail-pin', s.primaryRailPin, 'boltSteel', 'bolts'], ['primary-chain-guide-rail', s.lowGuideRail, 'railPlastic', 'rails'], ['primary-chain-guide-rail-screws', s.lowGuideScrews, 'boltSteel', 'bolts'],
    ['primary-chain-tensioner', s.lowTensioner, 'castAluminium', 'tensioner'], ['primary-chain-tensioner-piston', s.lowTensionerPiston, 'polishedSteel', 'pins'], ['primary-chain-tensioner-spring', s.lowTensionerSpring, 'springSteel', 'springs'], ['primary-chain-tensioner-screws', s.lowTensionerScrews, 'boltSteel', 'bolts'],
    ['control-housing', s.controlHousing, 'castAluminium', 'covers'], ['control-housing-screws', s.controlBolts, 'boltSteel', 'bolts'], ['crank-seal-rear', s.rearSeal, 'rubber', 'rubber'], ['chain-cover-top-screws', s.topCoverBolts, 'boltSteel', 'bolts'], ['chain-cover-bottom-screws', s.lowCoverBolts, 'boltSteel', 'bolts'],
  ]
  for (const r of rails) hidden(...r)
  add('cam-chain-tensioner', s.camTensioner, 'polishedSteel', 'small-parts')
  add('inlet-control-valve', s.inletControl, 'blackPlastic', 'plastic')
  add('exhaust-control-valve', s.exhaustControl, 'blackPlastic', 'plastic')
  add('chain-cover-top', s.topCover, 'castAluminium', 'covers')
  add('chain-cover-bottom', s.lowCover, 'castAluminium', 'covers')
  // ---------------------------------------------------------- pulley end
  add('front-flange', s.sealFlange, 'castAluminium', 'covers')
  hidden('front-flange-screws', s.sealScrews, 'boltSteel', 'bolts')
  hidden('crank-seal-front', s.frontSeal, 'rubber', 'rubber')
  add('crank-pulley', s.crankPulley, 'rodSteel', 'pulleys', crank)
  add('crank-bolt', s.crankBolt, 'boltSteel', 'bolts', crank)
  add('ribbed-belt', s.ribBelt, 'rubber', 'rubber')
  const alternator = spin(0, ribbed.alternator)
  add('alternator', s.alternator, 'castAluminium', 'alternator', alternator)
  const rotor = A.group(0, 0, 0, alternator)
  add('alternator-rotor', s.alternatorRotor, 'polishedSteel', 'pulleys', rotor)
  add('alternator-bracket', s.bracket, 'castAluminium', 'covers')
  hidden('alternator-bolts', s.alternatorBolts, 'boltSteel', 'bolts')
  hidden('alternator-bracket-bolts', s.bracketBolts, 'boltSteel', 'bolts')
  const idler = spin(0, ribbed.idler)
  add('ribbed-belt-idler', s.idler, 'blackPlastic', 'plastic', idler)
  hidden('ribbed-belt-idler-bolt', s.idlerBolt, 'boltSteel', 'bolts')
  add('ribbed-belt-tensioner', s.beltTensioner, 'castAluminium', 'covers')
  const roller = spin(0, ribbed.tensioner)
  add('ribbed-belt-roller', s.tensionerRoller, 'blackPlastic', 'plastic', roller)
  hidden('ribbed-belt-tensioner-bolt', s.tensionerBolt, 'boltSteel', 'bolts')
  add('coolant-pump', s.coolantPump, 'castAluminium', 'coolant-pump')
  hidden('coolant-pump-bolts', s.coolantPumpBolts, 'boltSteel', 'bolts')
  const pump = spin(0, ribbed.pump)
  add('coolant-pump-impeller', s.pumpWheel, 'polishedSteel', 'pulleys', pump, false)
  add('coolant-pump-pulley', s.pumpPulley, 'rodSteel', 'pulleys', pump)
  add('coolant-pump-pulley-bolts', s.pumpPulleyBolts, 'boltSteel', 'bolts', pump, false)
  const clutch = spin(0, cooler.at)
  add('ac-compressor', s.compressorBody, 'castAluminium', 'alternator', clutch)
  const clutchPlate = A.group(0, 0, 0, clutch)
  add('ac-compressor-clutch', s.compressorClutch, 'rodSteel', 'pulleys', clutchPlate)
  add('ac-compressor-bolts', s.compressorBolts, 'boltSteel', 'bolts')
  add('dipstick-tube', s.dipstickTube, 'boltSteel', 'small-parts')
  add('dipstick', s.dipstick, 'orangePlastic', 'plastic')
  add('wiring-rear', s.rearLoom, 'rubber', 'rubber')
  add('wiring-front', s.frontLoom, 'rubber', 'rubber')
  // ---------------------------------------------------------- below
  add('sump', s.oilPan, 'castAluminium', 'sump')
  hidden('sump-bolts', s.oilPanBolts, 'boltSteel', 'bolts')
  add('drain-plug', s.drainScrew, 'boltSteel', 'bolts')
  add('sensor-g266', s.levelSender, 'blackPlastic', 'plastic')
  hidden('sump-baffle', s.baffle, 'gasketSteel', 'covers')
  add('flywheel', s.flywheel, 'forgedSteel', 'flywheel', crank)
  add('flywheel-springs', s.flywheelSprings, 'springSteel', 'springs', crank, false)
  add('flywheel-second-mass', s.flywheelSecond, 'castIron', 'flywheel', crank)
  add('flywheel-bolts', s.flywheelBolts, 'boltSteel', 'bolts', crank, false)
  add('speed-sender-ring', s.senderRing, 'rodSteel', 'sprockets', crank, false)
  add('oil-filter-holder', s.filterHolder, 'castAluminium', 'oil-filter')
  hidden('oil-filter-holder-bolts', s.filterBolts, 'boltSteel', 'bolts')
  hidden('oil-filter', s.filterInsert, 'filterPaper', 'paper')
  add('oil-filter-cap', s.filterCap, 'blackPlastic', 'plastic')
  add('oil-cooler', s.oilCooler, 'polishedSteel', 'oil-cooler')
  add('oil-pressure-switch', s.oilSwitch, 'blackPlastic', 'plastic')
  // ---------------------------------------------------------- air and exhaust
  add('intake-manifold', s.intakeManifold, 'paintedPlastic', 'intake')
  hidden('intake-manifold-gasket', s.intakeGasket, 'rubber', 'gaskets')
  hidden('intake-manifold-screws', s.intakeScrews, 'boltSteel', 'bolts')
  const barrel = A.group(0, places.power.y, places.power.z)
  add(places.flaps ? 'intake-flaps' : 'intake-barrel', s.barrel, 'castAluminium', 'flaps', barrel, false)
  add(places.flaps ? 'intake-flap-motor' : 'intake-barrel-motor', s.barrelMotor, 'blackPlastic', 'plastic')
  add('sensor-g42', s.airSender, 'blackPlastic', 'plastic')
  add('throttle-body', s.throttleBody, 'castAluminium', 'throttle')
  add('throttle-body-lid', s.throttleLid, 'blackPlastic', 'plastic')
  const plate = A.group(places.throttle.x, places.throttle.y, places.throttle.z)
  add('throttle-plate', s.throttlePlate, 'brass', 'brass', plate, false)
  hidden('throttle-screws', s.throttleScrews, 'boltSteel', 'bolts')
  add('intake-pipe', s.airPipe, 'rubber', 'rubber')
  add('exhaust-manifold-1', s.exhaustOne, 'hotIron', 'exhaust')
  add('exhaust-manifold-2', s.exhaustTwo, 'hotIron', 'exhaust')
  hidden('exhaust-manifold-gasket', s.exhaustGasket, 'gasketSteel', 'gaskets')
  hidden('exhaust-manifold-nuts-1', s.exhaustNutsOne, 'boltSteel', 'bolts')
  hidden('exhaust-manifold-nuts-2', s.exhaustNutsTwo, 'boltSteel', 'bolts')
  add('catalyst-1', s.catalystOne, 'exhaustSteel', 'catalyst')
  add('catalyst-2', s.catalystTwo, 'exhaustSteel', 'catalyst')
  hidden('catalyst-core-1', s.coreOne, 'ceramic', 'catalyst-core')
  hidden('catalyst-core-2', s.coreTwo, 'ceramic', 'catalyst-core')
  hidden('catalyst-bolts-1', s.catNutsOne, 'boltSteel', 'bolts')
  hidden('catalyst-bolts-2', s.catNutsTwo, 'boltSteel', 'bolts')
  for (const [i, g] of [s.probeOne, s.probeTwo, s.probeThree, s.probeFour].entries()) add(`lambda-probe-${i + 1}`, g, 'polishedSteel', 'small-parts')
  // ---------------------------------------------------------- top
  add('cylinder-head-cover', s.headCover, 'castAluminium', 'cam-cover')
  hidden('cylinder-head-cover-screws', s.headCoverScrews, 'boltSteel', 'bolts')
  add('oil-filler-cap', s.fillerCap, 'blackPlastic', 'plastic')
  for (const c of L.cylinders) {
    const near = L.rowOf(c) > 0
    const x = L.cylinderX(c)
    hidden(`spark-plug-${c}`, near ? s.plugNear : s.plugFar, 'polishedSteel', 'plugs').position.x = x
    hidden(`spark-plug-insulator-${c}`, near ? s.ceramicNear : s.ceramicFar, 'ceramic', 'ceramic').position.x = x
    add(`ignition-coil-${c}`, near ? s.coilNear : s.coilFar, 'blackPlastic', 'plastic').position.x = x
  }
  add('sensor-g40', s.hallInlet, 'blackPlastic', 'plastic')
  add('sensor-g163', s.hallExhaust, 'blackPlastic', 'plastic')
  add('sensor-g28', s.g28, 'blackPlastic', 'plastic')
  add('sensor-g61', s.knockFront, 'blackPlastic', 'plastic')
  add('sensor-g66', s.knockBack, 'blackPlastic', 'plastic')
  // ---------------------------------------------------------- coolant
  add('thermostat-housing', s.coolantHousing, 'blackPlastic', 'distribution')
  hidden('thermostat-housing-screws', s.coolantHousingScrews, 'boltSteel', 'bolts')
  add('coolant-pipe', s.coolantPipe, 'gasketSteel', 'small-parts')
  add('coolant-hoses', s.coolantHoses, 'rubber', 'rubber')
  add('sensor-g62', s.g62, 'blackPlastic', 'plastic')
  const thermostat = A.group(places.thermostat.x, places.thermostat.y, places.thermostat.z)
  const [a, b] = places.way
  thermostat.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), new Vector3(a![0] - b![0], a![1] - b![1], a![2] - b![2]).normalize())
  const valve = A.group(0, 0, 0, thermostat)
  add('thermostat', s.thermostatElement, 'brass', 'brass', valve, false)
  const valveSpring = A.group(0, 0, 0, thermostat)
  add('thermostat-spring', s.thermostatSpring, 'springSteel', 'springs', valveSpring, false)

  const RAD = Math.PI / 180
  const move = (degrees: number, whole: number, state: { thermostats: readonly [number, number]; throttle: number; flaps: number }) => {
    for (const ring of rings) ring.rotation.x = (degrees / 2) * RAD
    shaft.rotation.x = degrees * RAD * C.ratio
    movePrimary((degrees / 360) * C.teeth.crank * C.pitch)
    moveCams((degrees / 720) * C.teeth.cam * C.pitch)
    const belt = whole * RAD * 76
    rotor.rotation.x = belt / 28
    clutchPlate.rotation.x = belt / cooler.radius
    pump.rotation.x = belt / 46
    roller.rotation.x = belt / 29
    idler.rotation.x = -belt / 27.5
    barrel.rotation.x = (state.flaps - 1) * (Math.PI / 2)
    plate.rotation.z = -0.08 - state.throttle * 1.42
    valve.position.y = -state.thermostats[0] * 5
    valveSpring.scale.y = (12 - state.thermostats[0] * 5) / 12
    valveSpring.position.y = -state.thermostats[0] * 5
  }
  return { shaft, move }
}
