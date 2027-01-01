import { Group, InstancedMesh, Matrix4, Mesh, type BufferGeometry, type Object3D } from 'three'
import { camAngle, chainLinksMoved, firingAngle, rodLean, pinHeight } from '../../../core/kinematics'
import { material, type SurfaceName } from '../../../core/materials'
import type { EngineModel, EnginePart, EngineState } from '../../../core/model'
import { fingerAngle, valveLift } from '../../../core/valvetrain'
import { dim } from '../facts'
import { crankThrowOffset, floorY, layout as L, springOffset, springRoom, top } from './layout'
import { addOutside } from './outside'
import type { Shapes } from './shapes'
import { timing as T, toothPhase } from './timingLayout'

const RAD = Math.PI / 180

export { floorY }

export type AddPart = (id: string, geometry: BufferGeometry, surface: SurfaceName, cutGroup: string, parent?: Object3D, shadow?: boolean) => Mesh

/** Puts finished shapes together and moves them. */
export function assemble(shapes: Shapes): EngineModel {
  const root = new Group()
  const parts: EnginePart[] = []
  const add: AddPart = (id, geometry, surface, cutGroup, parent = root, shadow = true) => {
    const mesh = new Mesh(geometry, material(surface))
    mesh.name = id
    // Small parts inside the castings would cost a second drawing for a shadow nobody sees
    mesh.castShadow = shadow
    mesh.receiveShadow = true
    parent.add(mesh)
    parts.push({ id, mesh, surface, cutGroup })
    return mesh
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
  add('cylinder-block', shapes.block, 'castAluminium', 'block')
  inside('cylinder-block', shapes.blockInside, 'castAluminium')
  const crank = new Group()
  root.add(crank)
  add('crankshaft', shapes.crankshaft, 'forgedSteel', 'crank', crank)

  L.mainX.forEach((x, i) => {
    add(`main-cap-${i + 1}`, shapes.mainCap, 'castIron', 'main-caps', root, false).position.x = x
    add(`main-cap-bolts-${i + 1}`, shapes.mainCapBolts, 'boltSteel', 'bolts', root, false).position.x = x
    add(`main-shells-${i + 1}`, shapes.mainShells, 'bearingMetal', 'shells', root, false).position.x = x
  })

  const sets = L.cylinders.map((c) => {
    const rodGroup = new Group()
    const pistonGroup = new Group()
    root.add(rodGroup, pistonGroup)
    add(`rod-${c}`, shapes.rod, 'rodSteel', 'rods', rodGroup)
    add(`rod-cap-${c}`, shapes.rodCap, 'rodSteel', 'rod-caps', rodGroup)
    add(`rod-bolts-${c}`, shapes.rodBolts, 'boltSteel', 'bolts', rodGroup)
    add(`rod-shells-${c}`, shapes.rodShells, 'bearingMetal', 'shells', rodGroup)
    add(`piston-${c}`, shapes.piston, 'pistonAluminium', 'pistons', pistonGroup)
    add(`piston-pin-${c}`, shapes.pin, 'polishedSteel', 'pins', pistonGroup)
    add(`pin-clips-${c}`, shapes.clips, 'boltSteel', 'bolts', pistonGroup)
    const rings = { top: shapes.ringTop, second: shapes.ringSecond, oil: shapes.ringOil }
    for (const [name, ring] of Object.entries(rings)) add(`ring-${name}-${c}`, ring, 'castIron', 'rings', pistonGroup, false)
    rodGroup.position.x = pistonGroup.position.x = L.cylinderX(c)
    return { rodGroup, pistonGroup, offset: crankThrowOffset(c) }
  })

  // ---------------------------------------------------------- top end
  add('head-gasket', shapes.headGasket, 'gasketSteel', 'gaskets')
  add('cylinder-head', shapes.head, 'castAluminium', 'head')
  inside('cylinder-head', shapes.headInside, 'castAluminium')
  inside('cylinder-head', shapes.headCylinder, 'castAluminium', L.cylinders.slice(0, -1).map((c) => L.cylinderX(c)))
  inside('cylinder-head', shapes.headLastCylinder, 'castAluminium', [L.cylinderX(4)])
  add('head-bolts', shapes.headBolts, 'boltSteel', 'bolts', root, false)
  add('camshaft-housing', shapes.camHousing, 'castAluminium', 'cam-housing')
  add('camshaft-housing-bolts', shapes.camHousingBolts, 'boltSteel', 'bolts', root, false)
  add('inlet-camshaft-cover', shapes.camCap, 'blackPlastic', 'plastic').position.set(0, top.camY, -top.camZ)
  add('exhaust-camshaft-cover', shapes.camCap, 'blackPlastic', 'plastic').position.set(0, top.camY, top.camZ)
  add('cam-adjuster-valve', shapes.n205Valve, 'polishedSteel', 'pins')
  add('cam-adjuster-valve-coil', shapes.n205Coil, 'blackPlastic', 'plastic')

  const cams = { intake: new Group(), exhaust: new Group() }
  const train = [top.intake, top.exhaust].flatMap((v) => {
    const cam = cams[v.name]
    cam.position.set(0, top.camY, v.s * top.camZ)
    root.add(cam)
    return L.cylinders.flatMap((c) =>
      (['a', 'b'] as const).map((letter, i) => {
        const id = `${c}${letter}`
        const x = L.cylinderX(c) + (i * 2 - 1) * v.x
        const fixed = new Group()
        fixed.position.set(x, v.faceY, v.faceZ)
        fixed.rotation.x = v.s * top.tilt
        const moving = new Group()
        fixed.add(moving)
        add(`${v.name}-valve-${id}`, shapes[`${v.name}Valve`], 'valveSteel', 'valves', moving, false)
        add(`${v.name}-retainer-${id}`, shapes[`${v.name}Retainer`], 'polishedSteel', 'retainers', moving, false)
        const spring = add(`${v.name}-spring-${id}`, shapes[`${v.name}Spring`], 'springSteel', 'springs', fixed, false)
        spring.position.y = springOffset
        add(`${v.name}-lifter-${id}`, shapes[`${v.name}Lifter`], 'polishedSteel', 'pins', root, false).position.set(x, 0, v.drive.pivot[0])
        const finger = new Group()
        finger.position.set(x, v.drive.pivot[1], v.drive.pivot[0])
        add(`${v.name}-follower-${id}`, shapes[`${v.name}Finger`], 'rodSteel', 'followers', finger, false).position.set(0, -v.drive.pivot[1], -v.drive.pivot[0])
        root.add(fixed, finger)
        return { v, moving, spring, finger, room: springRoom(v), peak: firingAngle(c, L.firingOrder) + 360 + v.peak }
      }),
    )
  })
  add('inlet-camshaft', shapes.intakeCamshaft, 'forgedSteel', 'camshafts', cams.intake)
  add('exhaust-camshaft', shapes.exhaustCamshaft, 'forgedSteel', 'camshafts', cams.exhaust)

  // ---------------------------------------------------------- timing drive
  const phases = {
    crank: toothPhase([0, 0], T.crankRadius, T.crankTeeth),
    inlet: toothPhase(T.inlet, T.camRadius, T.camTeeth),
    exhaust: toothPhase(T.exhaust, T.camRadius, T.camTeeth),
  }
  add('crank-sprocket', shapes.crankSprocket, 'chainSteel', 'sprockets', crank).rotation.x = phases.crank
  add('exhaust-sprocket', shapes.exhaustSprocket, 'chainSteel', 'sprockets', cams.exhaust).rotation.x = phases.exhaust
  add('exhaust-sprocket-bolt', shapes.exhaustSprocketBolt, 'boltSteel', 'bolts', cams.exhaust)
  const adjuster = new Group()
  adjuster.position.copy(cams.intake.position)
  root.add(adjuster)
  add('cam-adjuster-housing', shapes.adjusterHousing, 'forgedSteel', 'adjuster-housing', adjuster).rotation.x = phases.inlet
  add('cam-adjuster-cover', shapes.adjusterCover, 'polishedSteel', 'adjuster-cover', adjuster).rotation.x = phases.inlet
  add('cam-adjuster-rotor', shapes.adjusterRotor, 'rodSteel', 'adjuster-rotor', cams.intake).rotation.x = phases.inlet
  add('cam-adjuster-bolt', shapes.adjusterBolt, 'boltSteel', 'bolts', cams.intake)
  add('tensioning-rail', shapes.tensionRail, 'railPlastic', 'rails')
  add('guide-rail', shapes.guideRail, 'railPlastic', 'rails')
  add('rail-pins', shapes.railPins, 'polishedSteel', 'pins')
  add('chain-tensioner', shapes.tensionerBody, 'castAluminium', 'tensioner')
  add('chain-tensioner-piston', shapes.tensionerPiston, 'polishedSteel', 'pins')
  add('chain-tensioner-bolts', shapes.tensionerBolts, 'boltSteel', 'bolts')

  const half = T.links / 2
  const linkMesh = (shape: BufferGeometry) => {
    const mesh = new InstancedMesh(shape, material('chainSteel'), half)
    mesh.castShadow = mesh.receiveShadow = true
    mesh.frustumCulled = false
    root.add(mesh)
    return mesh
  }
  const links = [linkMesh(shapes.innerLink), linkMesh(shapes.outerLink)] as const
  links[0].name = links[1].name = 'timing-chain'
  parts.push({ id: 'timing-chain', mesh: links[0], more: [links[1]], surface: 'chainSteel', cutGroup: 'chain' })

  const place = new Matrix4()
  const moveChain = (degrees: number) => {
    // Inner and outer links alternate, so the picture repeats every second link
    const moved = (chainLinksMoved(degrees, T.crankTeeth) % T.links) * T.pitch
    for (let i = 0; i < T.links; i++) {
      const a = T.path.at(i * T.pitch + moved).point
      const b = T.path.at((i + 1) * T.pitch + moved).point
      place.makeRotationX(-Math.atan2(b[1] - a[1], b[0] - a[0])).setPosition(top.chainX, (a[1] + b[1]) / 2, (a[0] + b[0]) / 2)
      links[(i % 2) as 0 | 1].setMatrixAt(i >> 1, place)
    }
    for (const l of links) l.instanceMatrix.needsUpdate = true
  }

  const outside = addOutside(shapes, add, root, crank)
  parts.push({ id: 'oil-pump-chain', mesh: outside.chain[0]!, more: [outside.chain[1]!], surface: 'chainSteel', cutGroup: 'chain' })

  const pose = (degrees: number, state: Partial<EngineState> = {}, turns = 0) => {
    const { advance = 0 } = state
    crank.rotation.x = degrees * RAD
    for (const { rodGroup, pistonGroup, offset } of sets) {
      const own = degrees + offset
      rodGroup.position.y = L.crankRadius * Math.cos(own * RAD)
      rodGroup.position.z = L.crankRadius * Math.sin(own * RAD)
      rodGroup.rotation.x = -rodLean(own, L.crankRadius, L.rodLength)
      pistonGroup.position.y = pinHeight(own, L.crankRadius, L.rodLength)
    }
    cams.intake.rotation.x = camAngle(degrees, advance) * RAD
    cams.exhaust.rotation.x = camAngle(degrees) * RAD
    adjuster.rotation.x = camAngle(degrees) * RAD
    for (const { v, moving, spring, finger, room, peak } of train) {
      const early = v.name === 'intake' ? advance * 2 : 0
      const lift = valveLift(degrees + early - peak, v.drive)
      moving.position.y = -lift
      spring.scale.y = (room - lift) / room
      finger.rotation.x = fingerAngle(lift, v.drive)
    }
    moveChain(degrees)
    outside.move(degrees, state, turns)
  }
  pose(0)

  // Parts that lie inside the closed engine
  const inner = /^(piston|pin-clips|ring|rod|crankshaft$|crank-sprocket|crank-pulley-bush|main-|head-bolts|(intake|exhaust)-(valve|retainer|spring|lifter|follower)|(inlet|exhaust)-camshaft$|exhaust-sprocket|cam-adjuster-(housing|cover|rotor|bolt)|tensioning-rail|guide-rail|rail-pins|chain-tensioner|timing-chain|oil-pump|oil-filter$|air-filter|hot-air|sensor-g299|thermostat-\d|catalyst-core|egr-valve-plunger|throttle-plate|intake-flaps|spark-plug|fuel-pump-(tappet|plunger|spring|inlet|outlet))/
  for (const p of parts) if (inner.test(p.id)) p.hidden = [p.mesh, ...(p.more ?? [])]
  const solid = /^(flywheel|crank-pulley|belt|alternator-rotor|coolant-pump-(pulley|impeller)|injector|spark-plug|fuel-(rail|line)|sensor-g(28|40|61|62)|cam-adjuster-valve|oil-filter-cap)/
  const glass = /^(oil-pump-(housing|cover|bolts)|main-cap-bolts|head-bolts|catalyst-core|air-filter|hot-air|sensor-g299)/
  for (const p of parts) p.solid = solid.test(p.id) || (inner.test(p.id) && !glass.test(p.id))
  // Moving parts inside cast no shadow, so a running engine needs no new shadows
  for (const m of parts.flatMap((p) => p.hidden ?? [])) m.castShadow = false

  root.updateMatrixWorld(true)
  return { root, parts, props: [], pose, maxAdvance: dim('adjuster-range-cam') }
}
