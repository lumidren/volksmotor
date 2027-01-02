import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { expect, test } from 'vitest'
import { packShade, unpackShade } from '../src/core/shade'

const load = (engine: string) => {
  const raw = gunzipSync(readFileSync(`src/engines/${engine}/generated/shade.bin`))
  return unpackShade(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength) as ArrayBuffer)
}
test('a light map survives being packed', () => {
  const shade = { min: [1, -2, 3.5] as const, cube: 6, count: [2, 3, 1] as const, values: Uint8Array.from([0, 50, 100, 150, 200, 255]) }
  expect(unpackShade(packShade(shade).buffer as ArrayBuffer)).toEqual(shade)
})
for (const engine of ['blf', 'bwa', 'ccz', 'r32', 'r36']) {
  test(`${engine.toUpperCase()}: the light map has a size that fits, is open outside and darker in the corners`, () => {
    const { count, values } = load(engine)
    const [x, y, z] = count
    expect(values.length).toBe(x * y * z)
    expect(values.length).toBeLessThan(2_500_000)
    // All corners of the room are open
    for (const i of [0, x - 1]) for (const j of [0, y - 1]) for (const k of [0, z - 1]) expect(values[i + x * (j + y * k)]).toBe(255)
    const near = values.filter((v) => v < 255)
    const mean = near.reduce((a, b) => a + b, 0) / near.length
    expect(mean).toBeGreaterThan(70)
    expect(mean).toBeLessThan(220)
  })
}
