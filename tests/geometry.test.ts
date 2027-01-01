import type { BufferGeometry } from 'three'
import { describe, expect, it } from 'vitest'
import { problems } from '../src/core/geometry/solid'
import { assemble } from '../src/engines/blf/build'
import { buildShapes } from '../src/engines/blf/build/shapes'

const model = assemble(buildShapes())
const unique = [...new Map(model.parts.map((p) => [p.mesh.geometry, p.id.replace(/-\d$/, '')])).entries()]

/**
 * In a closed solid the outward areas cancel out in every direction, and the
 * volume is positive. An open or inside-out face breaks one of the two.
 */
function measure(g: BufferGeometry) {
  const p = g.getAttribute('position').array
  const sum = [0, 0, 0]
  let total = 0
  let volume = 0
  for (let i = 0; i < p.length; i += 9) {
    const a = [p[i]!, p[i + 1]!, p[i + 2]!]
    const u = [p[i + 3]! - a[0]!, p[i + 4]! - a[1]!, p[i + 5]! - a[2]!]
    const v = [p[i + 6]! - a[0]!, p[i + 7]! - a[1]!, p[i + 8]! - a[2]!]
    const n = [u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!]
    n.forEach((value, k) => (sum[k]! += value / 2))
    total += Math.hypot(...n) / 2
    volume += (a[0]! * n[0]! + a[1]! * n[1]! + a[2]! * n[2]!) / 6
  }
  return { gap: Math.hypot(...sum), total, volume }
}

describe('solids', () => {
  it('fill every flat face exactly', () => {
    expect(problems).toEqual([])
  })
  it.each(unique)('%#: is closed and the right way out', (geometry, id) => {
    const { gap, total, volume } = measure(geometry)
    expect(gap, `${id} has an open face`).toBeLessThan(0.05 + total * 1e-5)
    expect(volume, id).toBeGreaterThan(0)
  })
  it('have normals of length one', () => {
    for (const [g, id] of unique) {
      const n = g.getAttribute('normal').array
      let bad = 0
      for (let i = 0; i < n.length; i += 3) if (Math.abs(Math.hypot(n[i]!, n[i + 1]!, n[i + 2]!) - 1) > 0.01) bad++
      expect(bad, id).toBe(0)
    }
  })
})

describe('parts', () => {
  it('have unique ids', () => {
    expect(new Set(model.parts.map((p) => p.id)).size).toBe(model.parts.length)
  })
})
