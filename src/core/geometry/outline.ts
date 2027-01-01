/**
 * 2D outlines described by signed distance (negative inside, millimetres),
 * traced into smooth loops. This gives castings real fillets where shapes meet.
 */

export type Outline = (u: number, v: number) => number
export type Point = [number, number]
/** One filled area: an outer loop and any holes in it. */
export interface Region {
  outer: Point[]
  holes: Point[][]
  /** How the region was traced, so a smaller copy can be made for a chamfer */
  source?: { shape: Outline; bounds: Bounds; step: number; tolerance: number }
  /** Exact holes that were added after tracing */
  exact?: Point[][]
}

export const circle =
  (cu: number, cv: number, r: number): Outline =>
  (u, v) =>
    Math.hypot(u - cu, v - cv) - r

/** Rectangle with rounded corners. */
export const box = (u0: number, u1: number, v0: number, v1: number, r = 0): Outline => {
  const cu = (u0 + u1) / 2
  const cv = (v0 + v1) / 2
  const hu = (u1 - u0) / 2 - r
  const hv = (v1 - v0) / 2 - r
  return (u, v) => {
    const du = Math.abs(u - cu) - hu
    const dv = Math.abs(v - cv) - hv
    return Math.hypot(Math.max(du, 0), Math.max(dv, 0)) + Math.min(Math.max(du, dv), 0) - r
  }
}

/** Straight bar with round ends. */
export const bar = (a: Point, b: Point, r: number): Outline => {
  const bu = b[0] - a[0]
  const bv = b[1] - a[1]
  const length2 = bu * bu + bv * bv
  return (u, v) => {
    const t = length2 === 0 ? 0 : Math.min(1, Math.max(0, ((u - a[0]) * bu + (v - a[1]) * bv) / length2))
    return Math.hypot(u - a[0] - bu * t, v - a[1] - bv * t) - r
  }
}

/** Any polygon, with its corners rounded outwards by r. */
export const polygon = (points: readonly Point[], r = 0): Outline => (u, v) => {
  let best = Infinity
  let inside = false
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [au, av] = points[i]!
    const [bu, bv] = points[j]!
    const eu = bu - au
    const ev = bv - av
    const wu = u - au
    const wv = v - av
    const t = Math.min(1, Math.max(0, (wu * eu + wv * ev) / (eu * eu + ev * ev)))
    best = Math.min(best, Math.hypot(wu - eu * t, wv - ev * t))
    if (av > v !== bv > v && u < ((bu - au) * (v - av)) / (bv - av) + au) inside = !inside
  }
  return (inside ? -best : best) - r
}

export const join =
  (...shapes: Outline[]): Outline =>
  (u, v) => {
    let d = Infinity
    for (const s of shapes) d = Math.min(d, s(u, v))
    return d
  }

/** Joins shapes with a fillet of roughly k millimetres in the corners between them. */
export const blend =
  (k: number, ...shapes: Outline[]): Outline =>
  (u, v) => {
    let d = Infinity
    for (const s of shapes) {
      const e = s(u, v)
      const h = Math.max(k - Math.abs(d - e), 0) / k
      d = Math.min(d, e) - (Number.isFinite(d) ? (h * h * k) / 4 : 0)
    }
    return d
  }

export const cut =
  (base: Outline, ...holes: Outline[]): Outline =>
  (u, v) => {
    let d = base(u, v)
    for (const h of holes) d = Math.max(d, -h(u, v))
    return d
  }

export const overlap =
  (...shapes: Outline[]): Outline =>
  (u, v) => {
    let d = -Infinity
    for (const s of shapes) d = Math.max(d, s(u, v))
    return d
  }

export const grow =
  (shape: Outline, by: number): Outline =>
  (u, v) =>
    shape(u, v) - by

/** Mirrors a shape in the v axis, so a half outline gives both sides. */
export const mirrorU =
  (shape: Outline): Outline =>
  (u, v) =>
    shape(Math.abs(u), v)

/** Everything on the side of a line where u * nu + v * nv < limit. */
export const halfPlane =
  (nu: number, nv: number, limit: number): Outline =>
  (u, v) =>
    u * nu + v * nv - limit

function simplify(points: Point[], tolerance: number): Point[] {
  const keep = new Uint8Array(points.length)
  const stack: [number, number][] = []
  // Split the closed loop at its two most distant points
  let far = 0
  let most = -1
  for (let i = 1; i < points.length; i++) {
    const d = Math.hypot(points[i]![0] - points[0]![0], points[i]![1] - points[0]![1])
    if (d > most) {
      most = d
      far = i
    }
  }
  const ring = [...points, points[0]!]
  keep[0] = 1
  keep[far] = 1
  stack.push([0, far], [far, points.length])
  while (stack.length > 0) {
    const [a, b] = stack.pop()!
    const [au, av] = ring[a]!
    const [bu, bv] = ring[b]!
    const length = Math.hypot(bu - au, bv - av) || 1
    let worst = tolerance
    let at = -1
    for (let i = a + 1; i < b; i++) {
      const [pu, pv] = ring[i]!
      const d = Math.abs((pu - au) * (bv - av) - (pv - av) * (bu - au)) / length
      if (d > worst) {
        worst = d
        at = i
      }
    }
    if (at > 0) {
      keep[at] = 1
      stack.push([a, at], [at, b])
    }
  }
  const kept = points.filter((_, i) => keep[i] === 1)
  // The two points the loop was split at may lie in the middle of a straight line, where they would leave a seam
  return kept.filter((p, i) => {
    const a = kept[(i + kept.length - 1) % kept.length]!
    const b = kept[(i + 1) % kept.length]!
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
    return Math.abs((p[0] - a[0]) * (b[1] - a[1]) - (p[1] - a[1]) * (b[0] - a[0])) / length > 1e-4
  })
}

