import { Vector3, type BufferGeometry } from 'three'
import { Assembly } from '../../../core/assembly'
import type { SurfaceName } from '../../../core/materials'
import type { EngineModel } from '../../../core/model'
import { addCore } from '../../fours/assemble'
import { tappetHeight } from '../../fours/valvetrain'
import { dim } from '../facts'
import { balance as B, cams as C, coolantBelt as K, phase, pumpAt, pumpChain as P, pumpGears as G, shafts as S } from './drives'
import { layout as L, ports } from './layout'
import { module, pumpCam, ribbed, X } from './places'
import { flapAt, fuelPumpAt, n249At, throttle, turbo } from './routes'
import type { Shapes } from './shapes'

const RAD = Math.PI / 180
/** Room for the spring of the fuel pump, for a camshaft angle */
const springRoomOf = (cam: number) => fuelPumpAt.base - 7 - (L.camY + tappetHeight(pumpCam, cam) + 6.4)

/** Puts finished shapes together and moves them. */
export function assemble(shapes: Shapes): EngineModel {
  const A = new Assembly()
  const { add } = A
  const { crank, cams, move } = addCore(A, L, shapes)
  const spin = (x: number, [z, y]: readonly [number, number]) => A.group(x, y, z)

  // ---------------------------------------------------------- chains at the pulley end
  const turnAt = (run: Pick<typeof C, 'path' | 'count' | 'pitch'>, centre: readonly [number, number], radius: number, teeth: number) => phase(run.path, run.count, run.pitch, [...centre], radius, teeth)
  add('crank-chain-sprocket', shapes.crankSprocket, 'chainSteel', 'sprockets', crank)
  const links = [shapes.linkInner, shapes.linkOuter]
  const moveCamChain = A.run('cam-chain', links, 'chainSteel', { x: X.cams, pitch: C.pitch, count: C.count, track: C.path })
  const moveBalanceChain = A.run('balance-chain', links, 'chainSteel', { x: X.balance, pitch: B.pitch, count: B.count, track: B.path })
  const movePumpChain = A.run('oil-pump-chain', links, 'chainSteel', { x: X.pump, pitch: P.pitch, count: P.count, track: P.path })
  const hidden = (id: string, shape: BufferGeometry, surface: SurfaceName, group: string) => add(id, shape, surface, group, A.root, false)
  hidden('cam-chain-rail', shapes.camTensionRail, 'railPlastic', 'rails')
  hidden('cam-chain-rail-pin', shapes.camPivotPin, 'boltSteel', 'bolts')
  hidden('cam-chain-guide-rail', shapes.camGuideRail, 'railPlastic', 'rails')
  hidden('cam-chain-guide-rail-screws', shapes.camGuideScrews, 'boltSteel', 'bolts')
  hidden('cam-chain-slide-rail', shapes.topSlideRail, 'railPlastic', 'rails')
  hidden('cam-chain-slide-rail-screws', shapes.topRailScrews, 'boltSteel', 'bolts')
  hidden('cam-chain-tensioner', shapes.camTensioner, 'castAluminium', 'tensioner')
  hidden('cam-chain-tensioner-screws', shapes.camTensionerScrews, 'boltSteel', 'bolts')
  hidden('cam-chain-tensioner-piston', shapes.camTensionerPiston, 'polishedSteel', 'pins')
  hidden('cam-chain-tensioner-spring', shapes.camTensionerSpring, 'springSteel', 'springs')
  hidden('balance-chain-rail', shapes.balanceTensionRail, 'railPlastic', 'rails')
  hidden('balance-chain-rail-pin', shapes.balancePivotPin, 'boltSteel', 'bolts')
  hidden('balance-chain-guide-rail', shapes.balanceGuideRail, 'railPlastic', 'rails')
  hidden('balance-chain-guide-rail-screws', shapes.balanceGuideScrews, 'boltSteel', 'bolts')
  hidden('balance-chain-slide-rail', shapes.balanceSlideRail, 'railPlastic', 'rails')
  hidden('balance-chain-slide-rail-screws', shapes.slideScrews, 'boltSteel', 'bolts')
  add('balance-chain-tensioner', shapes.balanceTensionerBody, 'polishedSteel', 'small-parts')
  hidden('balance-chain-tensioner-piston', shapes.balanceTensionerPiston, 'polishedSteel', 'pins')
  hidden('balance-chain-tensioner-spring', shapes.balanceTensionerSpring, 'springSteel', 'springs')
  hidden('oil-pump-chain-rail', shapes.pumpTensionRail, 'railPlastic', 'rails')
  hidden('oil-pump-chain-rail-pin', shapes.pumpPivotPin, 'boltSteel', 'bolts')
  hidden('oil-pump-chain-rail-spring', shapes.pumpRailSpring, 'springSteel', 'springs')
  add('cam-sprocket', shapes.camExhaustSprocket, 'chainSteel', 'sprockets', cams.exhaust).rotation.x = turnAt(C, [-L.camZ, L.camY], C.radius.cam, C.teeth.cam)
  const inletPhase = turnAt(C, [L.camZ, L.camY], C.radius.cam, C.teeth.cam)
  const adjuster = A.group(0, L.camY, L.camZ)
  add('cam-adjuster-housing', shapes.adjusterHousing, 'forgedSteel', 'adjuster-housing', adjuster).rotation.x = inletPhase
  add('cam-adjuster-cover', shapes.adjusterCover, 'polishedSteel', 'adjuster-cover', adjuster).rotation.x = inletPhase
  add('cam-adjuster-rotor', shapes.adjusterRotor, 'rodSteel', 'adjuster-rotor', cams.intake).rotation.x = inletPhase
  add('cam-adjuster-bolt', shapes.centralValve, 'boltSteel', 'bolts', cams.intake)
  hidden('bearing-bridge', shapes.bearingBridge, 'castAluminium', 'covers')
  hidden('bearing-bridge-screws', shapes.bridgeBolts, 'boltSteel', 'bolts')
  add('chain-cover-top', shapes.topCover, 'blackPlastic', 'plastic')
  hidden('chain-cover-top-screws', shapes.topCoverBolts, 'boltSteel', 'bolts')
  add('chain-cover-bottom', shapes.lowCover, 'gasketSteel', 'covers')
  hidden('chain-cover-bottom-screws', shapes.lowCoverBolts, 'boltSteel', 'bolts')
  add('cam-adjuster-valve-coil', shapes.n205, 'blackPlastic', 'plastic')
  hidden('crank-seal-front', shapes.frontSeal, 'rubber', 'rubber')
  add('crank-pulley', shapes.damper, 'rodSteel', 'pulleys', crank)
  add('crank-bolt', shapes.centralBolt, 'boltSteel', 'bolts', crank)

  // ---------------------------------------------------------- balance shafts in the block
  const exhaustSide = spin(0, S.exhaust)
  const idler = spin(0, S.idler)
  const intakeSide = spin(0, S.intake)
  add('balance-shaft-1', shapes.exhaustShaft, 'castIron', 'balance-shafts', exhaustSide, false)
  add('balance-shaft-sprocket', shapes.balanceSprocket, 'chainSteel', 'sprockets', exhaustSide, false).rotation.x = turnAt(B, S.exhaust, B.radius.exhaust, B.teeth.exhaust)
  hidden('balance-shaft-tube', shapes.shaftTube, 'railPlastic', 'plastic')
  hidden('balance-shaft-holder-1', shapes.exhaustHolder, 'castIron', 'covers')
  hidden('balance-shaft-holder-2', shapes.intakeHolder, 'castIron', 'covers')
  hidden('balance-shaft-holder-screws', shapes.holderScrews, 'boltSteel', 'bolts')
  const idlerTurn = turnAt(B, S.idler, B.radius.idler, B.teeth.idler)
  const idlerMesh = add('balance-idler', shapes.idler, 'chainSteel', 'sprockets', idler, false)
  hidden('balance-idler-pin', shapes.idlerPin, 'boltSteel', 'bolts')
  add('balance-shaft-2', shapes.intakeShaft, 'castIron', 'balance-shafts', intakeSide, false)
  const gearMesh = add('balance-shaft-gear', shapes.intakeGear, 'chainSteel', 'sprockets', intakeSide, false)
  add('balance-shaft-gear-screw', shapes.intakeGearScrew, 'boltSteel', 'bolts', intakeSide, false)
  idlerMesh.rotation.x = idlerTurn
  // A gap of the second gear has to meet a tooth of the first one on the line between them
  const line = Math.atan2(S.intake[0] - S.idler[0], S.intake[1] - S.idler[1])
  const step = (2 * Math.PI) / S.gear.teeth
  gearMesh.rotation.x = line + Math.PI + (line - idlerTurn) + step / 2

  // ---------------------------------------------------------- oil pump
  hidden('oil-pump-housing', shapes.pumpBody, 'castAluminium', 'oil-pump')
  hidden('oil-pump-cover', shapes.pumpFront, 'castAluminium', 'covers')
  hidden('oil-pump-cover-screws', shapes.pumpFrontScrews, 'boltSteel', 'bolts')
  const pumpDrive = spin(0, pumpAt)
  const pumpDriven = spin(0, G.driven)
  add('oil-pump-gear-1', shapes.pumpDriveGear, 'polishedSteel', 'inner-rotor', pumpDrive, false)
  add('oil-pump-gear-2', shapes.pumpDrivenGear, 'polishedSteel', 'outer-rotor', pumpDriven, false)
  add('oil-pump-sprocket', shapes.pumpSprocket, 'chainSteel', 'sprockets', pumpDrive, false).rotation.x = turnAt(P, pumpAt, P.radius.pump, P.teeth.pump)
  add('oil-pump-sprocket-nut', shapes.pumpSprocketNut, 'boltSteel', 'bolts', pumpDrive, false)
  hidden('oil-pump-screws', shapes.pumpScrews, 'boltSteel', 'bolts')
  hidden('oil-pump-valve', shapes.reliefPiston, 'polishedSteel', 'pins')
  hidden('oil-pump-valve-spring', shapes.reliefSpring, 'springSteel', 'springs')
  hidden('oil-pump-valve-plug', shapes.reliefPlug, 'boltSteel', 'bolts')
  hidden('oil-pump-pickup', shapes.pickup, 'blackPlastic', 'covers')

  // ---------------------------------------------------------- sump and flywheel
  add('sump-upper', shapes.upperPan, 'castAluminium', 'sump')
  hidden('sump-upper-bolts', shapes.upperPanBolts, 'boltSteel', 'bolts')
  add('sump-lower', shapes.lowerPan, 'gasketSteel', 'sump')
  hidden('sump-lower-bolts', shapes.lowerPanBolts, 'boltSteel', 'bolts')
  hidden('sump-baffle', shapes.baffle, 'blackPlastic', 'plastic')
  add('drain-plug', shapes.drainScrew, 'boltSteel', 'bolts')
  add('sensor-g266', shapes.levelSender, 'blackPlastic', 'plastic')
  hidden('crank-seal-rear', shapes.rearFlange, 'castAluminium', 'covers')
  hidden('crank-seal-rear-bolts', shapes.rearFlangeBolts, 'boltSteel', 'bolts')
  add('flywheel', shapes.flywheel, 'forgedSteel', 'flywheel', crank)
  add('flywheel-springs', shapes.flywheelSprings, 'springSteel', 'springs', crank, false)
  add('flywheel-second-mass', shapes.flywheelSecond, 'castIron', 'flywheel', crank)
  add('flywheel-bolts', shapes.flywheelBolts, 'boltSteel', 'bolts', crank, false)

  // ---------------------------------------------------------- ribbed belt and subframe
  const alternator = spin(0, ribbed.alternator)
  add('alternator', shapes.alternator, 'castAluminium', 'alternator', alternator)
  const alternatorRotor = A.group(0, 0, 0, alternator)
  add('alternator-rotor', shapes.alternatorRotor, 'polishedSteel', 'pulleys', alternatorRotor)
  hidden('alternator-bolts', shapes.alternatorBolts, 'boltSteel', 'bolts')
  add('subframe', shapes.subframe, 'castAluminium', 'oil-filter')
  hidden('subframe-bolts', shapes.subframeBolts, 'boltSteel', 'bolts')
  add('wiring-coils', shapes.wiringCoils, 'rubber', 'rubber')
  add('wiring-front', shapes.wiringFront, 'rubber', 'rubber')
  add('dipstick-tube', shapes.dipstickTube, 'boltSteel', 'small-parts')
  add('dipstick', shapes.dipstick, 'orangePlastic', 'plastic')
  add('ribbed-belt', shapes.ribBelt, 'rubber', 'rubber')
  add('ribbed-belt-tensioner', shapes.ribTensioner, 'castAluminium', 'covers')
  hidden('ribbed-belt-tensioner-bolt', shapes.ribTensionerBolt, 'boltSteel', 'bolts')
  const ribRoller = spin(0, ribbed.roller)
  add('ribbed-belt-roller', shapes.ribRoller, 'blackPlastic', 'plastic', ribRoller)
  add('oil-filter', shapes.oilFilter, 'blackPlastic', 'oil-filter')
  add('oil-cooler', shapes.oilCooler, 'polishedSteel', 'oil-cooler')
  add('oil-pressure-switch', shapes.oilSwitch, 'blackPlastic', 'plastic')

  // ---------------------------------------------------------- cooling
  add('coolant-module', shapes.coolantModule, 'blackPlastic', 'distribution')
  hidden('coolant-module-screws', shapes.moduleScrews, 'boltSteel', 'bolts')
  const wheel = spin(0, K.pump)
  add('coolant-pump-wheel', shapes.pumpWheel, 'railPlastic', 'coolant-pump', wheel, false)
  add('coolant-pump-pulley', shapes.pumpPulley, 'rodSteel', 'pulleys', wheel)
  const coolantDrive = A.group(0, 0, 0, intakeSide)
  add('coolant-belt-sprocket', shapes.coolantDrive, 'rodSteel', 'pulleys', coolantDrive)
  add('coolant-belt-sprocket-screw', shapes.coolantDriveScrew, 'boltSteel', 'bolts', intakeSide, false)
  const moveCoolantBelt = A.run('coolant-belt', [shapes.coolantBeltPiece], 'rubber', { x: X.coolantBelt, pitch: K.pitch, count: K.count, track: K.path })
  const valve = add('thermostat', shapes.thermostatValve, 'brass', 'brass', A.root, false)
  const springSeat = module.thermostat.low + 10.6
  const valveSpring = A.group(0, springSeat, 0)
  add('thermostat-spring', shapes.thermostatSpring, 'springSteel', 'springs', valveSpring, false).position.y = -springSeat
  add('sensor-g62', shapes.g62, 'blackPlastic', 'plastic')
  add('heater-outlet', shapes.heaterOutlet, 'blackPlastic', 'distribution')
  hidden('heater-outlet-screws', shapes.heaterScrews, 'boltSteel', 'bolts')

  // ---------------------------------------------------------- top of the head
  add('vacuum-pump', shapes.vacuumBody, 'castAluminium', 'covers')
  add('vacuum-pump-rotor', shapes.vacuumRotor, 'polishedSteel', 'pins', cams.exhaust, false)
  hidden('vacuum-pump-bolts', shapes.vacuumBolts, 'boltSteel', 'bolts')
  add('oil-filler-cap', shapes.fillerCap, 'blackPlastic', 'plastic')
  for (const c of L.cylinders) {
    const x = L.cylinderX(c)
    hidden(`spark-plug-${c}`, shapes.sparkPlug, 'polishedSteel', 'plugs').position.x = x
    hidden(`spark-plug-insulator-${c}`, shapes.sparkPlugCeramic, 'ceramic', 'ceramic').position.x = x
    add(`ignition-coil-${c}`, shapes.coil, 'blackPlastic', 'plastic').position.x = x
    add(`injector-${c}`, shapes.injector, 'polishedSteel', 'injectors').position.x = x
  }

  // ---------------------------------------------------------- turbocharger and exhaust
  add('exhaust-manifold', shapes.exhaustManifold, 'hotIron', 'exhaust')
  add('exhaust-manifold-clamp', shapes.clampBar, 'rodSteel', 'covers')
  add('exhaust-manifold-gasket', shapes.exhaustGasket, 'gasketSteel', 'gaskets', A.root, false)
  add('exhaust-manifold-nuts', shapes.exhaustNuts, 'boltSteel', 'bolts', A.root, false)
  add('turbo-bearing-housing', shapes.bearingHousing, 'castIron', 'turbo-housing')
  const wheels = A.group(0, turbo.y, turbo.z)
  add('turbine-wheel', shapes.turbineShaft, 'valveSteel', 'turbo-wheels', wheels, false)
  add('compressor-wheel', shapes.compressorWheel, 'polishedSteel', 'turbo-wheels', wheels, false)
  add('compressor-back-plate', shapes.backPlate, 'castAluminium', 'covers', A.root, false)
  add('compressor-housing', shapes.compressorHousing, 'castAluminium', 'compressor')
  add('turbo-clamp', shapes.turboClamp, 'gasketSteel', 'small-parts')
  add('wastegate-unit', shapes.wastegateUnit, 'brass', 'brass')
  add('wastegate-lever', shapes.wastegateLever, 'rodSteel', 'small-parts')
  add('valve-n249', shapes.n249, 'blackPlastic', 'plastic')
  const diverter = A.group()
  const [near, far] = n249At
  diverter.position.set(...far)
  diverter.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), new Vector3(far[0] - near[0], far[1] - near[1], far[2] - near[2]).normalize())
  add('valve-n249-plunger', shapes.n249Plunger, 'rodSteel', 'small-parts', diverter, false)
  add('valve-n249-spring', shapes.n249Spring, 'springSteel', 'springs', diverter, false).position.y = -10.6
  add('valve-n75', shapes.n75, 'blackPlastic', 'plastic')
  add('turbo-oil-feed', shapes.oilFeed, 'polishedSteel', 'small-parts')
  add('turbo-oil-return', shapes.oilReturn, 'gasketSteel', 'small-parts')
  add('turbo-coolant-feed', shapes.waterIn, 'polishedSteel', 'small-parts')
  add('turbo-coolant-return', shapes.waterOut, 'polishedSteel', 'small-parts')
  add('catalyst', shapes.catalyst, 'exhaustSteel', 'catalyst')
  add('catalyst-core', shapes.catalystCore, 'ceramic', 'catalyst-core', A.root, false)
  add('catalyst-nuts', shapes.catalystNuts, 'boltSteel', 'bolts', A.root, false)
  add('lambda-probe-1', shapes.probeOne, 'polishedSteel', 'small-parts')
  add('lambda-probe-2', shapes.probeTwo, 'polishedSteel', 'small-parts')

  // ---------------------------------------------------------- intake
  add('intake-manifold', shapes.intakeManifold, 'blackPlastic', 'intake')
  add('intake-manifold-gasket', shapes.intakeGasket, 'rubber', 'gaskets', A.root, false)
  add('intake-manifold-screws', shapes.intakeScrews, 'boltSteel', 'bolts', A.root, false)
  const shaft = ports.onFace(1, 0, flapAt.up, flapAt.out)
  const flaps = A.group(shaft.x, shaft.y, shaft.z)
  add('intake-flaps', shapes.flaps, 'railPlastic', 'flaps', flaps, false)
  add('flap-motor', shapes.flapMotor, 'blackPlastic', 'plastic')
  add('sensor-g336', shapes.g336, 'blackPlastic', 'plastic')
  add('sensor-g42', shapes.g42, 'blackPlastic', 'plastic')
  add('throttle-body', shapes.throttleBody, 'castAluminium', 'throttle')
  add('throttle-body-lid', shapes.throttleLid, 'blackPlastic', 'plastic')
  const plate = A.group(throttle.x, throttle.top - 28, throttle.z)
  add('throttle-plate', shapes.throttlePlate, 'brass', 'brass', plate, false)
  add('throttle-screws', shapes.throttleScrews, 'boltSteel', 'bolts', A.root, false)
  add('charge-air-pipe', shapes.chargePipe, 'rubber', 'rubber')
  add('air-intake-hose', shapes.intakeHose, 'rubber', 'rubber')
  add('engine-cover', shapes.engineCover, 'coverPlastic', 'cover')
  add('engine-cover-mounts', shapes.coverMounts, 'rubber', 'rubber', A.root, false)

  // ---------------------------------------------------------- fuel
  add('fuel-pump', shapes.fuelPump, 'polishedSteel', 'fuel-pump')
  add('fuel-pump-lid', shapes.fuelPumpLid, 'polishedSteel', 'covers')
  add('fuel-pump-screws', shapes.fuelPumpScrews, 'boltSteel', 'bolts', A.root, false)
  const tappet = A.group(fuelPumpAt.x, 0, fuelPumpAt.z)
  add('fuel-pump-tappet', shapes.tappet, 'rodSteel', 'followers', tappet, false)
  add('fuel-pump-plunger', shapes.plunger, 'polishedSteel', 'pins', tappet, false)
  const pumpSpring = add('fuel-pump-spring', shapes.plungerSpring, 'springSteel', 'springs', A.group(fuelPumpAt.x, 0, fuelPumpAt.z), false)
  add('fuel-pump-inlet-valve', shapes.fuelInletValve, 'polishedSteel', 'pins', A.root, false)
  add('fuel-pump-outlet-valve', shapes.fuelOutletValve, 'polishedSteel', 'pins', A.root, false)
  add('fuel-pump-valve-n276', shapes.n276, 'blackPlastic', 'plastic')
  add('fuel-rail', shapes.fuelRail, 'castAluminium', 'fuel-rail')
  add('fuel-rail-plug', shapes.railPlug, 'polishedSteel', 'small-parts')
  add('fuel-line', shapes.fuelLine, 'polishedSteel', 'small-parts')
  add('sensor-g247', shapes.g247, 'polishedSteel', 'small-parts')

  // ---------------------------------------------------------- sensors
  add('sensor-g40', shapes.g40, 'blackPlastic', 'plastic')
  add('sensor-g61', shapes.knock, 'blackPlastic', 'plastic')
  add('sensor-g28', shapes.g28, 'blackPlastic', 'plastic')
  add('speed-sender-ring', shapes.senderRing, 'rodSteel', 'sprockets', crank, false)

  const pumpRoom = springRoomOf(Math.PI / pumpCam.lobes)
  const pose: EngineModel['pose'] = (degrees, state = {}, turns = 0) => {
    const { advance = 0, thermostats = [0, 0], throttle: open = 0, flaps: shut = 0 } = state
    move(degrees, advance)
    adjuster.rotation.x = (degrees / 2) * RAD
    const pumpTurn = degrees * RAD * P.ratio
    exhaustSide.rotation.x = idler.rotation.x = 2 * degrees * RAD
    intakeSide.rotation.x = -2 * degrees * RAD
    pumpDrive.rotation.x = pumpTurn
    pumpDriven.rotation.x = -pumpTurn + Math.PI / G.teeth
    const whole = degrees + turns * 720
    moveCamChain((degrees / 360) * C.teeth.crank * C.pitch)
    moveBalanceChain((degrees / 360) * B.teeth.crank * B.pitch)
    movePumpChain((degrees / 360) * P.teeth.crank * P.pitch)
    // The belt runs the other way round, like the shaft that drives it
    const beltRun = -(whole / 180) * K.teeth.drive * K.pitch
    moveCoolantBelt(beltRun)
    coolantDrive.rotation.x = phase(K.path, K.count, K.pitch, S.intake, K.radius.drive, K.teeth.drive, 0.5)
    wheel.rotation.x = phase(K.path, K.count, K.pitch, K.pump, K.radius.pump, K.teeth.pump, 0.5) + beltRun / K.radius.pump
    const cam = (degrees / 2 + advance) * RAD
    tappet.position.y = L.camY + tappetHeight(pumpCam, cam)
    pumpSpring.position.y = tappet.position.y + 6.4
    pumpSpring.scale.y = springRoomOf(cam) / pumpRoom
    flaps.rotation.x = -ports.lean + shut * 1.25
    plate.rotation.z = 0.08 + open * 1.42
    // The real speed is many times higher. Nobody could see it turn
    wheels.rotation.x = whole * RAD * 7
    alternatorRotor.rotation.x = whole * RAD * (70 / 27)
    ribRoller.rotation.x = -whole * RAD * (70 / 31.5)
    valve.position.y = thermostats[0] * 7
    valveSpring.position.y = springSeat + thermostats[0] * 7
    valveSpring.scale.y = (19.5 - thermostats[0] * 7) / 19.5
  }
  pose(0)
  A.finish({
    inner: /^(piston|pin-clips|ring|rod|crankshaft$|main-|head-bolts|(intake|exhaust)-(valve|retainer|spring|lifter|follower)|(inlet|exhaust)-camshaft$|crank-(chain-sprocket|seal-front)|cam-(sprocket|chain|adjuster-(housing|cover|rotor|bolt))|bearing-bridge|balance-(shaft|idler|chain-(rail|guide|slide|tensioner-))|balance-chain$|oil-pump|sump-baffle|thermostat(-spring)?$|flywheel-springs|camshaft-frame-bolts|vacuum-pump-rotor|spark-plug|turbine-wheel|compressor-(wheel|back)|valve-n249-(plunger|spring)|catalyst-core|intake-flaps|throttle-plate|fuel-pump-(tappet|plunger|spring|inlet|outlet)|speed-sender|coolant-pump-wheel)/,
    solid: /^(flywheel|crank-(pulley|bolt)|ribbed-belt(-roller)?$|alternator-rotor|coolant-(belt|pump-pulley)|injector|fuel-(rail|line)|sensor-g(28|40|61|62))/,
    glass: /^(main-cap-bolts|head-bolts|oil-pump-(housing|cover)|balance-shaft-(tube|holder)|bearing-bridge|sump-baffle|catalyst-core)/,
  })
  return { root: A.root, parts: A.parts, props: [], pose, maxAdvance: dim('adjuster-range-cam') }
}
