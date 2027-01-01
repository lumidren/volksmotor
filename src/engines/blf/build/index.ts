import { Group, Mesh, type BufferGeometry, type Object3D } from 'three'
import { rodLean, pinHeight } from '../../../core/kinematics'
import { material, type SurfaceName } from '../../../core/materials'
import type { EngineModel, EnginePart } from '../../../core/model'
import { box, trace } from '../../../core/geometry/outline'
import { combine, extrude } from '../../../core/geometry/solid'
import { buildBlock } from './block'
import { buildCrankshaft, throwSign } from './crankshaft'
import { layout as L } from './layout'
import { buildMainCap, buildMainCapBolts } from './mainCaps'
import { buildCirclips, buildPin, buildPiston, buildRings } from './piston'
import { buildMainShells, buildRod, buildRodBolts, buildRodCap, buildRodShells } from './rod'

const RAD = Math.PI / 180

/** Height of the studio floor. The crank needs room because the sump is not modelled yet. */
export const floorY = -112

export function buildBlf(): EngineModel {
  const root = new Group()
  const parts: EnginePart[] = []
  const add = (id: string, geometry: BufferGeometry, surface: SurfaceName, cutGroup: string, parent: Object3D = root) => {
    const mesh = new Mesh(geometry, material(surface))
    mesh.name = id
    mesh.castShadow = true
    mesh.receiveShadow = true
    parent.add(mesh)
    parts.push({ id, mesh, surface, cutGroup })
    return mesh
  }

  add('cylinder-block', buildBlock(), 'castAluminium', 'block')
  const crank = add('crankshaft', buildCrankshaft(), 'forgedSteel', 'crank')

  const cap = buildMainCap()
  const capBolts = buildMainCapBolts()
  const mainShells = buildMainShells()
  L.mainX.forEach((x, i) => {
    add(`main-cap-${i + 1}`, cap, 'castIron', 'main-caps').position.x = x
    add(`main-cap-bolts-${i + 1}`, capBolts, 'boltSteel', 'bolts').position.x = x
    add(`main-shells-${i + 1}`, mainShells, 'bearingMetal', 'shells').position.x = x
  })

  const rod = buildRod()
  const rodCap = buildRodCap()
  const rodBolts = buildRodBolts()
  const rodShells = buildRodShells()
  const piston = buildPiston()
  const pin = buildPin()
  const clips = buildCirclips()
  const rings = buildRings()
  const sets = L.cylinders.map((c) => {
    const rodGroup = new Group()
    const pistonGroup = new Group()
    root.add(rodGroup, pistonGroup)
    add(`rod-${c}`, rod, 'rodSteel', 'rods', rodGroup)
    add(`rod-cap-${c}`, rodCap, 'rodSteel', 'rod-caps', rodGroup)
    add(`rod-bolts-${c}`, rodBolts, 'boltSteel', 'bolts', rodGroup)
    add(`rod-shells-${c}`, rodShells, 'bearingMetal', 'shells', rodGroup)
    add(`piston-${c}`, piston, 'pistonAluminium', 'pistons', pistonGroup)
    add(`piston-pin-${c}`, pin, 'polishedSteel', 'pins', pistonGroup)
    add(`pin-clips-${c}`, clips, 'boltSteel', 'bolts', pistonGroup)
    ;['top', 'second', 'oil'].forEach((name, i) => add(`ring-${name}-${c}`, rings[i]!, 'castIron', 'rings', pistonGroup))
    rodGroup.position.x = pistonGroup.position.x = L.cylinderX(c)
    return { rodGroup, pistonGroup, offset: throwSign(c) > 0 ? 0 : 180 }
  })

  const pose = (degrees: number) => {
    crank.rotation.x = degrees * RAD
    for (const { rodGroup, pistonGroup, offset } of sets) {
      const own = degrees + offset
      rodGroup.position.y = L.crankRadius * Math.cos(own * RAD)
      rodGroup.position.z = L.crankRadius * Math.sin(own * RAD)
      rodGroup.rotation.x = -rodLean(own, L.crankRadius, L.rodLength)
      pistonGroup.position.y = pinHeight(own, L.crankRadius, L.rodLength)
    }
  }
  pose(0)

  // Two plain blocks carry the engine until it has a sump to stand on
  const sump = new Group()
  const foot = extrude(trace(box(-12, 12, -112, 112, 3), [-20, 20, -120, 120]), 'y', floorY, -62.05, { chamferEnd: 1 })
  const feet = new Mesh(combine([foot.clone().translate(-170, 0, 0), foot.clone().translate(170, 0, 0)]), material('stand'))
  feet.castShadow = feet.receiveShadow = true
  sump.add(feet)
  root.add(sump)

  root.updateMatrixWorld(true)
  return { root, parts, props: [feet], pose }
}
