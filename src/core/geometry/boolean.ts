import { BufferAttribute, BufferGeometry } from 'three'
import init from 'manifold-3d'
import type { Manifold } from 'manifold-3d'

/**
 * Cutting and joining solids. Used in the build step only. The library keeps
 * every result closed, so cut faces can always be filled.
 */
const lib = await init()
lib.setup()

const PROPS = 7

/** Fills an outline and its holes with triangles. Every edge of the outline is used exactly once, also on straight lines. */
export const triangulate = (loops: readonly (readonly (readonly [number, number])[])[]): [number, number, number][] =>
  lib.triangulate(loops.map((l) => l.map(([u, v]): [number, number] => [u, v])))

/** One closed solid. Corners carry position, normal and finish. */
function read(g: BufferGeometry, from: number, to: number): Manifold {
  const p = g.getAttribute('position').array
  const n = g.getAttribute('normal').array
  const f = g.getAttribute('finish').array
  // Equal corners are found with a hash table, which is much faster than a Map for large sheets
  const count = to - from
  const size = 2 ** Math.ceil(Math.log2(count * 2 + 1))
  const slots = new Int32Array(size).fill(-1)
  const keys = new Int32Array(count * PROPS)
  const bits = new Int32Array(1)
  const asFloat = new Float32Array(bits.buffer)
  const exact = (v: number) => {
    asFloat[0] = v === 0 ? 0 : v
    return bits[0]!
  }
  const data: number[] = []
  const triVerts = new Uint32Array(count)
  let found = 0
  for (let i = from; i < to; i++) {
    const o = found * PROPS
    for (let k = 0; k < 3; k++) {
      keys[o + k] = exact(p[i * 3 + k]!)
      keys[o + 3 + k] = Math.round(n[i * 3 + k]! * 1e4)
    }
    keys[o + 6] = exact(f[i]!)
    let hash = 0
    for (let k = 0; k < PROPS; k++) hash = Math.imul(hash ^ keys[o + k]!, 0x9e3779b1) ^ (hash >>> 15)
    let slot = (hash ^ (hash >>> 13)) & (size - 1)
    for (;;) {
      const at = slots[slot]!
      if (at < 0) {
        slots[slot] = found
        triVerts[i - from] = found++
        data.push(p[i * 3]!, p[i * 3 + 1]!, p[i * 3 + 2]!, n[i * 3]!, n[i * 3 + 1]!, n[i * 3 + 2]!, f[i]!)
        break
      }
      let same = true
      for (let k = 0; k < PROPS && same; k++) same = keys[at * PROPS + k] === keys[o + k]
      if (same) {
        triVerts[i - from] = at
        break
      }
      slot = (slot + 1) & (size - 1)
    }
  }
  const mesh = new lib.Mesh({ numProp: PROPS, vertProperties: new Float32Array(data), triVerts })
  try {
    return new lib.Manifold(mesh.merge())
  } catch {
    g.computeBoundingBox()
    const { min, max } = g.boundingBox!
    throw new Error(`A solid is not closed: ${min.toArray().map(Math.round).join()} to ${max.toArray().map(Math.round).join()}, corners ${from} to ${to}`)
  }
}

const solids = (g: BufferGeometry): Manifold[] => {
  const starts = [...((g.userData['solids'] as number[] | undefined) ?? [0]), g.getAttribute('position').count]
  return starts.slice(0, -1).map((from, i) => read(g, from, starts[i + 1]!))
}

function write(m: Manifold): BufferGeometry {
  const { vertProperties: v, triVerts } = m.getMesh()
  const count = triVerts.length
  const position = new Float32Array(count * 3)
  const normal = new Float32Array(count * 3)
  const finish = new Float32Array(count)
  for (let i = 0; i < count; i += 3) {
    const [a, b, c] = [triVerts[i]! * PROPS, triVerts[i + 1]! * PROPS, triVerts[i + 2]! * PROPS]
    const u = [0, 1, 2].map((k) => v[b + k]! - v[a + k]!) as [number, number, number]
    const w = [0, 1, 2].map((k) => v[c + k]! - v[a + k]!) as [number, number, number]
    const face = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]] as const
    const size = Math.hypot(...face) || 1
    ;[a, b, c].forEach((o, k) => {
      const at = i + k
      position.set(v.subarray(o, o + 3), at * 3)
      let [x, y, z] = [v[o + 3]!, v[o + 4]!, v[o + 5]!]
      const length = Math.hypot(x, y, z)
      const along = (x * face[0] + y * face[1] + z * face[2]) / (size * (length || 1))
      if (length < 0.2 || Math.abs(along) < 0.3) [x, y, z] = [face[0] / size, face[1] / size, face[2] / size]
      else {
        // The surface of a cutting tool faces the other way once it has cut
        const s = Math.sign(along) / length
        ;[x, y, z] = [x * s, y * s, z * s]
      }
      normal.set([x, y, z], at * 3)
      finish[at] = v[o + 6]!
    })
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(position, 3))
  g.setAttribute('normal', new BufferAttribute(normal, 3))
  g.setAttribute('finish', new BufferAttribute(finish, 1))
  return g
}

const free = (list: readonly Manifold[]) => list.forEach((m) => m.delete())

/** Cuts tools out of every solid in a geometry. Returns one geometry for each solid that is left. */
export function subtract(base: BufferGeometry, tools: readonly BufferGeometry[]): BufferGeometry[] {
  const cutters = tools.flatMap(solids)
  const tool = lib.Manifold.union(cutters)
  const parts = solids(base)
  const result = parts.map((m) => m.subtract(tool))
  const out = result.filter((m) => !m.isEmpty()).map(write)
  free([...cutters, tool, ...parts, ...result])
  return out
}

/** Joins solids into one, so that nothing is left of the walls inside. */
export function unite(list: readonly BufferGeometry[]): BufferGeometry {
  const parts = list.flatMap(solids)
  const whole = lib.Manifold.union(parts)
  const out = write(whole)
  free([...parts, whole])
  return out
}
