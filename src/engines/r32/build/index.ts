import { Assembly } from '../../../core/assembly'
import type { EngineModel } from '../../../core/model'
import { addVrCore } from '../../vr6/core'
import { addVrOuter } from '../../vr6/outer'
import { dim } from '../facts'
import { layout as L } from './layout'
import { driveAt, gearGap } from './pumpPlaces'
import { airways, chains } from './places'
import type { Shapes } from './shapes'
import { thermostatPlace, thermostatWay } from '../../vr6/thermostat'

const RAD = Math.PI / 180
/** Puts finished shapes together and moves them. */
export function assemble(shapes: Shapes): EngineModel {
  const A = new Assembly()
  const { add } = A
  const core = addVrCore(A, L, shapes)
  const T = airways.throttle
  const outer = addVrOuter(A, L, chains, shapes, core, { throttle: { x: T.x + 36.05, y: T.y, z: T.z }, power: airways.power, thermostat: thermostatPlace(L), way: thermostatWay(L) })
  add('intermediate-shaft', shapes.intermediateShaft, 'forgedSteel', 'camshafts', outer.shaft, false)
  add('oil-pump-drive-gear', shapes.shaftGear, 'rodSteel', 'sprockets', outer.shaft, false)
  add('oil-pump-drive-cover', shapes.driveCover, 'castAluminium', 'covers')
  const upright = A.group()
  driveAt.decompose(upright.position, upright.quaternion, upright.scale)
  const first = A.group(0, 0, 0, upright)
  const second = A.group(0, 0, gearGap, upright)
  add('oil-pump-drive-shaft', shapes.pumpDriveShaft, 'rodSteel', 'pins', first, false)
  add('oil-pump-gear-1', shapes.pumpGearOne, 'polishedSteel', 'inner-rotor', first, false)
  add('oil-pump-gear-2', shapes.pumpGearTwo, 'polishedSteel', 'outer-rotor', second, false)
  add('oil-pump-housing', shapes.oilPumpBody, 'castAluminium', 'oil-pump', A.root, false)
  add('oil-pump-cover', shapes.oilPumpLid, 'castAluminium', 'covers', A.root, false)
  add('oil-pump-cover-screws', shapes.oilPumpLidScrews, 'boltSteel', 'bolts', A.root, false)
  add('oil-pump-screws', shapes.oilPumpScrews, 'boltSteel', 'bolts', A.root, false)
  add('oil-pump-pickup', shapes.pickup, 'gasketSteel', 'covers', A.root, false)
  for (const c of L.cylinders) add(`injector-${c}`, shapes.injector, 'blackPlastic', 'injectors').position.x = L.cylinderX(c)
  add('fuel-rail', shapes.fuelRail, 'castAluminium', 'fuel-rail')
  add('fuel-rail-valve', shapes.bleedValve, 'polishedSteel', 'small-parts')

  const pose: EngineModel['pose'] = (degrees, state = {}, turns = 0) => {
    const { advance = 0, thermostats = [0, 0], throttle = 0, flaps = 0 } = state
    core.move(degrees, advance)
    outer.move(degrees, degrees + turns * 720, { thermostats, throttle, flaps })
    first.rotation.y = degrees * RAD * chains.ratio
    second.rotation.y = -degrees * RAD * chains.ratio + Math.PI / 12
  }
  pose(0)
  A.finish({
    inner: /^(piston|pin-clips|ring|rod|crankshaft$|main-|head-bolts|(intake|exhaust)-(valve|retainer|spring|lifter|follower)|(inlet|exhaust)-(camshaft|adjuster)|intermediate|oil-pump|cam-chain($|-(rail|guide|top|tensioner-))|primary-chain|control-housing|crank-seal|sump-baffle|oil-filter$|thermostat(-spring)?$|flywheel-springs|spark-plug|coolant-pump-impeller|catalyst-core|intake-barrel$|throttle-plate|speed-sender)/,
    solid: /^(flywheel|crank-(pulley|bolt)|ribbed-belt(-roller|-idler)?$|alternator-rotor|coolant-pump-pulley|oil-filter-cap|injector|fuel-rail|sensor-g(28|40|61|62|66|163))/,
    glass: /^(main-cap-bolts|head-bolts|oil-pump-(housing|cover)|control-housing|sump-baffle|catalyst-core|intake-barrel|oil-pump-drive-cover)/,
  })
  return { root: A.root, parts: A.parts, props: [], pose, maxAdvance: dim('adjuster-range-cam') }
}
