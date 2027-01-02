import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { BufferAttribute, BufferGeometry } from 'three'
import { exactModel, modelsOf } from '../scripts/geometry'
import { unpack } from '../src/core/pack'
import type { EngineModel } from '../src/core/model'
import type { CarModel } from '../src/cars/car'
import { assemble as jetta5 } from '../src/cars/jetta5/scene/assemble'
import { assemble as blf } from '../src/engines/blf/build'
import { assemble as bse } from '../src/engines/bse/build'
import { assemble as bwa } from '../src/engines/bwa/build'
import { assemble as ccz } from '../src/engines/ccz/build'

const buffer = (b: Buffer) => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer

/** How each engine is put together, and the car around one of them. */
const assemble = { blf, bse, bwa, ccz, jetta5 } as unknown as Record<string, (shapes: Record<string, BufferGeometry>) => EngineModel>

export const build = (engine: string, shapes: Record<string, BufferGeometry>) => assemble[engine]!(shapes)

/** The engine exactly as the browser gets it. */
export const loadModel = (engine = 'blf') => assemble[engine]!(unpack(buffer(gunzipSync(readFileSync(modelsOf(engine)[0])))) as Record<string, BufferGeometry>)

/** Shapes of one of the two models that the browser loads. */
export const loadShapes = (light = false, engine = 'blf') => unpack(buffer(gunzipSync(readFileSync(modelsOf(engine)[light ? 1 : 0]))))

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

/** A car moves in another way than an engine. */
export const loadCar = (name: string, exact = false) => (exact ? loadExactModel(name) : loadModel(name)) as unknown as CarModel
