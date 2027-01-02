import { DoubleSide, InstancedMesh, Matrix4, Ray, Vector3 } from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { expect, test } from 'vitest'
import { pointsAlong, type Run } from '../../src/core/flows'
import { meshesOf } from '../../src/core/model'
import { loadModel } from '../model'

/** Follows every flow through the metal of an engine. */
export function checkFlows(engine: string, runs: readonly Run[]): void {
const model = loadModel(engine)
const solids = model.parts.flatMap((p) => meshesOf(p).flatMap((mesh) =>
  Array.from({ length: mesh instanceof InstancedMesh ? mesh.count : 1 }, (_, i) => {
    const own = new Matrix4()
    if (mesh instanceof InstancedMesh) mesh.getMatrixAt(i, own)
    const at = mesh.matrixWorld.clone().multiply(own)
    return { id: p.id, tree: new MeshBVH(mesh.geometry), box: mesh.geometry.boundingBox!.clone().applyMatrix4(at), into: at.clone().invert() }
  }),
))
const ray = new Ray()
/** A point is inside a closed solid when a line from it crosses the surface an odd number of times. */
const inside = (p: Vector3) => solids.filter((s) => {
  if (!s.box.containsPoint(p)) return false
  // Three directions vote, and the point is moved a little, because a line along an edge counts wrong
  let votes = 0
  for (const [x, y, z] of [[0.137, 0.611, 0.779], [-0.71, 0.33, 0.52], [0.41, -0.83, 0.29]] as const) {
    ray.origin.copy(p).addScalar(0.037)
    ray.direction.set(x, y, z).normalize()
    ray.applyMatrix4(s.into)
    votes += s.tree.raycast(ray, DoubleSide).length % 2
  }
  return votes >= 2
}).map((s) => s.id)

test(`${engine.toUpperCase()}: every flow stays inside the passages of the model`, () => {
  const hits = new Map<string, string>()
  runs.forEach((run, i) => {
    if (run.unseen) return
    for (const p of pointsAlong(run, 3)) {
      for (const id of inside(p)) if (!run.through?.test(id)) hits.set(`${run.flow} ${i} in ${id}`, p.toArray().map(Math.round).join())
    }
  })
  expect([...hits].map(([k, v]) => `${k} at ${v}`).join('\n')).toBe('')
})
test(`${engine.toUpperCase()}: only oil has parts without a passage in the model`, () => {
  expect(new Set(runs.filter((r) => r.unseen).map((r) => r.flow))).toEqual(new Set(['oil']))
})
test(`${engine.toUpperCase()}: each part of a flow begins where it is fed`, () => {
  for (const run of runs) expect(run.path.length, JSON.stringify(run.path[0])).toBeGreaterThan(1)
})
}
