import { Group, InstancedMesh, Matrix4, Mesh, type BufferGeometry, type Object3D } from 'three'
import type { P } from '../../../core/chain'
import type { BeltPath } from '../../../core/belt'
import { camAngle, firingAngle, pinHeight, rodLean } from '../../../core/kinematics'
import { material, type SurfaceName } from '../../../core/materials'
import type { EngineModel, EnginePart, EngineState } from '../../../core/model'
import { fingerAngle, valveLift } from '../../../core/valvetrain'
import { dim } from '../facts'
import { crankThrowOffset, floorY, gears, hand, layout as L, oilPump as O, ribbed as V, springOffset, springRoom, toothed as T, top, valveX } from './layout'
import { flapShaft, intakeX, plenum, thermostat, throttle as U } from './outerLayout'
import type { Shapes } from './shapes'

const RAD = Math.PI / 180
export { floorY }

/** Turn of a wheel, from +y towards +z, that puts the gap drawn at its top under a tooth of the belt. */
function beltPhase(path: BeltPath, centre: P, teeth: number, pitch: number, radius: number): number {
  let best = 0
  let depth = Infinity
  for (let i = 0; i < T.teeth; i++) {
    const { point } = path.at(i * pitch)
    const away = Math.abs(Math.hypot(point[0] - centre[0], point[1] - centre[1]) - radius)
    if (away < depth - 1e-6) {
      depth = away
      best = Math.atan2(point[0] - centre[0], point[1] - centre[1])
    }
  }
  return best % ((2 * Math.PI) / teeth)
}