export const area = (loop: readonly Point[]): number => {
  let sum = 0
  for (let i = 0, j = loop.length - 1; i < loop.length; j = i++) {
    sum += loop[j]![0] * loop[i]![1] - loop[i]![0] * loop[j]![1]
  }
  return sum / 2
}

const contains = (loop: readonly Point[], [u, v]: Point): boolean => {
  let inside = false
  for (let i = 0, j = loop.length - 1; i < loop.length; j = i++) {
    const [au, av] = loop[i]!
    const [bu, bv] = loop[j]!
    if (av > v !== bv > v && u < ((bu - au) * (v - av)) / (bv - av) + au) inside = !inside
  }
  return inside
}

export type Bounds = readonly [number, number, number, number]
const traced = new WeakMap<Outline, Map<string, Region[]>>()

/** Traces an outline inside the given bounds. The outline must not touch the bounds. */
export function trace(shape: Outline, bounds: Bounds, step = 1, tolerance = 0.02): Region[] {
  const key = [...bounds, step, tolerance].join()
  const known = traced.get(shape) ?? new Map<string, Region[]>()
  traced.set(shape, known)
  const result = known.get(key) ?? traceNow(shape, bounds, step, tolerance)
  known.set(key, result)
  return result
}

function traceNow(shape: Outline, bounds: Bounds, step: number, tolerance: number): Region[] {
  // A small shift keeps grid points off the round numbers that outlines use
  const u0 = bounds[0] - step * 1.37
  const v0 = bounds[2] - step * 1.53
  const nu = Math.ceil((bounds[1] - u0) / step) + 3
  const nv = Math.ceil((bounds[3] - v0) / step) + 3
  const d = new Float64Array(nu * nv)
  // Squares that are further from the edge than their own size hold no outline, so one sample fills them
  const sample = (i0: number, j0: number, size: number): void => {
    if (i0 >= nu || j0 >= nv) return
    const i1 = Math.min(i0 + size, nu)
    const j1 = Math.min(j0 + size, nv)
    if (size > 2) {
      const middle = shape(u0 + (i0 + size / 2) * step, v0 + (j0 + size / 2) * step)
      if (Math.abs(middle) > (size / 2) * step * Math.SQRT2 * 1.15 + step) {
        for (let j = j0; j < j1; j++) d.fill(middle, j * nu + i0, j * nu + i1)
        return
      }
      const half = size / 2
      sample(i0, j0, half)
      sample(i0 + half, j0, half)
      sample(i0, j0 + half, half)
      sample(i0 + half, j0 + half, half)
      return
    }
    for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) d[j * nu + i] = shape(u0 + i * step, v0 + j * step)
  }
  for (let j = 0; j < nv; j += 32) for (let i = 0; i < nu; i += 32) sample(i, j, 32)

  // Each crossed grid edge becomes one point, refined with the distance
  const points = new Map<number, Point>()
  const next = new Map<number, number>()
  const edgePoint = (i: number, j: number, vertical: boolean): number => {
    const key = (j * nu + i) * 2 + (vertical ? 1 : 0)
    if (!points.has(key)) {
      const au = u0 + i * step
      const av = v0 + j * step
      const bu = vertical ? au : au + step
      const bv = vertical ? av + step : av
      // Distances are almost straight lines at this scale, so a few secant steps are enough
      let lo = 0
      let hi = 1
      let dLo = d[j * nu + i]!
      let dHi = vertical ? d[(j + 1) * nu + i]! : d[j * nu + i + 1]!
      let t = dLo / (dLo - dHi)
      for (let n = 0; n < 3; n++) {
        const at = shape(au + (bu - au) * t, av + (bv - av) * t)
        if (Math.abs(at) < 1e-4) break
        if (at < 0 === dLo < 0) {
          lo = t
          dLo = at
        } else {
          hi = t
          dHi = at
        }
        t = lo + ((hi - lo) * dLo) / (dLo - dHi)
      }
      points.set(key, [au + (bu - au) * t, av + (bv - av) * t])
    }
    return key
  }
  for (let j = 0; j < nv - 1; j++) {
    for (let i = 0; i < nu - 1; i++) {
      const a = d[j * nu + i]! < 0
      const b = d[j * nu + i + 1]! < 0
      const c = d[(j + 1) * nu + i + 1]! < 0
      const e = d[(j + 1) * nu + i]! < 0
      const code = (a ? 1 : 0) | (b ? 2 : 0) | (c ? 4 : 0) | (e ? 8 : 0)
      if (code === 0 || code === 15) continue
      const bottom = () => edgePoint(i, j, false)
      const right = () => edgePoint(i + 1, j, true)
      const top = () => edgePoint(i, j + 1, false)
      const left = () => edgePoint(i, j, true)
      // Inside is kept on the left of every segment
      const link = (p: number, q: number) => next.set(p, q)
      if (code === 1) link(bottom(), left())
      else if (code === 2) link(right(), bottom())
      else if (code === 3) link(right(), left())
      else if (code === 4) link(top(), right())
      else if (code === 6) link(top(), bottom())
      else if (code === 7) link(top(), left())
      else if (code === 8) link(left(), top())
      else if (code === 9) link(bottom(), top())
      else if (code === 11) link(right(), top())
      else if (code === 12) link(left(), right())
      else if (code === 13) link(bottom(), right())
      else if (code === 14) link(left(), bottom())
      else if (code === 5) {
        link(bottom(), left())
        link(top(), right())
      } else {
        link(right(), bottom())
        link(left(), top())
      }
    }
  }
  const loops: Point[][] = []
  while (next.size > 0) {
    const start = next.keys().next().value!
    const loop: Point[] = []
    let at: number | undefined = start
    while (at !== undefined) {
      loop.push(points.get(at)!)
      const to: number | undefined = next.get(at)
      next.delete(at)
      at = to === start ? undefined : to
    }
    const clean = simplify(loop, tolerance)
    if (clean.length >= 3 && Math.abs(area(clean)) > 0.5) loops.push(clean)
  }
  return nest(loops).map((r) => ({ ...r, source: { shape, bounds, step, tolerance } }))
}

