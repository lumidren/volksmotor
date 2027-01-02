import { Group, InstancedMesh, Matrix4, type Object3D } from 'three'
import { camAngle } from '../../../core/kinematics'
import { material } from '../../../core/materials'
import type { EngineState } from '../../../core/model'
import type { AddPart } from './index'
import { layout as L, pumpCam, tappetHeight, top } from './layout'
import { belt, oilPump as P, rotors as R } from './outerLayout'
import type { Shapes } from './shapes'
import { places } from './places'

const RAD = Math.PI / 180

/** Everything around the basic engine. Returns the function that moves it. */
export function addOutside(shapes: Shapes, add: AddPart, root: Object3D, crank: Object3D) {
  const at = (x: number, y: number, z: number, parent: Object3D = root) => {
    const g = new Group()
    g.position.set(x, y, z)
    parent.add(g)
    return g
  }

  // ---------------------------------------------------------- lower end
  add('flywheel', shapes.flywheel, 'forgedSteel', 'flywheel', crank)
  add('flywheel-bolts', shapes.flywheelBolts, 'boltSteel', 'bolts', crank, false)
  add('crank-seal-flange', shapes.sealFlange, 'castAluminium', 'covers', root, false)
  add('sump', shapes.sump, 'castAluminium', 'sump')
  add('sump-bolts', shapes.sumpBolts, 'boltSteel', 'bolts', root, false)
  add('drain-plug', shapes.drainPlug, 'boltSteel', 'bolts')

  const pumpAxis = at(0, P.axis[1], P.axis[0])
  const pumpShaft = new Group()
  const outerRotor = new Group()
  const ring = new Group()
  pumpAxis.add(pumpShaft, outerRotor, ring)
  add('oil-pump-housing', shapes.oilPumpHousing, 'castAluminium', 'oil-pump', root, false)
  add('oil-pump-cover', shapes.oilPumpCover, 'castAluminium', 'covers', root, false)
  add('oil-pump-bolts', shapes.oilPumpBolts, 'boltSteel', 'bolts', root, false)
  add('oil-pump-pickup', shapes.oilPumpPickup, 'castAluminium', 'covers', root, false)
  add('oil-pump-inner-rotor', shapes.oilPumpInnerRotor, 'polishedSteel', 'inner-rotor', pumpShaft, false)
  add('oil-pump-outer-rotor', shapes.oilPumpOuterRotor, 'rodSteel', 'outer-rotor', outerRotor, false)
  add('oil-pump-control-ring', shapes.oilPumpRing, 'forgedSteel', 'control-ring', ring, false)
  const controlSpring = add('oil-pump-control-spring', shapes.oilPumpSpring, 'springSteel', 'springs', at(0, 0, places.springFoot), false)
  controlSpring.position.z = -places.springFoot
  add('oil-pump-sprocket', shapes.oilPumpSprocket, 'chainSteel', 'sprockets', pumpShaft, false)
  add('oil-pump-sprocket-bolt', shapes.oilPumpSprocketBolt, 'boltSteel', 'bolts', pumpShaft, false)
  add('oil-pump-chain-tensioner', shapes.oilPumpTensioner, 'railPlastic', 'rails', root, false)
  add('oil-pump-tensioner-spring', shapes.oilPumpTensionerSpring, 'springSteel', 'springs', root, false)
  const pumpLinks = [shapes.oilPumpInnerLink, shapes.oilPumpOuterLink].map((shape) => {
    const mesh = new InstancedMesh(shape, material('chainSteel'), P.links / 2)
    mesh.name = 'oil-pump-chain'
    mesh.frustumCulled = false
    root.add(mesh)
    return mesh
  })

  // ---------------------------------------------------------- pulley end
  add('timing-cover', shapes.timingCover, 'castAluminium', 'timing-cover')
  add('timing-cover-gasket', shapes.timingCoverGasket, 'rubber', 'gaskets', root, false)
  add('timing-cover-bolts', shapes.timingCoverBolts, 'boltSteel', 'bolts', root, false)
  add('oil-filler-cap', shapes.fillerCap, 'blackPlastic', 'plastic')
  add('oil-filter', shapes.oilFilter, 'filterPaper', 'paper', root, false)
  add('oil-filter-cap', shapes.oilFilterCap, 'blackPlastic', 'plastic')
  add('crank-seal', shapes.crankSeal, 'rubber', 'rubber', root, false)
  add('crank-pulley-bush', shapes.crankBush, 'polishedSteel', 'pins', crank, false)
  add('crank-pulley', shapes.crankPulley, 'chainSteel', 'pulleys', crank)
  add('crank-pulley-bolt', shapes.crankBolt, 'boltSteel', 'bolts', crank)
  const alternator = at(0, belt.alternator.centre[1], belt.alternator.centre[0])
  const alternatorShaft = new Group()
  alternator.add(alternatorShaft)
  add('alternator', shapes.alternator, 'castAluminium', 'alternator', alternator)
  add('alternator-rotor', shapes.alternatorRotor, 'polishedSteel', 'pulleys', alternatorShaft)
  add('alternator-bracket', shapes.alternatorBracket, 'castAluminium', 'covers')
  add('alternator-bolts', shapes.alternatorBolts, 'boltSteel', 'bolts', root, false)
  add('wiring-front', shapes.wiringFront, 'rubber', 'rubber')
  add('dipstick-tube', shapes.dipstickTube, 'boltSteel', 'small-parts')
  add('dipstick', shapes.dipstick, 'orangePlastic', 'plastic')
  add('belt', shapes.belt, 'rubber', 'rubber')
  add('belt-tensioner', shapes.beltTensionerArm, 'castAluminium', 'covers')
  add('belt-tensioner-bolt', shapes.beltTensionerBolt, 'boltSteel', 'bolts', root, false)
  const roller = at(0, belt.roller.centre[1], belt.roller.centre[0])
  add('belt-tensioner-roller', shapes.beltTensionerRoller, 'blackPlastic', 'plastic', roller)

  // ---------------------------------------------------------- cooling
  const pump = at(0, belt.coolant.centre[1], belt.coolant.centre[0])
  add('coolant-pump', shapes.coolantPump, 'castAluminium', 'coolant-pump')
  add('coolant-pump-bolts', shapes.coolantPumpBolts, 'boltSteel', 'bolts', root, false)
  add('coolant-pump-impeller', shapes.impeller, 'polishedSteel', 'pins', pump, false)
  add('coolant-pump-pulley', shapes.coolantPulley, 'chainSteel', 'pulleys', pump)
  add('coolant-pump-pulley-bolts', shapes.coolantPulleyBolts, 'boltSteel', 'bolts', pump, false)
  add('coolant-distribution-housing', shapes.distribution, 'blackPlastic', 'distribution')
  add('coolant-distribution-bolts', shapes.distributionBolts, 'boltSteel', 'bolts', root, false)
  add('thermostat-covers', shapes.thermostatCovers, 'blackPlastic', 'plastic')
  const thermostats = ([['1', shapes.thermostatOne, shapes.thermostatOneSpring, places.thermostats.one], ['2', shapes.thermostatTwo, shapes.thermostatTwoSpring, places.thermostats.two]] as const).map(
    ([n, valve, spring, place]) => {
      const disc = add(`thermostat-${n}`, valve, 'brass', 'brass', root, false)
      const coil = at(place.at, 0, 0)
      const mesh = add(`thermostat-${n}-spring`, spring, 'springSteel', 'springs', coil, false)
      mesh.position.x = -place.at
      return { disc, coil, place }
    },
  )
  add('coolant-pipe', shapes.pumpPipe, 'blackPlastic', 'plastic')
  add('coolant-hoses', shapes.hoses, 'rubber', 'rubber')
  add('oil-cooler', shapes.oilCooler, 'polishedSteel', 'oil-cooler')
  add('oil-cooler-pipes', shapes.oilCoolerPipes, 'polishedSteel', 'oil-cooler')

  // ---------------------------------------------------------- intake
  add('intake-manifold-lower', shapes.lowerManifold, 'castAluminium', 'intake-lower')
  const flaps = at(0, places.flapShaft.y, places.flapShaft.z)
  add('intake-flaps', shapes.flaps, 'rodSteel', 'flaps', flaps, false)
  add('flap-vacuum-unit', shapes.vacuumUnit, 'gasketSteel', 'small-parts')
  add('sensor-g336', shapes.g336, 'blackPlastic', 'plastic')
  add('intake-manifold-upper', shapes.upperManifold, 'blackPlastic', 'intake-upper')
  add('intake-manifold-bolts', shapes.manifoldBolts, 'boltSteel', 'bolts', root, false)
  add('intake-manifold-screws', shapes.upperManifoldScrews, 'boltSteel', 'bolts', root, false)
  add('flap-valve-n316', shapes.n316, 'blackPlastic', 'plastic')
  add('sensor-g71-g42', shapes.g71, 'blackPlastic', 'plastic')
  add('throttle-unit-j338', shapes.throttleBody, 'castAluminium', 'throttle')
  add('throttle-bolts', shapes.throttleBolts, 'boltSteel', 'bolts', root, false)
  const plate = at(places.throttleShaft.x, places.throttleShaft.y, places.throttleShaft.z)
  add('throttle-plate', shapes.throttlePlate, 'brass', 'brass', plate, false)
  add('engine-cover', shapes.engineCover, 'coverPlastic', 'engine-cover')
  add('engine-cover-base', shapes.engineCoverBase, 'blackPlastic', 'plastic')
  add('engine-cover-mounts', shapes.coverMounts, 'rubber', 'rubber', root, false)
  add('air-filter', shapes.airFilter, 'filterPaper', 'paper', root, false)
  add('hot-air-regulator', shapes.hotAirRegulator, 'blackPlastic', 'plastic', root, false)
  add('sensor-g299', shapes.g299, 'blackPlastic', 'plastic', root, false)

  // ---------------------------------------------------------- fuel
  add('fuel-pump', shapes.fuelPump, 'castAluminium', 'fuel-pump')
  add('fuel-pump-screws', shapes.fuelPumpScrews, 'boltSteel', 'bolts', root, false)
  const tappet = at(pumpCam.x, top.camY, -top.camZ)
  add('fuel-pump-tappet', shapes.tappet, 'polishedSteel', 'pins', tappet, false)
  add('fuel-pump-plunger', shapes.plunger, 'valveSteel', 'valves', tappet, false)
  const plungerSpring = at(0, places.plungerSpringFoot, 0, tappet)
  add('fuel-pump-spring', shapes.plungerSpring, 'springSteel', 'springs', plungerSpring, false)
  add('fuel-pump-inlet-valve', shapes.fuelInletValve, 'brass', 'brass', root, false)
  add('fuel-pump-outlet-valve', shapes.fuelOutletValve, 'brass', 'brass', root, false)
  add('fuel-pump-valve-n276', shapes.n276, 'blackPlastic', 'plastic')
  add('sensor-g410', shapes.g410, 'blackPlastic', 'plastic')
  add('fuel-rail', shapes.fuelRail, 'castAluminium', 'fuel-rail')
  add('fuel-relief-valve', shapes.reliefValve, 'polishedSteel', 'pins')
  add('fuel-line', shapes.fuelLine, 'polishedSteel', 'oil-cooler')
  add('sensor-g247', shapes.g247, 'brass', 'small-parts')

  // ---------------------------------------------------------- exhaust
  add('exhaust-manifold', shapes.exhaustManifold, 'hotIron', 'exhaust')
  add('exhaust-manifold-nuts', shapes.manifoldNuts, 'copper', 'small-parts', root, false)
  add('catalyst', shapes.catalyst, 'exhaustSteel', 'catalyst')
  add('catalyst-core', shapes.catalystCore, 'ceramic', 'ceramic', root, false)
  add('catalyst-bolts', shapes.catalystBolts, 'boltSteel', 'bolts', root, false)
  add('lambda-probe-g39', shapes.g39, 'polishedSteel', 'small-parts')
  add('egr-valve-n18', shapes.egrValve, 'castAluminium', 'egr')
  add('egr-valve-plunger', shapes.egrPlunger, 'valveSteel', 'valves', root, false)
  add('egr-sensor-g212', shapes.g212, 'blackPlastic', 'plastic')
  add('egr-pipe', shapes.egrPipe, 'exhaustSteel', 'egr-pipe')

  // ---------------------------------------------------------- ignition, injectors and senders
  for (const c of L.cylinders) {
    const x = L.cylinderX(c)
    add(`injector-${c}`, shapes.injector, 'brass', 'injectors', root, false).position.x = x
    add(`spark-plug-${c}`, shapes.sparkPlug, 'polishedSteel', 'plugs', root, false).position.x = x
    add(`spark-plug-insulator-${c}`, shapes.sparkPlugCeramic, 'ceramic', 'ceramic', root, false).position.x = x
    add(`ignition-coil-${c}`, shapes.ignitionCoil, 'blackPlastic', 'plastic', root).position.x = x
  }
  add('sensor-g28', shapes.g28, 'blackPlastic', 'plastic', root, false)
  add('sensor-g40', shapes.g40, 'blackPlastic', 'plastic')
  add('sensor-g61', shapes.g61, 'blackPlastic', 'plastic')
  add('sensor-g62', shapes.g62, 'blackPlastic', 'plastic')

  // ---------------------------------------------------------- motion
  const place = new Matrix4()
  const ratios = { coolant: belt.crank.radius / belt.coolant.radius, alternator: belt.crank.radius / belt.alternator.radius, roller: belt.crank.radius / belt.roller.radius }
  const move = (degrees: number, state: Partial<EngineState>, turns: number) => {
    const { advance = 0, thermostats: open = [0, 0], oilControl = 0, throttle = 0, flaps: shut = 0 } = state
    const total = degrees + turns * 720

    // Oil pump: the outer rotor has one tooth more, so it turns slower
    const shaft = degrees * P.ratio
    pumpShaft.rotation.x = shaft * RAD + turns * 720 * P.ratio * RAD
    const at = places.ringPlace(oilControl)
    const tilt = Math.atan2(at.z, at.y)
    ring.position.set(0, at.y, at.z)
    ring.rotation.x = at.turn
    outerRotor.position.set(0, at.y, at.z)
    outerRotor.rotation.x = (pumpShaft.rotation.x * R.lobes + tilt) / (R.lobes + 1)
    controlSpring.parent!.scale.z = (places.springRoomAt(oilControl) - 1) / (places.springRoomAt(0) - 1)
    for (let i = 0; i < P.links; i++) {
      const moved = ((total / 360) * P.drive * 2 * Math.PI) % P.path.length
      const a = P.path.at(i * P.pitch + moved).point
      const b = P.path.at((i + 1) * P.pitch + moved).point
      place.makeRotationX(-Math.atan2(b[1] - a[1], b[0] - a[0])).setPosition(P.x, (a[1] + b[1]) / 2, (a[0] + b[0]) / 2)
      pumpLinks[i % 2]!.setMatrixAt(i >> 1, place)
    }
    for (const l of pumpLinks) l.instanceMatrix.needsUpdate = true

    // Belt drive
    pump.rotation.x = total * ratios.coolant * RAD
    alternatorShaft.rotation.x = total * ratios.alternator * RAD
    roller.rotation.x = -total * ratios.roller * RAD

    // Fuel pump: two strokes for each turn of the camshaft
    const height = tappetHeight(-camAngle(degrees, advance) * RAD)
    tappet.position.y = top.camY + height
    plungerSpring.scale.y = (places.plungerSpringRoom - (height - pumpCam.base)) / places.plungerSpringRoom

    thermostats.forEach(({ disc, coil, place: t }, i) => {
      const lift = open[i]! * 7
      disc.position.x = lift
      coil.position.x = t.at + lift
      coil.scale.x = (t.length - lift) / t.length
    })
    plate.rotation.z = -throttle * 86 * RAD
    flaps.rotation.x = -shut * 62 * RAD
  }
  return { move, chain: pumpLinks }
}