/** Puts finished shapes together and moves them. */
export function assemble(shapes: Shapes): EngineModel {
  const root = new Group()
  const parts: EnginePart[] = []
  const add = (id: string, geometry: BufferGeometry, surface: SurfaceName, cutGroup: string, parent: Object3D = root, shadow = true): Mesh => {
    const mesh = new Mesh(geometry, material(surface))
    mesh.name = id
    // Small parts inside the castings would cost a second drawing for a shadow nobody sees
    mesh.castShadow = shadow
    mesh.receiveShadow = true
    parent.add(mesh)
    parts.push({ id, mesh, surface, cutGroup })
    return mesh
  }
  const at = (x: number, y: number, z: number, parent: Object3D = root) => {
    const g = new Group()
    g.position.set(x, y, z)
    parent.add(g)
    return g
  }
  /** Inside of a casting: same part, drawn only while the engine is open */
  const inside = (owner: string, geometry: BufferGeometry, surface: SurfaceName, places: readonly number[] = [0]) => {
    const part = parts.find((p) => p.id === owner)!
    const mesh = new InstancedMesh(geometry, material(surface), places.length)
    places.forEach((x, i) => mesh.setMatrixAt(i, new Matrix4().makeTranslation(x, 0, 0)))
    mesh.name = owner
    mesh.receiveShadow = true
    root.add(mesh)
    part.more = [...(part.more ?? []), mesh]
    part.hidden = [...(part.hidden ?? []), mesh]
  }
  /** Many equal pieces that run around wheels */
  const running = (id: string, list: readonly BufferGeometry[], count: number, surface: SurfaceName, cutGroup: string) => {
    const meshes = list.map((shape) => {
      const mesh = new InstancedMesh(shape, material(surface), count / list.length)
      mesh.name = id
      mesh.castShadow = mesh.receiveShadow = true
      mesh.frustumCulled = false
      root.add(mesh)
      return mesh
    })
    parts.push({ id, mesh: meshes[0]!, more: meshes.slice(1), surface, cutGroup })
    const place = new Matrix4()
    return (path: BeltPath, pitch: number, x: number, shift: number) => {
      for (let i = 0; i < count; i++) {
        const a = path.at((i - 0.5) * pitch + shift).point
        const b = path.at((i + 0.5) * pitch + shift).point
        // The middle of the piece lies on the path itself, its ends would otherwise cut the corners
        const middle = list.length > 1 ? [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] as const : path.at(i * pitch + shift).point
        place.makeRotationX(-Math.atan2(b[1] - a[1], b[0] - a[0])).setPosition(x, middle[1], middle[0])
        meshes[i % list.length]!.setMatrixAt(Math.floor(i / list.length), place)
      }
      for (const m of meshes) m.instanceMatrix.needsUpdate = true
    }
  }

  // ---------------------------------------------------------- bottom end
  add('cylinder-block', shapes.block, 'castAluminium', 'block')
  inside('cylinder-block', shapes.blockInside, 'castAluminium')
  const crank = at(0, 0, 0)
  add('crankshaft', shapes.crankshaft, 'forgedSteel', 'crank', crank)
  add('crank-sender-wheel', shapes.senderWheel, 'rodSteel', 'sprockets', crank, false)
  add('crank-sender-screws', shapes.senderScrews, 'boltSteel', 'bolts', crank, false)
  L.mainX.forEach((x, i) => {
    add(`main-cap-${i + 1}`, shapes.mainCap, 'castIron', 'main-caps', root, false).position.x = x
    add(`main-cap-bolts-${i + 1}`, shapes.mainCapBolts, 'boltSteel', 'bolts', root, false).position.x = x
    add(`main-shells-${i + 1}`, shapes.mainShells, 'bearingMetal', 'shells', root, false).position.x = x
  })
  add('thrust-washers', shapes.thrustWashers, 'bearingMetal', 'shells', root, false).position.x = L.mainX[2]!
  const sets = L.cylinders.map((c) => {
    const rodGroup = at(L.cylinderX(c), 0, 0)
    const pistonGroup = at(L.cylinderX(c), 0, 0)
    add(`rod-${c}`, shapes.rod, 'rodSteel', 'rods', rodGroup)
    add(`rod-cap-${c}`, shapes.rodCap, 'rodSteel', 'rod-caps', rodGroup)
    add(`rod-bolts-${c}`, shapes.rodBolts, 'boltSteel', 'bolts', rodGroup)
    add(`rod-shells-${c}`, shapes.rodShells, 'bearingMetal', 'shells', rodGroup)
    add(`piston-${c}`, shapes.piston, 'pistonAluminium', 'pistons', pistonGroup)
    add(`piston-pin-${c}`, shapes.pin, 'polishedSteel', 'pins', pistonGroup)
    add(`pin-clips-${c}`, shapes.clips, 'boltSteel', 'bolts', pistonGroup)
    for (const [name, ring] of Object.entries({ top: shapes.ringTop, second: shapes.ringSecond, oil: shapes.ringOil })) add(`ring-${name}-${c}`, ring, 'castIron', 'rings', pistonGroup, false)
    return { rodGroup, pistonGroup, offset: crankThrowOffset(c) }
  })
  add('flywheel', shapes.flywheel, 'forgedSteel', 'flywheel', crank)
  add('flywheel-bolts', shapes.flywheelBolts, 'boltSteel', 'bolts', crank, false)
  add('crank-seal-flange', shapes.rearFlange, 'castAluminium', 'covers', root, false)
  add('crank-seal-flange-bolts', shapes.rearFlangeBolts, 'boltSteel', 'bolts', root, false)
  add('front-flange', shapes.frontFlange, 'castAluminium', 'timing-cover')
  add('front-crank-seal', shapes.frontSeal, 'rubber', 'rubber', root, false)
  add('front-flange-bolts', shapes.frontFlangeBolts, 'boltSteel', 'bolts', root, false)
  add('sump', shapes.sump, 'castAluminium', 'sump')
  add('sump-baffle', shapes.baffle, 'rodSteel', 'small-parts', root, false)
  add('sump-bolts', shapes.sumpBolts, 'boltSteel', 'bolts', root, false)
  add('drain-plug', shapes.drainPlug, 'boltSteel', 'bolts')
  add('sensor-g266', shapes.g266, 'blackPlastic', 'plastic')

  // ---------------------------------------------------------- oil pump
  const drive = at(0, O.axis[1], O.axis[0])
  const idle = at(0, O.axis[1], O.axis[0] + 2 * gears.pitch)
  add('oil-pump-housing', shapes.oilPumpHousing, 'castAluminium', 'oil-pump', root, false)
  add('oil-pump-cover', shapes.oilPumpCover, 'castAluminium', 'covers', root, false)
  add('oil-pump-bolts', shapes.oilPumpBolts, 'boltSteel', 'bolts', root, false)
  add('oil-pump-cover-bolts', shapes.oilPumpCoverBolts, 'boltSteel', 'bolts', root, false)
  add('oil-pump-pickup', shapes.oilPumpPickup, 'castAluminium', 'covers', root, false)
  add('oil-pump-drive-gear', shapes.oilPumpDriveGear, 'polishedSteel', 'inner-rotor', drive, false)
  add('oil-pump-idle-gear', shapes.oilPumpIdleGear, 'rodSteel', 'outer-rotor', idle, false)
  add('crank-sprocket', shapes.crankSprocket, 'chainSteel', 'sprockets', crank, false)
  add('oil-pump-sprocket', shapes.oilPumpSprocket, 'chainSteel', 'sprockets', drive, false)
  add('oil-pump-sprocket-bolt', shapes.oilPumpSprocketBolt, 'boltSteel', 'bolts', drive, false)
  add('oil-pump-chain-tensioner', shapes.chainTensioner, 'railPlastic', 'rails', root, false)
  add('oil-pump-tensioner-bolt', shapes.chainTensionerBolt, 'boltSteel', 'bolts', root, false)
  const moveChain = running('oil-pump-chain', [shapes.chainInnerLink, shapes.chainOuterLink], O.links, 'chainSteel', 'chain')
  add('oil-filter-bracket', shapes.filterBracket, 'castAluminium', 'covers')
  add('oil-filter-bracket-bolts', shapes.filterBracketBolts, 'boltSteel', 'bolts', root, false)
  add('oil-cooler', shapes.oilCooler, 'polishedSteel', 'oil-cooler')
  add('oil-filter', shapes.oilFilter, 'blackPlastic', 'plastic')
  add('oil-filter-paper', shapes.oilFilterPaper, 'filterPaper', 'paper', root, false)
  add('oil-pressure-switch-f1', shapes.f1, 'blackPlastic', 'plastic')

  // ---------------------------------------------------------- top end
  add('head-gasket', shapes.headGasket, 'gasketSteel', 'gaskets')
  add('cylinder-head', shapes.head, 'castAluminium', 'head')
  inside('cylinder-head', shapes.headInside, 'castAluminium')
  inside('cylinder-head', shapes.headCylinder, 'castAluminium', L.cylinders.filter((c) => hand(c) > 0).map((c) => L.cylinderX(c)))
  inside('cylinder-head', shapes.headCylinderMirrored, 'castAluminium', L.cylinders.filter((c) => hand(c) < 0).map((c) => L.cylinderX(c)))
  add('head-bolts', shapes.headBolts, 'boltSteel', 'bolts', root, false)
  add('camshaft-frame', shapes.camFrame, 'castAluminium', 'cam-housing')
  add('camshaft-frame-nuts', shapes.camFrameNuts, 'boltSteel', 'bolts', root, false)
  add('camshaft-seal', shapes.camSeal, 'rubber', 'rubber', root, false)
  add('head-cover', shapes.cover, 'blackPlastic', 'engine-cover')
  add('head-cover-gasket', shapes.coverGasket, 'rubber', 'gaskets', root, false)
  add('head-cover-bolts', shapes.coverBolts, 'boltSteel', 'bolts', root, false)
  add('oil-filler-cap', shapes.fillerCap, 'blackPlastic', 'plastic')
  const cam = at(0, top.camY, top.camZ)
  add('camshaft', shapes.camshaft, 'forgedSteel', 'camshafts', cam)
  const train = [top.intake, top.exhaust].flatMap((v) =>
    L.cylinders.map((c) => {
      const x = valveX(c, v)
      const fixed = at(x, v.faceY, top.valveZ)
      const moving = at(0, 0, 0, fixed)
      add(`${v.name}-valve-${c}`, shapes[`${v.name}Valve`], 'valveSteel', 'valves', moving, false)
      add(`${v.name}-retainer-${c}`, shapes[`${v.name}Retainer`], 'polishedSteel', 'retainers', moving, false)
      const spring = add(`${v.name}-spring-${c}`, shapes.spring, 'springSteel', 'springs', fixed, false)
      spring.position.y = springOffset
      add(`${v.name}-stem-seal-${c}`, shapes[`${v.name}StemSeal`], 'rubber', 'rubber', fixed, false)
      add(`${v.name}-lifter-${c}`, shapes.lifter, 'polishedSteel', 'pins', root, false).position.set(x, 0, v.drive.pivot[0])
      const finger = at(x, v.drive.pivot[1], v.drive.pivot[0])
      add(`${v.name}-follower-${c}`, shapes.finger, 'rodSteel', 'followers', finger, false).position.set(0, -v.drive.pivot[1], -v.drive.pivot[0])
      return { v, moving, spring, finger, room: springRoom(v), peak: firingAngle(c, L.firingOrder) + 360 + v.peak }
    }),
  )

  // ---------------------------------------------------------- belt drive
  const pump = at(0, T.pump.centre[1], T.pump.centre[0])
  const phase = (w: { centre: P; radius: number }, teeth: number) => beltPhase(T.path, w.centre, teeth, T.pitch, w.radius)
  add('camshaft-pulley', shapes.camPulley, 'chainSteel', 'pulleys', cam).rotation.x = phase(T.cam, dim('cam-teeth'))
  add('camshaft-pulley-bolt', shapes.camPulleyBolt, 'boltSteel', 'bolts', cam, false)
  add('crank-belt-pulley', shapes.crankToothed, 'chainSteel', 'sprockets', crank).rotation.x = phase(T.crank, dim('crank-teeth'))
  add('crank-pulley-bolt', shapes.crankBolt, 'boltSteel', 'bolts', crank, false)
  add('crank-pulley', shapes.crankPulley, 'chainSteel', 'pulleys', crank).rotation.x = phase(T.crank, dim('crank-teeth'))
  add('crank-pulley-bolts', shapes.crankPulleyBolts, 'boltSteel', 'bolts', crank, false).rotation.x = phase(T.crank, dim('crank-teeth'))
  const moveBelt = running('toothed-belt', [shapes.beltTooth], T.teeth, 'rubber', 'rubber')
  add('belt-tensioner', shapes.tensioner, 'rodSteel', 'small-parts')
  const tensionRoller = at(0, T.tensioner.centre[1], T.tensioner.centre[0])
  add('belt-tensioner-roller', shapes.tensionerRoller, 'polishedSteel', 'pulleys', tensionRoller)
  add('belt-tensioner-nut', shapes.tensionerNut, 'boltSteel', 'bolts', root, false)
  add('coolant-pump', shapes.coolantPump, 'castAluminium', 'coolant-pump')
  add('coolant-pump-wheel', shapes.pumpWheel, 'chainSteel', 'pulleys', pump).rotation.x = phase(T.pump, dim('pump-wheel-teeth'))
  add('coolant-pump-impeller', shapes.impeller, 'polishedSteel', 'pins', pump, false)
  add('coolant-pump-bolts', shapes.coolantPumpBolts, 'boltSteel', 'bolts', root, false)
  add('belt-guard-rear', shapes.guardRear, 'blackPlastic', 'plastic')
  add('belt-guard-rear-bolts', shapes.guardRearBolts, 'boltSteel', 'bolts', root, false)
  add('belt-guard-upper', shapes.guardUpper, 'blackPlastic', 'timing-cover')
  add('belt-guard-middle', shapes.guardMiddle, 'blackPlastic', 'timing-cover')
  add('belt-guard-lower', shapes.guardLower, 'blackPlastic', 'timing-cover')
  add('belt-guard-bolts', shapes.guardBolts, 'boltSteel', 'bolts', root, false)
  add('engine-bracket', shapes.engineBracket, 'castAluminium', 'covers')
  add('engine-bracket-bolts', shapes.engineBracketBolts, 'boltSteel', 'bolts', root, false)

  // ---------------------------------------------------------- ancillaries
  const alternator = at(0, V.alternator.centre[1], V.alternator.centre[0])
  const alternatorShaft = at(0, 0, 0, alternator)
  const compressor = at(0, V.compressor.centre[1], V.compressor.centre[0])
  const compressorShaft = at(0, 0, 0, compressor)
  const ribbedRoller = at(0, V.roller.centre[1], V.roller.centre[0])
  add('ancillary-bracket', shapes.ancillaryBracket, 'castAluminium', 'covers')
  add('ancillary-bracket-bolts', shapes.ancillaryBracketBolts, 'boltSteel', 'bolts', root, false)
  add('alternator', shapes.alternator, 'castAluminium', 'alternator', alternator)
  add('alternator-rotor', shapes.alternatorRotor, 'polishedSteel', 'pulleys', alternatorShaft)
  add('alternator-bolts', shapes.alternatorBolts, 'boltSteel', 'bolts', root, false)
  add('compressor', shapes.compressor, 'castAluminium', 'alternator', compressor)
  add('compressor-pulley', shapes.compressorPulley, 'chainSteel', 'pulleys', compressorShaft)
  add('compressor-bolts', shapes.compressorBolts, 'boltSteel', 'bolts', root, false)
  add('ribbed-belt', shapes.ribbedBelt, 'rubber', 'rubber')
  add('ribbed-belt-tensioner', shapes.ribbedTensioner, 'castAluminium', 'covers')
  add('ribbed-belt-roller', shapes.ribbedTensionerRoller, 'blackPlastic', 'plastic', ribbedRoller)
  add('ribbed-belt-tensioner-bolt', shapes.ribbedTensionerBolt, 'boltSteel', 'bolts', root, false)

  // ---------------------------------------------------------- cooling
  const disc = add('thermostat', shapes.thermostatValve, 'brass', 'brass', root, false)
  add('thermostat-frame', shapes.thermostatFrame, 'polishedSteel', 'pins', root, false)
  const springFoot = thermostat.seat - 29.3
  const coil = at(thermostat.x, thermostat.y, springFoot)
  add('thermostat-spring', shapes.thermostatSpring, 'springSteel', 'springs', coil, false)
  add('thermostat-cover', shapes.thermostatCover, 'blackPlastic', 'plastic')
  add('thermostat-cover-bolts', shapes.thermostatBolts, 'boltSteel', 'bolts', root, false)
  add('coolant-connection', shapes.connection, 'blackPlastic', 'distribution')
  add('coolant-connection-bolts', shapes.connectionBolts, 'boltSteel', 'bolts', root, false)
  add('coolant-pipe', shapes.steelPipe, 'polishedSteel', 'oil-cooler')
  add('oil-cooler-hoses', shapes.coolerHoses, 'rubber', 'rubber')

  // ---------------------------------------------------------- intake and fuel
  add('intake-manifold-lower', shapes.lowerManifold, 'castAluminium', 'intake-lower')
  add('intake-manifold-bolts', shapes.manifoldBolts, 'boltSteel', 'bolts', root, false)
  add('intake-manifold-upper', shapes.upperManifold, 'blackPlastic', 'intake-upper')
  add('intake-manifold-screws', shapes.upperManifoldScrews, 'boltSteel', 'bolts', root, false)
  const flaps = at(0, flapShaft.y, flapShaft.z)
  add('change-over-flaps', shapes.flaps, 'rodSteel', 'flaps', flaps, false)
  add('change-over-vacuum-unit', shapes.vacuumUnit, 'gasketSteel', 'small-parts')
  add('change-over-valve-n156', shapes.n156, 'blackPlastic', 'plastic')
  add('sensor-g71-g42', shapes.g71, 'blackPlastic', 'plastic')
  add('throttle-unit-j338', shapes.throttleBody, 'castAluminium', 'throttle')
  add('throttle-bolts', shapes.throttleBolts, 'boltSteel', 'bolts', root, false)
  const plate = at(U.x, plenum.y, plenum.z)
  add('throttle-plate', shapes.throttlePlate, 'brass', 'brass', plate, false)
  add('intake-hose', shapes.intakeHose, 'rubber', 'intake-upper')
  add('breather-hose', shapes.breatherHose, 'rubber', 'rubber')
  add('fuel-rail', shapes.fuelRail, 'castAluminium', 'fuel-rail')
  add('fuel-rail-bolts', shapes.fuelRailBolts, 'boltSteel', 'bolts', root, false)
  add('fuel-feed', shapes.fuelFeed, 'rubber', 'rubber')

  // ---------------------------------------------------------- exhaust
  add('exhaust-manifold', shapes.exhaustManifold, 'castIron', 'exhaust')
  add('exhaust-manifold-nuts', shapes.manifoldNuts, 'copper', 'small-parts', root, false)
  add('heat-shield', shapes.heatShield, 'gasketSteel', 'small-parts')
  add('heat-shield-bolts', shapes.heatShieldBolts, 'boltSteel', 'bolts', root, false)
  add('front-pipe', shapes.frontPipe, 'exhaustSteel', 'catalyst')
  add('catalyst-core', shapes.catalystCore, 'ceramic', 'ceramic', root, false)
  add('front-pipe-nuts', shapes.frontPipeNuts, 'boltSteel', 'bolts', root, false)
  add('lambda-probe-g39', shapes.g39, 'polishedSteel', 'small-parts')
  add('lambda-probe-g130', shapes.g130, 'polishedSteel', 'small-parts')
  add('air-pump-v101', shapes.airPump, 'blackPlastic', 'plastic')
  add('air-pump-bolts', shapes.airPumpBolts, 'boltSteel', 'bolts', root, false)
  add('air-hose', shapes.airHose, 'rubber', 'rubber')
  add('air-valve', shapes.combiValve, 'castAluminium', 'egr')
  add('air-valve-bolts', shapes.combiValveBolts, 'boltSteel', 'bolts', root, false)

  // ---------------------------------------------------------- ignition and senders
  const leads = [shapes.lead1, shapes.lead2, shapes.lead3, shapes.lead4]
  for (const c of L.cylinders) {
    const x = L.cylinderX(c)
    const plugX = x - hand(c) * 12
    add(`injector-${c}`, shapes.injector, 'brass', 'injectors', root, false).position.x = intakeX[c - 1]!
    add(`spark-plug-${c}`, shapes.sparkPlug, 'polishedSteel', 'plugs', root, false).position.x = plugX
    add(`spark-plug-insulator-${c}`, shapes.sparkPlugCeramic, 'ceramic', 'ceramic', root, false).position.x = plugX
    add(`ignition-lead-${c}`, leads[c - 1]!, 'rubber', 'plastic')
  }
  add('ignition-transformer-n152', shapes.coil, 'blackPlastic', 'plastic')
  add('ignition-transformer-bolts', shapes.coilBolts, 'boltSteel', 'bolts', root, false)
  add('sensor-g28', shapes.g28, 'blackPlastic', 'plastic')
  add('sensor-g40', shapes.g40, 'blackPlastic', 'plastic')
  add('sensor-g61', shapes.g61, 'blackPlastic', 'plastic')
  add('sensor-g62', shapes.g62, 'blackPlastic', 'plastic')

  // ---------------------------------------------------------- motion
  const ratios = { pump: dim('crank-teeth') / dim('pump-wheel-teeth'), tensioner: T.crank.radius / T.tensioner.radius, alternator: V.crank.radius / V.alternator.radius, compressor: V.crank.radius / V.compressor.radius, roller: V.crank.radius / V.roller.radius }
  const pose = (degrees: number, state: Partial<EngineState> = {}, turns = 0) => {
    const { thermostats: [open] = [0, 0], throttle = 0, flaps: long = 0 } = state
    const total = degrees + turns * 720
    crank.rotation.x = degrees * RAD
    for (const { rodGroup, pistonGroup, offset } of sets) {
      const own = degrees + offset
      rodGroup.position.y = L.crankRadius * Math.cos(own * RAD)
      rodGroup.position.z = L.crankRadius * Math.sin(own * RAD)
      rodGroup.rotation.x = -rodLean(own, L.crankRadius, L.rodLength)
      pistonGroup.position.y = pinHeight(own, L.crankRadius, L.rodLength)
    }
    cam.rotation.x = camAngle(degrees) * RAD
    for (const { v, moving, spring, finger, room, peak } of train) {
      const lift = valveLift(degrees - peak, v.drive)
      moving.position.y = -lift
      spring.scale.y = (room - lift) / room
      finger.rotation.x = fingerAngle(lift, v.drive)
    }

    // Belt and chain repeat after one tooth or two links, so small numbers are enough
    moveBelt(T.path, T.pitch, T.x, ((total / 360) * dim('crank-teeth') * T.pitch) % T.path.length)
    moveChain(O.path, O.pitch, O.x, ((total / 360) * dim('pump-drive-teeth') * O.pitch + O.pitch / 2) % (2 * O.pitch))
    pump.rotation.x = total * ratios.pump * RAD
    tensionRoller.rotation.x = -total * ratios.tensioner * RAD
    alternatorShaft.rotation.x = total * ratios.alternator * RAD
    compressorShaft.rotation.x = total * ratios.compressor * RAD
    ribbedRoller.rotation.x = -total * ratios.roller * RAD

    // The second gear of the oil pump always has a gap where the first has a tooth
    drive.rotation.x = total * O.ratio * RAD
    idle.rotation.x = -drive.rotation.x + Math.PI / gears.teeth

    const lift = open * 7
    disc.position.z = -lift
    coil.scale.z = (26.2 - lift) / 26.2
    plate.rotation.z = -throttle * 86 * RAD
    flaps.rotation.x = (1 - long) * 88 * RAD
  }
  pose(0)

  // Parts that lie inside the closed engine
  const inner = /^(piston|pin-clips|ring-|rod-|crankshaft$|crank-(sender|sprocket)|main-|thrust|head-bolts|(intake|exhaust)-(valve|retainer|spring|stem-seal|lifter|follower)|camshaft$|camshaft-frame-nuts|oil-pump|oil-filter-paper|sump-baffle|thermostat(-frame|-spring)?$|catalyst-core|throttle-plate|change-over-flaps|spark-plug|toothed-belt|belt-tensioner|camshaft-pulley|crank-belt-pulley|crank-pulley-bolt$|coolant-pump-(wheel|impeller))/
  for (const p of parts) if (inner.test(p.id)) p.hidden = [p.mesh, ...(p.more ?? [])]
  const solid = /^(flywheel|crank-pulley|ribbed-belt|alternator-rotor|compressor-pulley|injector|spark-plug|fuel-(rail|feed)|sensor-g(28|40|61|62)|ignition-lead)/
  const glass = /^(oil-pump-(housing|cover|bolts|cover-bolts)|main-cap-bolts|head-bolts|catalyst-core|oil-filter-paper)/
  for (const p of parts) p.solid = solid.test(p.id) || (inner.test(p.id) && !glass.test(p.id))
  // Moving parts inside cast no shadow, so a running engine needs no new shadows
  for (const m of parts.flatMap((p) => p.hidden ?? [])) m.castShadow = false

  root.updateMatrixWorld(true)
  return { root, parts, props: [], pose, maxAdvance: 0 }
}
