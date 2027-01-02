import { InstancedMesh, Matrix4, Vector3, type BufferGeometry } from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { FLIGHT, type Step } from '../../src/core/apart'
import { meshesOf } from '../../src/core/model'
import { loadModel } from '../model'

/** Pairs that slide or press on each other on the way out: what moves, what it touches, and why. */
export type Sliding = readonly (readonly [RegExp, RegExp, string])[]

/** Without triangles that have no area. They are invisible, but count as touching everything on their line. */
function solidPart(g: BufferGeometry): BufferGeometry {
  const index = g.getIndex()!
  const at = g.getAttribute('position')
  const [a, b, c] = [new Vector3(), new Vector3(), new Vector3()]
  const kept: number[] = []
  for (let i = 0; i < index.count; i += 3) {
    const t = [index.getX(i), index.getX(i + 1), index.getX(i + 2)] as const
    a.fromBufferAttribute(at, t[0])
    if (b.fromBufferAttribute(at, t[1]).sub(a).cross(c.fromBufferAttribute(at, t[2]).sub(a)).length() > 1e-6) kept.push(...t)
  }
  return g.clone().setIndex(kept)
}

/** Pushes every part along its way off and returns what is in the way. */
export function blocked(engine: string, removal: readonly Step[], sliding: Sliding): string[] {
  const model = loadModel(engine)
  const trees = new Map<BufferGeometry, MeshBVH>()
  const treeOf = (g: BufferGeometry) => {
    let t = trees.get(g)
    if (!t) trees.set(g, (t = new MeshBVH(solidPart(g))))
    return t
  }
  const solids = model.parts.flatMap((p) => meshesOf(p).flatMap((mesh) =>
    Array.from({ length: mesh instanceof InstancedMesh ? mesh.count : 1 }, (_, i) => {
      const at = mesh.matrixWorld.clone()
      const own = new Matrix4()
      if (mesh instanceof InstancedMesh) mesh.getMatrixAt(i, own)
      at.multiply(own)
      return { id: p.id, geometry: mesh.geometry, at, back: at.clone().invert(), box: mesh.geometry.boundingBox!.clone().applyMatrix4(at) }
    }),
  ))
  const steps = new Map(removal.map((s) => [s.id, s]))
  /** The part and everything on it, which goes along */
  const carried = (id: string): Set<string> => new Set([id, ...removal.filter((s) => s.on === id).flatMap((s) => [...carried(s.id)])])
  const held = (id: string, all = new Set<string>()): Set<string> => {
    for (const n of steps.get(id)!.needs) if (!all.has(n)) for (const c of carried(n)) if (c !== id) held(c, all.add(c))
    return all
  }
  const hits = new Map<string, number>()
  const local = new Matrix4()
  const moved = new Matrix4()
  for (const { id, towards } of removal) {
    // Copies add nothing new
    if (/-[2-5][ab]?$|-1b$/.test(id) && !id.startsWith('thermostat')) continue
    // Lifted together with its carrier first, and then free
    if (steps.get(id)!.needs.includes(steps.get(id)!.on)) continue
    const gone = held(id)
    const dir = new Vector3(...towards).normalize()
    const along = carried(id)
    const own = solids.filter((s) => along.has(s.id) && !gone.has(s.id))
    for (const d of [3, 12, 30, 60, FLIGHT]) {
      moved.makeTranslation(dir.clone().multiplyScalar(d))
      for (const a of own) {
        const box = a.box.clone().translate(dir.clone().multiplyScalar(d))
        for (const b of solids) {
          const name = a.id === id ? `${id} by ${b.id}` : `${id} (${a.id}) by ${b.id}`
          if (along.has(b.id) || gone.has(b.id) || hits.has(name) || !box.intersectsBox(b.box)) continue
          if (steps.get(a.id)!.on === b.id) continue
          if (sliding.some(([p, q]) => p.test(a.id) && q.test(b.id))) continue
          local.copy(b.back).multiply(moved).multiply(a.at)
          a.geometry.boundsTree = treeOf(a.geometry)
          if (treeOf(b.geometry).intersectsGeometry(a.geometry, local)) hits.set(name, d)
        }
      }
    }
  }
  return [...hits].map(([n, d]) => `${n} at ${d}`)
}
