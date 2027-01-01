import { MeshoptSimplifier } from 'meshoptimizer/simplifier'
import { BufferAttribute, BufferGeometry } from 'three'
import { combine, solidsOf } from '../src/core/geometry/solid.ts'

/**
 * Removes triangles that do not change the shape by more than `error`
 * millimetres. Sharp edges and the line between cast and machined stay.
 */
export async function simplify(source: BufferGeometry, error: number, opening: number): Promise<BufferGeometry> {
  await MeshoptSimplifier.ready
  const starts = [...solidsOf(source), source.getAttribute('position').count]
  const result = combine(starts.slice(0, -1).map((from, i) => simplifySolid(source, from, starts[i + 1]!, error, opening)))
  // Solids keep their order, so the numbers of the pieces stay valid
  result.userData['pieces'] = source.userData['pieces'] as number[] | undefined
  return result
}

function simplifySolid(source: BufferGeometry, from: number, to: number, error: number, opening: number): BufferGeometry {
  const slice = (name: string, size: number) => (source.getAttribute(name).array as Float32Array).subarray(from * size, to * size)
  const [p, n, f] = [slice('position', 3), slice('normal', 3), slice('finish', 1)]
  const seen = new Map<string, number>()
  const position: number[] = []
  const extra: number[] = []
  const index = new Uint32Array(f.length)
  for (let i = 0; i < f.length; i++) {
    const key = [0, 1, 2].map((k) => `${Math.round(p[i * 3 + k]! * 1e4)},${Math.round(n[i * 3 + k]! * 60)}`).join() + f[i]!.toFixed(2)
    let at = seen.get(key)
    if (at === undefined) {
      at = seen.size
      seen.set(key, at)
      position.push(p[i * 3]!, p[i * 3 + 1]!, p[i * 3 + 2]!)
      extra.push(n[i * 3]!, n[i * 3 + 1]!, n[i * 3 + 2]!, f[i]!)
    }
    index[i] = at
  }
  const reduce = (flags: ('ErrorAbsolute' | 'LockBorder')[]) =>
    MeshoptSimplifier.simplifyWithAttributes(index, new Float32Array(position), 3, new Float32Array(extra), 4, [error * 2.5, error * 2.5, error * 2.5, error * 20], null, 0, error, flags)[0]
  const before = openArea(index, position)
  let kept = reduce(['ErrorAbsolute'])
  // If removing triangles opens a seam, leave the seams alone
  if (openArea(kept, position) > before + opening) kept = reduce(['ErrorAbsolute', 'LockBorder'])
  if (openArea(kept, position) > before + opening) kept = index
  const result = new BufferGeometry()
  const out = { position: new Float32Array(kept.length * 3), normal: new Float32Array(kept.length * 3), finish: new Float32Array(kept.length) }
  kept.forEach((v, i) => {
    for (let k = 0; k < 3; k++) {
      out.position[i * 3 + k] = position[v * 3 + k]!
      out.normal[i * 3 + k] = extra[v * 4 + k]!
    }
    out.finish[i] = extra[v * 4 + 3]!
  })
  result.setAttribute('position', new BufferAttribute(out.position, 3))
  result.setAttribute('normal', new BufferAttribute(out.normal, 3))
  result.setAttribute('finish', new BufferAttribute(out.finish, 1))
  return result
}

/** Area that is missing from a surface that should be closed, in square millimetres. */
function openArea(index: Uint32Array, p: readonly number[]): number {
  const sum = [0, 0, 0]
  for (let i = 0; i < index.length; i += 3) {
    const [a, b, c] = [index[i]! * 3, index[i + 1]! * 3, index[i + 2]! * 3]
    const u = [0, 1, 2].map((k) => p[b + k]! - p[a + k]!) as [number, number, number]
    const v = [0, 1, 2].map((k) => p[c + k]! - p[a + k]!) as [number, number, number]
    sum[0]! += u[1] * v[2] - u[2] * v[1]
    sum[1]! += u[2] * v[0] - u[0] * v[2]
    sum[2]! += u[0] * v[1] - u[1] * v[0]
  }
  return Math.hypot(...sum) / 2
}
