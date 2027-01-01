import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { BufferAttribute, BufferGeometry } from 'three'
import { exactModel } from '../scripts/geometry'
import { unpack } from '../src/core/pack'
import { assemble } from '../src/engines/blf/build'
import type { Shapes } from '../src/engines/blf/build/shapes'

const buffer = (b: Buffer) => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer

/** The engine exactly as the browser gets it. */
export const loadModel = () => assemble(unpack(buffer(gunzipSync(readFileSync('src/engines/blf/generated/geometry.bin')))) as Shapes)

/** Shapes of one of the two models that the browser loads. */
export const loadShapes = (light = false) => unpack(buffer(gunzipSync(readFileSync(`src/engines/blf/generated/geometry${light ? '-light' : ''}.bin`))))

/** The engine as it was built, before its triangles were reduced. */
export function loadExactModel() {
  const file = readFileSync(exactModel('blf'))
  const all = new Float32Array(buffer(file), 16384)
  let at = 0
  const shapes = (JSON.parse(file.subarray(0, 16384).toString()) as [string, number][]).map(([name, size]) => {
    const g = new BufferGeometry()
    g.setAttribute('position', new BufferAttribute(all.slice(at, at + size), 3))
    g.computeBoundingBox()
    at += size
    return [name, g] as const
  })
  return assemble(Object.fromEntries(shapes) as Shapes)
}
