import { Box3, InstancedMesh, Matrix4, type BufferGeometry } from 'three'
import { meshesOf, type EnginePart } from '../../src/core/model'
import { MeshBVH } from 'three-mesh-bvh'
import { loadExactModel } from '../model'

/** Surfaces that touch on purpose, with the reason. */
export type Touching = readonly (readonly [RegExp, RegExp, string])[]

/** Pairs of parts that pass through each other in any of the poses. `skip` leaves out pairs that need no look in a pose. */
export function crossing(parts: readonly EnginePart[], poses: readonly (() => void)[], touching: Touching, skip: (a: string, b: string, pose: number) => boolean): string[] {
  const things = parts.flatMap((p) =>
    meshesOf(p).flatMap((mesh) => {
      if (!(mesh instanceof InstancedMesh)) return [{ id: p.id, geometry: mesh.geometry as BufferGeometry, place: () => mesh.matrixWorld }]
      return Array.from({ length: mesh.count }, (_, i) => {
        const own = new Matrix4()
        mesh.getMatrixAt(i, own)
        return { id: p.id, geometry: mesh.geometry as BufferGeometry, place: () => own.clone().premultiply(mesh.matrixWorld) }
      })
    }),
  )
  const trees = new Map(things.map((t) => [t.geometry, new MeshBVH(t.geometry)]))
  const hits = new Set<string>()
  const toLocal = new Matrix4()
  poses.forEach((pose, step) => {
    pose()
    const places = things.map((t) => t.place())
    const boxes = things.map((t, i) => new Box3().copy(t.geometry.boundingBox!).applyMatrix4(places[i]!))
    for (let i = 0; i < things.length; i++) {
      for (let j = i + 1; j < things.length; j++) {
        const a = things[i]!
        const b = things[j]!
        if (a.id === b.id || !boxes[i]!.intersectsBox(boxes[j]!)) continue
        const name = `${a.id} and ${b.id}`
        if (hits.has(name) || skip(a.id, b.id, step)) continue
        if (touching.some(([p, q]) => (p.test(a.id) && q.test(b.id)) || (p.test(b.id) && q.test(a.id)))) continue
        toLocal.copy(places[i]!).invert().multiply(places[j]!)
        b.geometry.boundsTree = trees.get(b.geometry)!
        if (trees.get(a.geometry)!.intersectsGeometry(b.geometry, toLocal)) hits.add(name)
      }
    }
  })
  return [...hits]
}

/**
 * Looks for parts that pass through each other during two turns. `body` names
 * what a part moves with: parts of one body are compared once.
 */
export function collisions(engine: string, touching: Touching, body: (id: string) => string, chains = false): string[] {
  const model = loadExactModel(engine)
  // Two turns in uneven steps, with the cam adjuster at each end of its range in turn
  const poses = Array.from({ length: 20 }, (_, i) => () => {
    model.pose(i * 37, { advance: i % 2 ? model.maxAdvance : 0, oilControl: i % 3 ? 0 : 1, thermostats: i % 2 ? [1, 1] : [0, 0], throttle: i % 2, flaps: i % 2 })
    model.root.updateMatrixWorld(true)
  })
  // Every solid thing in the engine. Chains take long, because every link moves.
  // Cylinders 3 and 4 are copies of 1 and 2, so their motion adds nothing new
  return crossing(model.parts.filter((p) => chains || !p.id.endsWith('-chain')), poses, touching,
    (a, b, pose) => pose > 0 && (/[34][ab]?$/.test(`${a} ${b}`) || body(a) === body(b)))
}
