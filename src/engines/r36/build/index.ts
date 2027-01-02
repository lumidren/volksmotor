import { Assembly } from '../../../core/assembly'
import type { EngineModel } from '../../../core/model'
import { phase } from '../../fours/phase'
import { tappetHeight } from '../../fours/valvetrain'
import { addVrCore } from '../../vr6/core'
import { addVrOuter } from '../../vr6/outer'
import { dim } from '../facts'
import { layout as L } from './layout'
import { airways, chains, pumpBase, pumpCam, pumpLean, pumpPlace, pumpShaft, rotors, shaftAt } from './places'
import type { Shapes } from './shapes'
import { thermostatPlace, thermostatWay } from '../../vr6/thermostat'

const RAD = Math.PI / 180
/** Puts finished shapes together and moves them. */
export function assemble(shapes: Shapes): EngineModel {
  const A = new Assembly()
  const { add } = A
  const core = addVrCore(A, L, shapes)
  const T = airways.throttle
  const outer = addVrOuter(A, L, chains, shapes, core, { throttle: { x: T.x + 36.05, y: T.y, z: T.z }, power: airways.flap, flaps: true, thermostat: thermostatPlace(L), way: thermostatWay(L) })
  add('oil-pump-inner-rotor', shapes.oilInner, 'polishedSteel', 'inner-rotor', outer.shaft, false)
  // The outer rotor has one tooth more and turns around its own middle
  const ring = A.group(0, shaftAt[1] + rotors.offset, shaftAt[0])
  add('oil-pump-outer-rotor', shapes.oilOuter, 'rodSteel', 'outer-rotor', ring, false)
  add('oil-pump-cover', shapes.oilCover, 'castAluminium', 'covers', A.root, false)
  add('oil-pump-cover-screws', shapes.oilCoverScrews, 'boltSteel', 'bolts', A.root, false)
  add('oil-pump-valve', shapes.oilValve, 'polishedSteel', 'pins', A.root, false)
  add('oil-pump-valve-spring', shapes.oilValveSpring, 'springSteel', 'springs', A.root, false)
  add('oil-pump-valve-plug', shapes.oilValvePlug, 'boltSteel', 'bolts')
  add('oil-pump-pickup', shapes.pickup, 'gasketSteel', 'covers', A.root, false)
  // ---------------------------------------------------------- fuel
  for (const c of L.cylinders) add(`injector-${c}`, L.rowOf(c) > 0 ? shapes.injectorNear : shapes.injectorFar, 'polishedSteel', 'injectors').position.x = L.cylinderX(c)
  add('fuel-rail-near', shapes.railNear, 'castAluminium', 'fuel-rail')
  add('fuel-rail-far', shapes.railFar, 'castAluminium', 'fuel-rail')
  add('fuel-rail-valve', shapes.railRelief, 'polishedSteel', 'small-parts')
  add('sensor-g247', shapes.g247, 'polishedSteel', 'small-parts')
  add('fuel-line', shapes.lineOut, 'polishedSteel', 'small-parts')
  add('fuel-rail-line', shapes.lineBetween, 'polishedSteel', 'small-parts')
  const pump = A.group()
  pumpPlace.decompose(pump.position, pump.quaternion, pump.scale)
  add('fuel-pump', shapes.fuelPump, 'polishedSteel', 'fuel-pump', pump)
  add('fuel-pump-lid', shapes.fuelPumpLid, 'polishedSteel', 'covers', pump)
  add('fuel-pump-screws', shapes.fuelPumpScrews, 'boltSteel', 'bolts', pump, false)
  const tappet = A.group(0, 0, 0, pump)
  add('fuel-pump-tappet', shapes.tappet, 'rodSteel', 'followers', tappet, false)
  add('fuel-pump-plunger', shapes.plunger, 'polishedSteel', 'pins', tappet, false)
  const springAt = A.group(0, 0, 0, pump)
  const spring = add('fuel-pump-spring', shapes.plungerSpring, 'springSteel', 'springs', springAt, false)
  add('fuel-pump-inlet-valve', shapes.fuelInletValve, 'polishedSteel', 'pins', pump, false)
  add('fuel-pump-outlet-valve', shapes.fuelOutletValve, 'polishedSteel', 'pins', pump, false)
  add('fuel-pump-valve-n276', shapes.n276, 'blackPlastic', 'plastic', pump)
  add('sensor-g410', shapes.g410, 'blackPlastic', 'plastic', pump)
  const wheel = A.group(0, pumpShaft[1], pumpShaft[0])
  add('fuel-pump-sprocket', shapes.fuelPumpWheel, 'chainSteel', 'sprockets', wheel, false)
  const teeth = chains.pump!.teeth
  const wheelStart = phase(chains.cams.path, chains.cams.count, chains.pitch, pumpShaft, chains.radius.pump, teeth)
  const roomOf = (height: number) => pumpBase - 7 - (height + 6.4)
  const fullRoom = roomOf(pumpCam.base)

  const pose: EngineModel['pose'] = (degrees, state = {}, turns = 0) => {
    const { advance = 0, thermostats = [0, 0], throttle = 0, flaps = 0 } = state
    core.move(degrees, advance)
    outer.move(degrees, degrees + turns * 720, { thermostats, throttle, flaps })
    ring.rotation.x = (degrees * RAD * chains.ratio * rotors.lobes) / (rotors.lobes + 1)
    // The chain touches this wheel from outside, so it turns the other way round
    const turn = wheelStart - (degrees + turns * 720) * RAD * 0.5 * (chains.teeth.cam / teeth)
    wheel.rotation.x = turn
    const height = tappetHeight(pumpCam, pumpLean - turn)
    tappet.position.y = height
    springAt.position.y = height + 6.4
    spring.scale.y = roomOf(height) / fullRoom
  }
  pose(0)
  A.finish({
    inner: /^(piston|pin-clips|ring|rod|crankshaft$|main-|head-bolts|(intake|exhaust)-(valve|retainer|spring|lifter|follower)|(inlet|exhaust)-(camshaft|adjuster)|intermediate|oil-pump-(inner|outer|cover|valve(-spring)?$|pickup)|fuel-pump-(sprocket|tappet|plunger|spring|inlet|outlet)|cam-chain($|-(rail|guide|top|tensioner-))|primary-chain|control-housing|crank-seal|sump-baffle|oil-filter$|thermostat(-spring)?$|flywheel-springs|spark-plug|coolant-pump-impeller|catalyst-core|intake-flaps$|throttle-plate|speed-sender)/,
    solid: /^(flywheel|crank-(pulley|bolt)|ribbed-belt(-roller|-idler)?$|alternator-rotor|coolant-pump-pulley|oil-filter-cap|injector|fuel-(rail|line)|sensor-g(28|40|61|62|66|163|247|410))/,
    glass: /^(main-cap-bolts|head-bolts|oil-pump-cover|control-housing|sump-baffle|catalyst-core|intake-flaps)/,
  })
  return { root: A.root, parts: A.parts, props: [], pose, maxAdvance: dim('adjuster-range-cam') }
}
