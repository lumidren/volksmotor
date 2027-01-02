import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { BufferAttribute, BufferGeometry } from 'three'
import { exactOf, outputsOf, type ModelName } from '../scripts/geometry'
import { unpack } from '../src/core/pack'

const buffer = (b: Buffer) => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer

/** The models of one engine, put together by its own assemble. */
export const modelsOf = <Shapes, Model>(name: ModelName, assemble: (shapes: Shapes) => Model) => ({
  /** The engine exactly as the browser gets it. */
  loadModel: () => assemble(unpack(buffer(gunzipSync(readFileSync(outputsOf(name)[0])))) as Shapes),

  /** Shapes of one of the two models that the browser loads. */
  loadShapes: (light = false) => unpack(buffer(gunzipSync(readFileSync(outputsOf(name)[light ? 1 : 0])))),

  /** The engine as it was built, before its triangles were reduced. */
  loadExactModel() {
    const file = readFileSync(exactOf(name))
    const all = new Float32Array(buffer(file), 16384)
    let at = 0
    const shapes = (JSON.parse(file.subarray(0, 16384).toString()) as [string, number][]).map(([shape, size]) => {
      const g = new BufferGeometry()
      g.setAttribute('position', new BufferAttribute(all.slice(at, at + size), 3))
      g.computeBoundingBox()
      at += size
      return [shape, g] as const
    })
    return assemble(Object.fromEntries(shapes) as Shapes)
  },
})
