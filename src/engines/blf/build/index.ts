import { Group, Mesh, type BufferGeometry, type Object3D } from 'three'
import { rodLean, pinHeight } from '../../../core/kinematics'
import { material, type SurfaceName } from '../../../core/materials'
import type { EngineModel, EnginePart } from '../../../core/model'
import { floorY, layout as L, throwSign } from './layout'
import type { Shapes } from './shapes'

const RAD = Math.PI / 180

export { floorY }

/** Puts finished shapes together and moves them. */
export function assemble(shapes: Shapes): EngineModel {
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

  add('cylinder-block', shapes.block, 'castAluminium', 'block')
  const crank = add('crankshaft', shapes.crankshaft, 'forgedSteel', 'crank')

  L.mainX.forEach((x, i) => {
    add(`main-cap-${i + 1}`, shapes.mainCap, 'castIron', 'main-caps').position.x = x
    add(`main-cap-bolts-${i + 1}`, shapes.mainCapBolts, 'boltSteel', 'bolts').position.x = x
    add(`main-shells-${i + 1}`, shapes.mainShells, 'bearingMetal', 'shells').position.x = x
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
    for (const [name, ring] of Object.entries(rings)) add(`ring-${name}-${c}`, ring, 'castIron', 'rings', pistonGroup)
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

  const stand = new Mesh(shapes.stand, material('stand'))
  stand.castShadow = stand.receiveShadow = true
  root.add(stand)

  root.updateMatrixWorld(true)
  return { root, parts, props: [stand], pose }
}
