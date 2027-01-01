import { MeshoptSimplifier } from 'meshoptimizer/simplifier'
import { BufferAttribute, BufferGeometry } from 'three'
import { combine, solidsOf } from '../src/core/geometry/solid.ts'
import { stitch } from './stitch.ts'

/**
 * Removes triangles that do not change the shape by more than `error`
 * millimetres. Sharp edges and the line between cast and machined stay.
 */
export async function simplify(source: BufferGeometry, error: number): Promise<BufferGeometry> {
  await MeshoptSimplifier.ready
  const starts = [...solidsOf(source), source.getAttribute('position').count]
  return combine(starts.slice(0, -1).map((from, i) => simplifySolid(source, from, starts[i + 1]!, error)))
}

function simplifySolid(source: BufferGeometry, from: number, to: number, error: number): BufferGeometry {
  const slice = (name: string, size: number) => (source.getAttribute(name).array as Float32Array).subarray(from * size, to * size)
  const [p0, n0, f0] = [slice('position', 3), slice('normal', 3), slice('finish', 1)]
  const loose = new Float64Array(f0.length * 7)
  for (let i = 0; i < f0.length; i++) {
    for (let k = 0; k < 3; k++) {
      loose[i * 7 + k] = p0[i * 3 + k]!
      loose[i * 7 + 3 + k] = n0[i * 3 + k]!
    }
    loose[i * 7 + 6] = f0[i]!
  }
  const all = stitch(loose)
  const corners = all.length / 7
  const seen = new Map<string, number>()
  const position: number[] = []
  const extra: number[] = []
  const index = new Uint32Array(corners)
  for (let i = 0; i < corners; i++) {
    const c = all.subarray(i * 7, i * 7 + 7)
    const key = [0, 1, 2].map((k) => `${Math.round(c[k]! * 1e4)},${Math.round(c[k + 3]! * 60)}`).join() + c[6]!.toFixed(2)
    let at = seen.get(key)
    if (at === undefined) {
      at = seen.size
      seen.set(key, at)
      position.push(c[0]!, c[1]!, c[2]!)
      extra.push(c[3]!, c[4]!, c[5]!, c[6]!)
    }
    index[i] = at
  }
  const reduce = (flags: ('ErrorAbsolute' | 'LockBorder')[]) =>
    MeshoptSimplifier.simplifyWithAttributes(index, new Float32Array(position), 3, new Float32Array(extra), 4, [error * 2.5, error * 2.5, error * 2.5, error * 20], null, 0, error, flags)[0]
  const before = openArea(index, position)
  let kept = reduce(['ErrorAbsolute'])
  // Cut solids have tiny steps along their seams. If removing triangles opens one, leave the seams alone
  if (openArea(kept, position) > before + 0.05) kept = reduce(['ErrorAbsolute', 'LockBorder'])
  if (openArea(kept, position) > before + 0.05) kept = index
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
