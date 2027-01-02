import { Group, InstancedMesh, Matrix4, Mesh, type BufferGeometry, type Object3D } from 'three'
import { material, type SurfaceName } from './materials'
import type { EnginePart } from './model'

/** Runs of a chain or toothed belt: gives the place at a distance along it. */
export interface Track {
  at(distance: number): { point: readonly [number, number] }
}

/** Collects the parts of an engine while it is put together. */
export class Assembly {
  readonly root = new Group()
  readonly parts: EnginePart[] = []

  add = (id: string, geometry: BufferGeometry, surface: SurfaceName, cutGroup: string, parent: Object3D = this.root, shadow = true): Mesh => {
    const mesh = new Mesh(geometry, material(surface))
    mesh.name = id
    // Small parts inside the castings would cost a second drawing for a shadow nobody sees
    mesh.castShadow = shadow
    mesh.receiveShadow = true
    parent.add(mesh)
    this.parts.push({ id, mesh, surface, cutGroup })
    return mesh
  }

  /** Inside of a casting: same part, drawn only while the engine is open */
  inside(owner: string, geometry: BufferGeometry, surface: SurfaceName, places: readonly number[] = [0]): void {
    const part = this.parts.find((p) => p.id === owner)!
    const mesh = new InstancedMesh(geometry, material(surface), places.length)
    places.forEach((x, i) => mesh.setMatrixAt(i, new Matrix4().makeTranslation(x, 0, 0)))
    mesh.name = owner
    mesh.receiveShadow = true
    this.root.add(mesh)
    part.more = [...(part.more ?? []), mesh]
    part.hidden = [...(part.hidden ?? []), mesh]
  }

  /** Group that turns or slides, at a fixed place. */
  group(x = 0, y = 0, z = 0, parent: Object3D = this.root): Group {
    const g = new Group()
    g.position.set(x, y, z)
    parent.add(g)
    return g
  }

  /**
   * Chain or toothed belt whose pieces follow a path in the plane at `x`.
   * Gives back the function that moves it by a length.
   */
  run(id: string, shapes: readonly BufferGeometry[], surface: SurfaceName, { x, pitch, count, track }: { x: number; pitch: number; count: number; track: Track }): (by: number) => void {
    const kinds = shapes.length
    const meshes = shapes.map((shape) => {
      const mesh = new InstancedMesh(shape, material(surface), count / kinds)
      mesh.castShadow = mesh.receiveShadow = true
      mesh.frustumCulled = false
      mesh.name = id
      this.root.add(mesh)
      return mesh
    })
    this.parts.push({ id, mesh: meshes[0]!, ...(kinds > 1 ? { more: meshes.slice(1) } : {}), surface, cutGroup: 'chain' })
    const place = new Matrix4()
    return (by) => {
      // The pieces alternate, so the picture repeats after all kinds have passed
      const gone = ((by % (count * pitch)) + count * pitch) % (count * pitch)
      for (let i = 0; i < count; i++) {
        const a = track.at(i * pitch + gone).point
        const b = track.at((i + 1) * pitch + gone).point
        place.makeRotationX(-Math.atan2(b[1] - a[1], b[0] - a[0])).setPosition(x, (a[1] + b[1]) / 2, (a[0] + b[0]) / 2)
        meshes[i % kinds]!.setMatrixAt(Math.floor(i / kinds), place)
      }
      for (const m of meshes) m.instanceMatrix.needsUpdate = true
    }
  }

  /** Says which parts lie inside the closed engine, and which stay solid when it turns to glass. */
  finish({ inner, solid, glass }: { inner: RegExp; solid: RegExp; glass: RegExp }): void {
    for (const p of this.parts) {
      if (inner.test(p.id)) p.hidden = [p.mesh, ...(p.more ?? [])]
      p.solid = solid.test(p.id) || (inner.test(p.id) && !glass.test(p.id))
      // Moving parts inside cast no shadow, so a running engine needs no new shadows
      for (const m of p.hidden ?? []) m.castShadow = false
    }
    this.root.updateMatrixWorld(true)
  }
}
