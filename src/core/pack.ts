import { BufferAttribute, BufferGeometry } from 'three'

/**
 * Compact storage for finished geometry. Corners that are shared are stored
 * once, positions in 65,536 steps across each part (under 0.01 mm).
 *
 * Layout: length of the header, header as JSON, then per geometry the
 * positions (3 x uint16), normals (3 x int8), finish (uint8) and the index.
 */
interface Entry {
  name: string
  vertices: number
  indices: number
  /** First index of every loose piece, for sets of bolts and pins */
  pieces?: number[]
  min: number[]
  size: number[]
}

const FINISH = 100
const align = (n: number) => (n + 3) & ~3

export interface Loose {
  name: string
  /** Positions, normals and finish of every corner, three corners per triangle */
  arrays: readonly [Float32Array, Float32Array, Float32Array]
  /** First corner of every loose piece */
  pieces?: readonly number[]
}

export function packArrays(shapes: readonly Loose[]): Uint8Array<ArrayBuffer> {
  const entries: Entry[] = []
  const blocks: Uint8Array[] = []
  for (const { name, arrays: [p, n, f], pieces } of shapes) {
    const low = [Infinity, Infinity, Infinity]
    const high = [-Infinity, -Infinity, -Infinity]
    for (let i = 0; i < p.length; i++) {
      const k = i % 3
      if (p[i]! < low[k]!) low[k] = p[i]!
      if (p[i]! > high[k]!) high[k] = p[i]!
    }
    const size = high.map((v, k) => Math.max(v - low[k]!, 1e-6))
    const count = f.length
    const seen = new Map<number, number[]>()
    const index = new Uint32Array(count)
    const position = new Uint16Array(count * 3)
    const rest = new Int8Array(count * 4)
    const now = new Int32Array(7)
    let used = 0
    for (let i = 0; i < count; i++) {
      let hash = 7
      for (let k = 0; k < 3; k++) {
        now[k] = Math.round(((p[i * 3 + k]! - low[k]!) / size[k]!) * 65535)
        now[k + 3] = Math.round(n[i * 3 + k]! * 127)
      }
      now[6] = Math.round(f[i]! * FINISH) - 100
      for (const v of now) hash = (Math.imul(hash, 31) + v) | 0
      const near = seen.get(hash)
      let at = near?.find((c) => position[c * 3] === now[0] && position[c * 3 + 1] === now[1] && position[c * 3 + 2] === now[2] && rest[c * 4] === now[3] && rest[c * 4 + 1] === now[4] && rest[c * 4 + 2] === now[5] && rest[c * 4 + 3] === now[6])
      if (at === undefined) {
        at = used++
        if (near) near.push(at)
        else seen.set(hash, [at])
        position.set(now.subarray(0, 3), at * 3)
        rest.set(now.subarray(3), at * 4)
      }
      index[i] = at
    }
    entries.push({ name, vertices: used, indices: count, ...(pieces && pieces.length > 1 ? { pieces: [...pieces] } : {}), min: low, size })
    for (const part of [position.subarray(0, used * 3), rest.subarray(0, used * 4), index]) {
      const bytes = new Uint8Array(align(part.byteLength))
      bytes.set(new Uint8Array(part.buffer, part.byteOffset, part.byteLength))
      blocks.push(bytes)
    }
  }
  const text = new TextEncoder().encode(JSON.stringify(entries))
  const start = 4 + align(text.length)
  const out = new Uint8Array(start + blocks.reduce((sum, b) => sum + b.length, 0))
  new DataView(out.buffer).setUint32(0, text.length, true)
  out.set(text, 4)
  let at = start
  for (const b of blocks) {
    out.set(b, at)
    at += b.length
  }
  return out
}

export function unpack(buffer: ArrayBuffer): Record<string, BufferGeometry> {
  const length = new DataView(buffer).getUint32(0, true)
  const entries = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 4, length))) as Entry[]
  let at = 4 + align(length)
  const result: Record<string, BufferGeometry> = {}
  for (const { name, vertices, indices, pieces, min, size } of entries) {
    const packed = new Uint16Array(buffer, at, vertices * 3)
    at += align(packed.byteLength)
    const rest = new Int8Array(buffer, at, vertices * 4)
    at += rest.byteLength
    const index = new Uint32Array(buffer, at, indices)
    at += index.byteLength
    const position = new Float32Array(vertices * 3)
    const normal = new Int8Array(vertices * 4)
    const finish = new Float32Array(vertices)
    for (let i = 0; i < vertices; i++) {
      for (let k = 0; k < 3; k++) {
        position[i * 3 + k] = min[k]! + (packed[i * 3 + k]! / 65535) * size[k]!
        normal[i * 4 + k] = rest[i * 4 + k]!
      }
      finish[i] = (rest[i * 4 + 3]! + 100) / FINISH
    }
    const g = new BufferGeometry()
    g.setAttribute('position', new BufferAttribute(position, 3))
    g.setAttribute('normal', new BufferAttribute(normal, 4, true))
    g.setAttribute('finish', new BufferAttribute(finish, 1))
    g.setIndex(new BufferAttribute(index, 1))
    if (pieces) g.userData['pieces'] = pieces
    g.computeBoundingBox()
    g.computeBoundingSphere()
    result[name] = g
  }
  return result
}

/** Puts other detail into shapes that are already on screen. Everything that uses them keeps working. */
export function exchange(shown: Record<string, BufferGeometry>, next: Record<string, BufferGeometry>): void {
  for (const [name, g] of Object.entries(shown)) {
    const from = next[name]!
    g.dispose()
    for (const key of Object.keys(from.attributes)) g.setAttribute(key, from.getAttribute(key))
    g.setIndex(from.getIndex())
    g.boundsTree = undefined
    // A new object: a copy of a shape shares this data with its original
    g.userData = { ...from.userData }
    g.boundingBox = from.boundingBox!.clone()
    g.boundingSphere = from.boundingSphere!.clone()
  }
}

/** Downloads packed geometry and unpacks it. */
export async function loadGeometry(url: string): Promise<Record<string, BufferGeometry>> {
  const response = await fetch(url)
  if (!response.ok || !response.body) throw new Error(`The model file did not load (${response.status})`)
  const stream = response.body.pipeThrough(new DecompressionStream('gzip'))
  return unpack(await new Response(stream).arrayBuffer())
}
