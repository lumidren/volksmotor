import { InstancedMesh, type BufferGeometry, type Material, type Mesh, type Object3D } from 'three'
import type { EngineModel } from './model'

/** Layer of parts that are drawn by their group. The camera does not see it, outlines and clicks still find the parts. */
const ASIDE = 2

/**
 * Draws all parts of the same shape in one go. A six-cylinder engine has twelve
 * equal valves, springs and fingers on each side. Each drawing command costs
 * time of its own, so this matters more than the number of triangles.
 */
export class Batches {
  private readonly groups: { members: Mesh[]; proxy: InstancedMesh }[] = []

  constructor(
    root: Object3D,
    private readonly model: EngineModel,
  ) {
    const same = new Map<BufferGeometry, Mesh[]>()
    for (const { mesh } of model.parts) if (!(mesh instanceof InstancedMesh)) same.set(mesh.geometry, [...(same.get(mesh.geometry) ?? []), mesh])
    for (const members of same.values()) {
      const first = members[0]!
      if (members.length < 2 || members.some((m) => m.castShadow !== first.castShadow || m.material !== first.material)) continue
      const proxy = new InstancedMesh(first.geometry, first.material, members.length)
      proxy.castShadow = first.castShadow
      proxy.receiveShadow = true
      proxy.frustumCulled = false
      proxy.visible = false
      proxy.raycast = () => undefined
      root.add(proxy)
      this.groups.push({ members, proxy })
    }
  }

  /** Call before drawing, when every part is in its place. While parts are cut, each one is drawn on its own. */
  update(on: boolean): void {
    if (on) this.model.root.updateMatrixWorld()
    for (const { members, proxy } of this.groups) {
      let count = 0
      let material: Material | Material[] | null = null
      let together = on
      for (const m of members) {
        if (!m.visible) continue
        material ??= m.material
        if (m.material !== material || m.geometry !== members[0]!.geometry) together = false
        proxy.setMatrixAt(count++, m.matrixWorld)
      }
      together &&= count > 1
      proxy.visible = together
      for (const m of members) {
        if (together) m.layers.set(ASIDE)
        else m.layers.set(0)
      }
      if (!together) continue
      proxy.count = count
      proxy.geometry = members[0]!.geometry
      proxy.material = material!
      proxy.renderOrder = members[0]!.renderOrder
      proxy.instanceMatrix.needsUpdate = true
    }
  }

  dispose(): void {
    for (const { proxy } of this.groups) {
      proxy.removeFromParent()
      proxy.dispose()
    }
  }
}
