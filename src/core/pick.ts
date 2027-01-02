import { DoubleSide, InstancedMesh, Matrix4, Ray, Raycaster, Vector2, type BufferGeometry, type Mesh, type PerspectiveCamera } from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import type { Cut } from './section'
import { meshesOf, type EngineModel, type EnginePart } from './model'

const caster = new Raycaster()
const local = new Ray()
const inverse = new Matrix4()
const own = new Matrix4()

/** Search tree of a shape. It is built when it is first needed. */
export const treeOf = (g: BufferGeometry): MeshBVH => (g.boundsTree ??= new MeshBVH(g, { indirect: true })) as MeshBVH

/**
 * Finds the part under a point of the picture. Points run from -1 to 1.
 * Nothing is found behind the things `around` the engine, such as a battery.
 */
export function pick(
  x: number, y: number, camera: PerspectiveCamera, model: Pick<EngineModel, 'parts'>, cut: Cut | null, glass: (part: EnginePart) => boolean, around: readonly Mesh[] = [],
): EnginePart | null {
  caster.setFromCamera(new Vector2(x, y), camera)
  const { ray } = caster
  // The plane takes away one end of the ray
  let near = 0
  let far = Infinity
  if (cut) {
    const removed = (ray.origin[cut.axis] - cut.at) * cut.side > 0
    const slope = ray.direction[cut.axis]
    const at = Math.abs(slope) < 1e-9 ? Infinity : (cut.at - ray.origin[cut.axis]) / slope
    if (removed) {
      if (at <= 0 || at === Infinity) return null
      near = at
    } else if (at > 0) far = at
  }
  // A see-through part is only chosen when nothing solid lies behind it
  const best = { solid: { d: Infinity, part: null as EnginePart | null }, glass: { d: Infinity, part: null as EnginePart | null } }
  for (const part of model.parts) {
    const into = glass(part) ? best.glass : best.solid
    for (const mesh of meshesOf(part)) {
      if (!mesh.visible) continue
      const g = mesh.geometry
      for (let i = 0; i < (mesh instanceof InstancedMesh ? mesh.count : 1); i++) {
        inverse.copy(mesh.matrixWorld)
        if (mesh instanceof InstancedMesh) {
          mesh.getMatrixAt(i, own)
          inverse.multiply(own)
        }
        local.copy(ray).applyMatrix4(inverse.invert())
        if (!local.intersectsBox(g.boundingBox!)) continue
        const hit = treeOf(g).raycastFirst(local, DoubleSide, near, Math.min(far, into.d))
        if (hit && hit.distance < into.d) {
          into.d = hit.distance
          into.part = part
        }
      }
    }
  }
  const found = best.solid.part ? best.solid : best.glass
  for (const mesh of around) {
    local.copy(ray).applyMatrix4(inverse.copy(mesh.matrixWorld).invert())
    if (treeOf(mesh.geometry).raycastFirst(local, DoubleSide, near, found.d)) return null
  }
  return found.part
}