export function circleLoop(cu: number, cv: number, r: number, segments = 64): Point[] {
  return Array.from({ length: segments }, (_, i): Point => {
    const a = (i / segments) * Math.PI * 2
    return [cu + r * Math.cos(a), cv + r * Math.sin(a)]
  })
}

/** Adds exact holes, each to the area that contains it. */
export function withHoles(regions: readonly Region[], holes: readonly Point[][]): Region[] {
  const result = regions.map((r): Region => ({ ...r, holes: [...r.holes], exact: [...(r.exact ?? [])] }))
  for (const hole of holes) {
    const home = result.find((r) => contains(r.outer, hole[0]!) && !r.holes.some((h) => contains(h, hole[0]!)))
    if (!home) throw new Error(`A hole near ${hole[0]!.map((n) => n.toFixed(1)).join(', ')} is outside the part`)
    home.holes.push(hole)
    home.exact!.push(hole)
  }
  return result
}

const grown = new WeakMap<Outline, Map<number, Outline>>()

/** The same areas, smaller by a distance on every edge. */
export function shrink(regions: readonly Region[], by: number): Region[] {
  const result: Region[] = []
  const done = new Set<Outline>()
  for (const r of regions) {
    if (!r.source) {
      result.push({ outer: offset(r.outer, by), holes: r.holes.map((h) => offset(h, by)) })
      continue
    }
    const { shape, bounds, step, tolerance } = r.source
    if (done.has(shape)) continue
    done.add(shape)
    const sizes = grown.get(shape) ?? new Map<number, Outline>()
    grown.set(shape, sizes)
    const smaller = sizes.get(by) ?? grow(shape, -by)
    sizes.set(by, smaller)
    const exact = regions.filter((q) => q.source?.shape === shape).flatMap((q) => q.exact ?? [])
    result.push(...withHoles(trace(smaller, bounds, step, tolerance), exact.map((h) => offset(h, area(h) > 0 ? -by : by))))
  }
  return result
}

/** Moves every corner of a simple loop sideways, to its left. */
function offset(loop: readonly Point[], by: number): Point[] {
  const n = loop.length
  return loop.map((p, i) => {
    const a = loop[(i + n - 1) % n]!
    const b = loop[(i + 1) % n]!
    const l1 = Math.hypot(p[0] - a[0], p[1] - a[1]) || 1
    const l2 = Math.hypot(b[0] - p[0], b[1] - p[1]) || 1
    const mu = -(p[1] - a[1]) / l1 - (b[1] - p[1]) / l2
    const mv = (p[0] - a[0]) / l1 + (b[0] - p[0]) / l2
    const scale = Math.min(2 / Math.max(mu * mu + mv * mv, 1e-6), 2)
    return [p[0] + mu * scale * by, p[1] + mv * scale * by]
  })
}

/** Sorts loops into areas: counter-clockwise loops are filled, clockwise ones are holes. */
export function nest(loops: readonly Point[][]): Region[] {
  const regions = loops.filter((l) => area(l) > 0).map((outer): Region => ({ outer, holes: [] }))
  regions.sort((p, q) => area(p.outer) - area(q.outer))
  for (const hole of loops.filter((l) => area(l) < 0)) regions.find((r) => contains(r.outer, hole[0]!))?.holes.push(hole)
  return regions
}
