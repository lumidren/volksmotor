import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { BufferAttribute, BufferGeometry } from 'three'
import { exactModel } from '../scripts/geometry'
import { unpack } from '../src/core/pack'
import type { EngineModel } from '../src/core/model'
import { assemble as blf } from '../src/engines/blf/build'
import { assemble as bwa } from '../src/engines/bwa/build'
import { assemble as ccz } from '../src/engines/ccz/build'
import { assemble as r32 } from '../src/engines/r32/build'
import { assemble as r36 } from '../src/engines/r36/build'

const buffer = (b: Buffer) => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer

/** How each engine is put together. */
const assemble = { blf, bwa, ccz, r32, r36 } as unknown as Record<string, (shapes: Record<string, BufferGeometry>) => EngineModel>

export const build = (engine: string, shapes: Record<string, BufferGeometry>) => assemble[engine]!(shapes)

/** The engine exactly as the browser gets it. */
export const loadModel = (engine = 'blf') => assemble[engine]!(unpack(buffer(gunzipSync(readFileSync(`src/engines/${engine}/generated/geometry.bin`)))) as Record<string, BufferGeometry>)

/** Shapes of one of the two models that the browser loads. */
export const loadShapes = (light = false, engine = 'blf') => unpack(buffer(gunzipSync(readFileSync(`src/engines/${engine}/generated/geometry${light ? '-light' : ''}.bin`))))

/** The engine as it was built, before its triangles were reduced. */
export function loadExactModel(engine = 'blf') {
  const file = readFileSync(exactModel(engine))
  const all = new Float32Array(buffer(file), 16384)
  let at = 0
  const shapes = (JSON.parse(file.subarray(0, 16384).toString()) as [string, number][]).map(([name, size]) => {
    const g = new BufferGeometry()
    g.setAttribute('position', new BufferAttribute(all.slice(at, at + size), 3))
    g.computeBoundingBox()
    at += size
    return [name, g] as const
  })
  return assemble[engine]!(Object.fromEntries(shapes))
}
