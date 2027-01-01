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
  min: number[]
  size: number[]
}

const FINISH = 100
const align = (n: number) => (n + 3) & ~3

export function pack(geometries: Readonly<Record<string, BufferGeometry>>): Uint8Array<ArrayBuffer> {
  const entries: Entry[] = []
  const blocks: Uint8Array[] = []
  for (const [name, g] of Object.entries(geometries)) {
    g.computeBoundingBox()
    const { min, max } = g.boundingBox!
    const low = min.toArray()
    const size = max.toArray().map((v, i) => Math.max(v - low[i]!, 1e-6))
    const p = g.getAttribute('position').array
    const n = g.getAttribute('normal').array
    const f = g.getAttribute('finish').array
    const count = f.length
    const seen = new Map<string, number>()
    const index = new Uint32Array(count)
    const position = new Uint16Array(count * 3)
    const rest = new Int8Array(count * 4)
    let used = 0
    for (let i = 0; i < count; i++) {
      const values = [0, 1, 2].map((k) => Math.round(((p[i * 3 + k]! - low[k]!) / size[k]!) * 65535))
      const other = [...[0, 1, 2].map((k) => Math.round(n[i * 3 + k]! * 127)), Math.round(f[i]! * FINISH) - 100]
      const key = `${values.join()},${other.join()}`
      let at = seen.get(key)
      if (at === undefined) {
        at = used++
        seen.set(key, at)
        position.set(values, at * 3)
        rest.set(other, at * 4)
      }
      index[i] = at
    }
    entries.push({ name, vertices: used, indices: count, min: low, size })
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
  for (const { name, vertices, indices, min, size } of entries) {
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
    g.computeBoundingBox()
    g.computeBoundingSphere()
    result[name] = g
  }
  return result
}

/** Downloads packed geometry and unpacks it. */
export async function loadGeometry(url: string): Promise<Record<string, BufferGeometry>> {
  const response = await fetch(url)
  if (!response.ok || !response.body) throw new Error(`The model file did not load (${response.status})`)
  const stream = response.body.pipeThrough(new DecompressionStream('gzip'))
  return unpack(await new Response(stream).arrayBuffer())
}
