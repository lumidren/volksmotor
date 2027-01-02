import { Assembly } from '../../../core/assembly'
import type { EngineModel } from '../../../core/model'
import { addCore } from '../../fours/assemble'
import { dim } from '../facts'
import { belt as B, camChain as C, phase, unit as U, unitChain as P } from './drives'
import { layout as L } from './layout'
import { ribbed, thermostat, X } from './places'
import type { Shapes } from './shapes'

const RAD = Math.PI / 180

/** Puts finished shapes together and moves them. */
export function assemble(shapes: Shapes): EngineModel {
  const A = new Assembly()
  const { add } = A
  const { crank, cams, move } = addCore(A, L, shapes)
  const spin = (x: number, [z, y]: readonly [number, number]) => A.group(x, y, z)

  // ---------------------------------------------------------- toothed belt
  const nose = phase(B.path, B.count, B.pitch, [0, 0], B.radius.crank, B.teeth.crank, 0.5)
  add('belt-crank-sprocket', shapes.crankSprocket, 'rodSteel', 'sprockets', crank).rotation.x = nose
  add('diamond-washer', shapes.diamondWasher, 'polishedSteel', 'small-parts', crank, false)
  add('crank-bolt', shapes.crankBolt, 'boltSteel', 'bolts', crank)
  add('cam-sprocket', shapes.camSprocket, 'rodSteel', 'sprockets', cams.exhaust).rotation.x = phase(B.path, B.count, B.pitch, B.centre.cam, B.radius.cam, B.teeth.cam, 0.5)
  add('cam-sprocket-bolt', shapes.camSprocketBolt, 'boltSteel', 'bolts', cams.exhaust)
  add('camshaft-seal', shapes.camSeal, 'rubber', 'rubber', A.root, false).position.set(0, L.camY, -L.camZ)
  const tensioner = spin(0, B.centre.tensioner)
  add('belt-tensioner', shapes.tensionerHub, 'rodSteel', 'small-parts', tensioner)
  add('belt-tensioner-nut', shapes.tensionerNut, 'boltSteel', 'bolts', tensioner)
  const tensionerRoller = A.group(0, 0, 0, tensioner)
  add('belt-tensioner-roller', shapes.tensionerRoller, 'polishedSteel', 'pulleys', tensionerRoller)
  const guide = spin(0, B.centre.guide)
  add('belt-guide-bolt', shapes.guideBolt, 'boltSteel', 'bolts', guide)
  const guideRoller = A.group(0, 0, 0, guide)
  add('belt-guide-roller', shapes.guideRoller, 'blackPlastic', 'plastic', guideRoller)
  const moveBelt = A.run('timing-belt', [shapes.beltPiece], 'rubber', { x: X.belt, pitch: B.pitch, count: B.count, track: B.path })
  add('belt-guard-rear', shapes.rearGuard, 'blackPlastic', 'plastic')
  add('belt-guard-top', shapes.topGuard, 'blackPlastic', 'plastic')
  add('belt-guard-top-screws', shapes.topGuardScrews, 'boltSteel', 'bolts', A.root, false)
  add('belt-guard-bottom', shapes.lowGuard, 'blackPlastic', 'plastic')
  add('belt-guard-bottom-screws', shapes.lowGuardScrews, 'boltSteel', 'bolts', A.root, false)

  // ---------------------------------------------------------- chain between the camshafts
  const exhaustPhase = phase(C.path, C.count, C.pitch, [-L.camZ, L.camY], C.radius, C.teeth)
  const inletPhase = phase(C.path, C.count, C.pitch, [L.camZ, L.camY], C.radius, C.teeth)
  add('cam-chain-sprocket', shapes.exhaustChainSprocket, 'chainSteel', 'sprockets', cams.exhaust).rotation.x = exhaustPhase
  const adjuster = A.group(0, L.camY, L.camZ)
  // The adjuster is drawn facing the other way, so its teeth count backwards
  add('cam-adjuster-housing', shapes.adjusterHousing, 'forgedSteel', 'adjuster-housing', adjuster).rotation.x = inletPhase
  add('cam-adjuster-cover', shapes.adjusterCover, 'polishedSteel', 'adjuster-cover', adjuster).rotation.x = inletPhase
  add('cam-adjuster-rotor', shapes.adjusterRotor, 'rodSteel', 'adjuster-rotor', cams.intake).rotation.x = inletPhase
  add('cam-adjuster-bolt', shapes.adjusterBolt, 'boltSteel', 'bolts', cams.intake)
  const moveCamChain = A.run('cam-chain', [shapes.camLinkInner, shapes.camLinkOuter], 'chainSteel', { x: X.camChain, pitch: C.pitch, count: C.count, track: C.path })
  add('cam-chain-tensioner', shapes.camTensioner, 'castAluminium', 'tensioner')
  add('cam-chain-tensioner-shoe', shapes.camTensionerShoe, 'railPlastic', 'rails')
  add('cam-chain-tensioner-spring', shapes.camTensionerSpring, 'springSteel', 'springs', A.root, false)
  add('cam-chain-tensioner-bolts', shapes.camTensionerBolts, 'boltSteel', 'bolts', A.root, false)

  // ---------------------------------------------------------- oil pump and balance shafts
  add('oil-pump-drive-sprocket', shapes.crankChainSprocket, 'chainSteel', 'sprockets', crank, false).rotation.x = phase(P.path, P.count, P.pitch, [0, 0], P.radius.crank, P.teeth.crank)
  add('oil-pump-housing', shapes.pumpHousing, 'castAluminium', 'oil-pump', A.root, false)
  add('oil-pump-cover', shapes.pumpCover, 'castAluminium', 'covers', A.root, false)
  add('oil-pump-cover-bolts', shapes.pumpCoverBolts, 'boltSteel', 'bolts', A.root, false)
  const pump = spin(0, U.pump)
  const pumpShaft = A.group(0, 0, 0, pump)
  // The outer rotor turns around its own middle, a little above that of the inner one
  const pumpRing = A.group(0, 1.8, 0, pump)
  add('oil-pump-inner-rotor', shapes.pumpInnerRotor, 'polishedSteel', 'inner-rotor', pumpShaft, false)
  add('oil-pump-outer-rotor', shapes.pumpOuterRotor, 'rodSteel', 'outer-rotor', pumpRing, false)
  const pumpPhase = phase(P.path, P.count, P.pitch, U.pump, P.radius.pump, P.teeth.pump)
  add('oil-pump-sprocket', shapes.pumpSprocket, 'chainSteel', 'sprockets', pumpShaft, false).rotation.x = pumpPhase
  add('oil-pump-sprocket-bolt', shapes.pumpSprocketBolt, 'boltSteel', 'bolts', pumpShaft, false)
  add('oil-pump-pickup', shapes.pickup, 'gasketSteel', 'covers', A.root, false)
  add('balance-shaft-housing', shapes.balanceHousing, 'castAluminium', 'balance-housing', A.root, false)
  add('balance-shaft-housing-screws', shapes.housingBolts, 'boltSteel', 'bolts', A.root, false)
  add('balance-unit-bolts', shapes.unitBolts, 'boltSteel', 'bolts', A.root, false)
  const input = A.group(0, 0, 0, spin(0, U.input))
  const shaftA = A.group(0, 0, 0, spin(0, U.a))
  const shaftB = A.group(0, 0, 0, spin(0, U.b))
  // Teeth meet where the line between two gears crosses them
  const towards = (from: readonly [number, number], to: readonly [number, number]) => Math.atan2(to[0] - from[0], to[1] - from[1])
  const mesh = (own: number, teeth: number, from: readonly [number, number], to: readonly [number, number], other: number) => {
    // A tooth of the first gear points along the line, so a gap of the second one has to
    const along = towards(from, to)
    const shift = ((along - own) * teeth) / (2 * Math.PI)
    const back = along + Math.PI
    return back + (shift * 2 * Math.PI) / other + Math.PI / other
  }
  const inputPhase = phase(P.path, P.count, P.pitch, U.input, P.radius.input, P.teeth.input)
  add('balance-drive-shaft', shapes.inputShaft, 'forgedSteel', 'balance-shafts', input, false)
  add('balance-drive-sprocket', shapes.balanceSprocket, 'chainSteel', 'sprockets', input, false).rotation.x = inputPhase
  add('balance-drive-sprocket-bolt', shapes.balanceSprocketBolt, 'boltSteel', 'bolts', input, false)
  // The weights hang down at crank angle 0. The gear of the driving shaft is turned to fit
  const gearA = 0
  const gearB = mesh(gearA, U.gear.driven, U.a, U.b, U.gear.driven)
  const driveGear = mesh(gearA, U.gear.driven, U.a, U.input, U.gear.drive)
  add('balance-shaft-1', shapes.balanceShaft, 'forgedSteel', 'balance-shafts', shaftA, false)
  add('balance-shaft-2', shapes.balanceShaft, 'forgedSteel', 'balance-shafts', shaftB, false)
  const unitTurns = (degrees: number) => {
    const d = degrees * RAD * P.ratio.input
    input.rotation.x = driveGear + d
    shaftA.rotation.x = -d * (U.gear.drive / U.gear.driven)
    shaftB.rotation.x = gearB + d * (U.gear.drive / U.gear.driven)
    pumpShaft.rotation.x = degrees * RAD * P.ratio.pump
    pumpRing.rotation.x = (degrees * RAD * P.ratio.pump * 6) / 7
  }
  const moveUnitChain = A.run('oil-pump-chain', [shapes.unitLinkInner, shapes.unitLinkOuter], 'chainSteel', { x: X.balanceChain, pitch: P.pitch, count: P.count, track: P.path })
  add('oil-pump-chain-rail', shapes.unitRail, 'railPlastic', 'rails', A.root, false)
  add('oil-pump-chain-rail-pin', shapes.unitRailPin, 'boltSteel', 'bolts', A.root, false)

  // ---------------------------------------------------------- both ends and the sump
  add('front-flange', shapes.frontFlange, 'castAluminium', 'covers')
  add('front-flange-bolts', shapes.flangeBolts, 'boltSteel', 'bolts', A.root, false)
  add('crank-seal-front', shapes.frontSeal, 'rubber', 'rubber', A.root, false)
  add('sump', shapes.oilPan, 'castAluminium', 'sump')
  add('sump-bolts', shapes.oilPanBolts, 'boltSteel', 'bolts', A.root, false)
  add('drain-plug', shapes.drainScrew, 'boltSteel', 'bolts')
  add('crank-seal-rear', shapes.rearFlange, 'castAluminium', 'covers', A.root, false)
  add('crank-seal-rear-bolts', shapes.rearFlangeBolts, 'boltSteel', 'bolts', A.root, false)
  add('flywheel', shapes.flywheel, 'forgedSteel', 'flywheel', crank)
  add('flywheel-springs', shapes.flywheelSprings, 'springSteel', 'springs', crank, false)
  add('flywheel-second-mass', shapes.flywheelSecond, 'castIron', 'flywheel', crank)
  add('flywheel-bolts', shapes.flywheelBolts, 'boltSteel', 'bolts', crank, false)
  add('crank-pulley', shapes.crankPulley, 'rodSteel', 'pulleys', crank).rotation.x = nose
  add('crank-pulley-bolts', shapes.crankPulleyBolts, 'boltSteel', 'bolts', crank, false).rotation.x = nose

  // ---------------------------------------------------------- ribbed belt
  const alternator = spin(0, ribbed.alternator)
  add('alternator', shapes.alternator, 'castAluminium', 'alternator', alternator)
  const alternatorRotor = A.group(0, 0, 0, alternator)
  add('alternator-rotor', shapes.alternatorRotor, 'polishedSteel', 'pulleys', alternatorRotor)
  add('alternator-bracket', shapes.bracket, 'castAluminium', 'covers')
  add('alternator-bolts', shapes.bracketBolts, 'boltSteel', 'bolts', A.root, false)
  add('ribbed-belt', shapes.ribBelt, 'rubber', 'rubber')
  add('ribbed-belt-tensioner', shapes.ribTensioner, 'castAluminium', 'covers')
  add('ribbed-belt-tensioner-bolt', shapes.ribTensionerBolt, 'boltSteel', 'bolts', A.root, false)
  add('ribbed-belt-tensioner-post', shapes.ribPost, 'castAluminium', 'covers')
  const ribRoller = spin(0, ribbed.roller)
  add('ribbed-belt-roller', shapes.ribRoller, 'blackPlastic', 'plastic', ribRoller)

  // ---------------------------------------------------------- cooling and oil filter
  add('coolant-pump', shapes.coolantPump, 'castAluminium', 'coolant-pump')
  add('coolant-pump-bolts', shapes.coolantPumpBolts, 'boltSteel', 'bolts', A.root, false)
  const impeller = spin(0, B.centre.pump)
  add('coolant-pump-impeller', shapes.impeller, 'polishedSteel', 'pulleys', impeller)
  add('thermostat-housing', shapes.thermostatHousing, 'blackPlastic', 'distribution')
  add('thermostat-housing-bolts', shapes.thermostatBolts, 'boltSteel', 'bolts', A.root, false)
  const valve = add('thermostat', shapes.thermostatValve, 'brass', 'brass', A.root, false)
  const valveSpring = A.group(0, 0, thermostat.z + 2.6)
  add('thermostat-spring', shapes.thermostatSpring, 'springSteel', 'springs', valveSpring, false).position.z = -thermostat.z - 2.6
  add('coolant-outlet', shapes.outlet, 'blackPlastic', 'distribution')
  add('coolant-outlet-bolts', shapes.outletBolts, 'boltSteel', 'bolts', A.root, false)
  add('coolant-pipe', shapes.coolantPipe, 'gasketSteel', 'small-parts')
  add('coolant-hoses', shapes.hoses, 'rubber', 'rubber')
  add('oil-filter-holder', shapes.filterHolder, 'castAluminium', 'oil-filter')
  add('oil-filter-holder-bolts', shapes.filterHolderBolts, 'boltSteel', 'bolts', A.root, false)
  add('oil-filter', shapes.filterInsert, 'filterPaper', 'paper', A.root, false)
  add('oil-filter-cap', shapes.filterCap, 'blackPlastic', 'plastic')
  add('oil-cooler', shapes.oilCooler, 'polishedSteel', 'oil-cooler')
  add('oil-pressure-switch', shapes.oilSwitch, 'blackPlastic', 'plastic')

  const pose: EngineModel['pose'] = (degrees, state = {}, turns = 0) => {
    const { advance = 0, thermostats = [0, 0] } = state
    move(degrees, advance)
    adjuster.rotation.x = (degrees / 2) * RAD
    unitTurns(degrees)
    const whole = degrees + turns * 720
    const beltRun = (whole / 360) * B.teeth.crank * B.pitch
    moveBelt(beltRun)
    tensionerRoller.rotation.x = -beltRun / B.radius.tensioner
    guideRoller.rotation.x = -beltRun / B.radius.guide
    impeller.rotation.x = phase(B.path, B.count, B.pitch, B.centre.pump, B.radius.pump, B.teeth.pump, 0.5) + beltRun / B.radius.pump
    moveCamChain((degrees / 720) * C.teeth * C.pitch)
    moveUnitChain((degrees / 360) * P.teeth.crank * P.pitch)
    alternatorRotor.rotation.x = whole * RAD * (70 / 27)
    ribRoller.rotation.x = -whole * RAD * (70 / 31.5)
    valve.position.z = -thermostats[0] * 7
    valveSpring.scale.z = (15.5 - thermostats[0] * 7) / 15.5
  }
  pose(0)
  A.finish({
    inner: /^(piston|pin-clips|ring|rod|crankshaft$|main-|head-bolts|(intake|exhaust)-(valve|retainer|spring|lifter|follower)|(inlet|exhaust)-camshaft$|belt-(crank|tensioner|guide-(roller|bolt))|diamond|crank-bolt|cam-(sprocket|chain|adjuster)|timing-belt|oil-pump|balance|oil-filter$|thermostat(-spring)?$|flywheel-springs|camshaft-seal)/,
    solid: /^(flywheel|crank-pulley|ribbed-belt(-roller)?$|alternator-rotor|oil-filter-cap)/,
    glass: /^(main-cap-bolts|head-bolts|oil-pump-(housing|cover)|balance-shaft-housing|balance-unit)/,
  })
  return { root: A.root, parts: A.parts, props: [], pose, maxAdvance: dim('adjuster-range-cam') }
}
