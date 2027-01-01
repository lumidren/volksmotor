/**
 * Cutting leaves corners that lie in the middle of a neighbour's edge. This
 * splits those edges, so that every edge is shared by exactly two triangles.
 *
 * Corners are given as position (3), normal (3) and finish (1), seven numbers each.
 */
const SIZE = 7
/** Corners closer than this are the same corner */
const SAME = 2.5e-3
const NEAR = 3e-3
const CELL = 3

export function stitch(corners: Float64Array): Float64Array {
  const count = corners.length / SIZE
  // Give corners in the same place the same number
  const places = new Map<number, number[]>()
  const points: number[] = []
  const id = new Int32Array(count)
  const fine = (x: number, y: number, z: number) => (Math.floor(x / SAME) + 262144) * 274877906944 + (Math.floor(y / SAME) + 262144) * 524288 + Math.floor(z / SAME) + 262144
  const find = (x: number, y: number, z: number): number => {
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) {
      for (const p of places.get(fine(x + i * SAME, y + j * SAME, z + k * SAME)) ?? []) {
        if (Math.hypot(points[p * 3]! - x, points[p * 3 + 1]! - y, points[p * 3 + 2]! - z) < SAME) return p
      }
    }
    return -1
  }
  const exact = new Map<string, number>()
  for (let i = 0; i < count; i++) {
    const o = i * SIZE
    const [x, y, z] = [corners[o]!, corners[o + 1]!, corners[o + 2]!]
    const text = `${x},${y},${z}`
    let at = exact.get(text) ?? find(x, y, z)
    if (at < 0) {
      at = points.length / 3
      points.push(x, y, z)
      const key = fine(x, y, z)
      const list = places.get(key)
      if (list) list.push(at)
      else places.set(key, [at])
    }
    exact.set(text, at)
    id[i] = at
    for (let k = 0; k < 3; k++) corners[o + k] = points[at * 3 + k]!
  }
  // Edges that already have a partner need no work
  const uses = new Map<number, number>()
  const total = points.length / 3
  const edgeKey = (a: number, b: number) => (a < b ? a * total + b : b * total + a)
  for (let i = 0; i < count; i += 3) {
    for (let k = 0; k < 3; k++) {
      const a = id[i + k]!
      const b = id[i + ((k + 1) % 3)]!
      if (a === b) continue
      const key = edgeKey(a, b)
      uses.set(key, (uses.get(key) ?? 0) + (a < b ? 1 : -1))
    }
  }
  const loose = new Set<number>()
  const looseCorners = new Set<number>()
  for (const [key, n] of uses) {
    if (n === 0) continue
    loose.add(key)
    looseCorners.add(Math.floor(key / total))
    looseCorners.add(key % total)
  }
  if (loose.size === 0) return corners
  const cells = new Map<number, number[]>()
  const cell = (x: number, y: number, z: number) => (Math.floor(x / CELL) + 512) * 1048576 + (Math.floor(y / CELL) + 512) * 1024 + Math.floor(z / CELL) + 512
  for (const p of looseCorners) {
    const key = cell(points[p * 3]!, points[p * 3 + 1]!, points[p * 3 + 2]!)
    const list = cells.get(key)
    if (list) list.push(p)
    else cells.set(key, [p])
  }
  /** Loose corners on an edge, as fractions of its length. */
  const onEdge = (a: number, b: number): { p: number; t: number }[] => {
    const [ax, ay, az] = [points[a * 3]!, points[a * 3 + 1]!, points[a * 3 + 2]!]
    const d = [points[b * 3]! - ax, points[b * 3 + 1]! - ay, points[b * 3 + 2]! - az] as const
    const length = Math.hypot(...d)
    const steps = Math.ceil(length / (CELL * 0.5))
    const seen = new Set<number>()
    const found: { p: number; t: number }[] = []
    for (let s = 0; s <= steps; s++) {
      const [x, y, z] = [ax + (d[0] * s) / steps, ay + (d[1] * s) / steps, az + (d[2] * s) / steps]
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) {
        const key = cell(x + i * CELL, y + j * CELL, z + k * CELL)
        if (seen.has(key)) continue
        seen.add(key)
        for (const p of cells.get(key) ?? []) {
          if (p === a || p === b) continue
          const e = [points[p * 3]! - ax, points[p * 3 + 1]! - ay, points[p * 3 + 2]! - az] as const
          const t = (e[0] * d[0] + e[1] * d[1] + e[2] * d[2]) / (length * length)
          if (t <= 0 || t >= 1) continue
          if (Math.hypot(e[0] - d[0] * t, e[1] - d[1] * t, e[2] - d[2] * t) < NEAR) found.push({ p, t })
        }
      }
    }
    return found.sort((u, v) => u.t - v.t)
  }
  const known = new Map<number, { p: number; t: number }[]>()
  const between = (a: number, b: number) => {
    const key = edgeKey(a, b)
    if (!loose.has(key)) return []
    let list = known.get(key)
    if (!list) known.set(key, (list = a < b ? onEdge(a, b) : onEdge(b, a)))
    return a < b ? list : [...list].reverse().map(({ p, t }) => ({ p, t: 1 - t }))
  }
  type Corner = { id: number; v: number[] }
  const out: number[] = []
  const emit = (t: readonly [Corner, Corner, Corner], extra: readonly [Corner[], Corner[], Corner[]]): void => {
    const k = extra.findIndex((e) => e.length > 0)
    if (k < 0) {
      for (const c of t) out.push(...c.v)
      return
    }
    // Cut from the middle point on this edge to the opposite corner
    const [a, b, c] = [t[k]!, t[(k + 1) % 3]!, t[(k + 2) % 3]!]
    const [ab, bc, ca] = [extra[k]!, extra[(k + 1) % 3]!, extra[(k + 2) % 3]!]
    const m = ab.length >> 1
    const p = ab[m]!
    emit([a, p, c], [ab.slice(0, m), [], ca])
    emit([p, b, c], [ab.slice(m + 1), bc, []])
  }
  for (let i = 0; i < count; i += 3) {
    const t = [0, 1, 2].map((k): Corner => ({ id: id[i + k]!, v: Array.from(corners.subarray((i + k) * SIZE, (i + k + 1) * SIZE)) })) as [Corner, Corner, Corner]
    if (t[0].id === t[1].id || t[1].id === t[2].id || t[0].id === t[2].id) continue
    const extra = [0, 1, 2].map((k) => {
      const a = t[k]!
      const b = t[(k + 1) % 3]!
      return between(a.id, b.id).filter(({ p }) => p !== t[(k + 2) % 3]!.id).map(({ p, t: f }): Corner => {
        const v = a.v.map((x, n) => x + (b.v[n]! - x) * f)
        for (let n = 0; n < 3; n++) v[n] = points[p * 3 + n]!
        const n = Math.hypot(v[3]!, v[4]!, v[5]!)
        for (let q = 3; q < 6; q++) v[q] = n > 0.2 ? v[q]! / n : a.v[q]!
        v[6] = a.v[6]!
        return { id: p, v }
      })
    }) as [Corner[], Corner[], Corner[]]
    emit(t, extra)
  }
  return new Float64Array(out)
}
