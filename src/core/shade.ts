import { Data3DTexture, LinearFilter, RedFormat, Vector3, type Texture } from 'three'

/**
 * Soft shading of the closed engine: a block of small cubes, and for each one how
 * much of the room around it is open. Corners between parts and the underside of
 * the manifold get darker, as in daylight. It is worked out once, when the site
 * is built, so a picture only has to look it up.
 */
export interface Shade {
  min: readonly [number, number, number]
  /** Edge of one cube in millimetres */
  cube: number
  count: readonly [number, number, number]
  /** 255 is open, 0 is closed in on all sides */
  values: Uint8Array
}

export function packShade({ min, cube, count, values }: Shade): Uint8Array {
  const head = new Float32Array([...min, cube, ...count])
  const out = new Uint8Array(head.byteLength + values.length)
  out.set(new Uint8Array(head.buffer), 0)
  out.set(values, head.byteLength)
  return out
}

export function unpackShade(buffer: ArrayBuffer): Shade {
  const [x, y, z, cube, a, b, c] = new Float32Array(buffer, 0, 7)
  return { min: [x!, y!, z!], cube: cube!, count: [a!, b!, c!], values: new Uint8Array(buffer, 28) }
}

/** What every surface reads. Without a map, or while the engine is open, `strength` is 0. */
export const shading: { map: { value: Texture | null }; min: { value: Vector3 }; size: { value: Vector3 }; reach: { value: number }; strength: { value: number } } = {
  map: { value: null }, min: { value: new Vector3() }, size: { value: new Vector3(1, 1, 1) }, reach: { value: 1 }, strength: { value: 0 },
}

/** An empty map, so that a surface always has something to read */
const blank = (): Data3DTexture => {
  const t = new Data3DTexture(new Uint8Array([255]), 1, 1, 1)
  t.format = RedFormat
  t.needsUpdate = true
  return t
}
shading.map.value = blank()

export async function loadShade(url: string): Promise<Shade> {
  const response = await fetch(url)
  if (!response.ok || !response.body) throw new Error(`The light map did not load (${response.status})`)
  return unpackShade(await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())
}

export function useShade(shade: Shade | null): void {
  shading.map.value?.dispose()
  if (!shade) {
    shading.map.value = blank()
    shading.strength.value = 0
    return
  }
  const t = new Data3DTexture(shade.values as Uint8Array<ArrayBuffer>, ...shade.count)
  t.format = RedFormat
  t.minFilter = t.magFilter = LinearFilter
  t.unpackAlignment = 1
  t.needsUpdate = true
  shading.map.value = t
  shading.min.value.set(...shade.min)
  shading.size.value.set(...shade.count).multiplyScalar(shade.cube)
  shading.reach.value = shade.cube
}
