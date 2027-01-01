import { BufferAttribute, BufferGeometry, DoubleSide, Matrix4, Ray, ShapeUtils, Vector2, Vector3 } from 'three'
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js'
import { Brush, Evaluator, SUBTRACTION } from 'three-bvh-csg'
import { MeshBVH } from 'three-mesh-bvh'
import { area, nest, shrink, type Point, type Region } from './outline.ts'

/**
 * Closed solids with two surface finishes. `finish` is stored per vertex:
 * 0 is the raw surface (cast or forged), 1 is the machined or polished one,
 * 2 is machined with tool marks running around the y axis, as in a honed bore.
 */
export type Axis = 'x' | 'y' | 'z'
export type Finish = number | ((at: Vector3, normal: Vector3) => number)

/** Outline coordinates to world: x uses (z, y), y uses (x, z), z uses (x, y). */
const place: Record<Axis, (u: number, v: number, w: number) => [number, number, number]> = {
  x: (u, v, w) => [w, v, u],
  y: (u, v, w) => [u, w, v],
  z: (u, v, w) => [u, v, w],
}

const CREASE = 0.55

/** Drops triangles without area. They have no direction and would shade as black dots. */
function withoutSlivers(corners: ArrayLike<number>): Float32Array {
  const kept = new Float32Array(corners.length)
  let n = 0
  for (let i = 0; i < corners.length; i += 9) {
    const ux = corners[i + 3]! - corners[i]!
    const uy = corners[i + 4]! - corners[i + 1]!
    const uz = corners[i + 5]! - corners[i + 2]!
    const vx = corners[i + 6]! - corners[i]!
    const vy = corners[i + 7]! - corners[i + 1]!
    const vz = corners[i + 8]! - corners[i + 2]!
    if (Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) < 1e-7) continue
    for (let k = 0; k < 9; k++) kept[n++] = corners[i + k]!
  }
  return kept.slice(0, n)
}

/** Turns a list of triangle corners into an outward-facing solid. */
export function solidFromTriangles(corners: number[] | Float32Array, finish: Finish = 0): BufferGeometry {
  const p = withoutSlivers(corners)
  let volume = 0
  for (let i = 0; i < p.length; i += 9) {
    const [ax, ay, az, bx, by, bz, cx, cy, cz] = p.subarray(i, i + 9) as unknown as number[] as [
      number, number, number, number, number, number, number, number, number,
    ]
    volume += ax * (by * cz - bz * cy) + ay * (bz * cx - bx * cz) + az * (bx * cy - by * cx)
  }
  if (volume < 0) {
    for (let i = 0; i < p.length; i += 9) {
      for (let k = 0; k < 3; k++) {
        const t = p[i + 3 + k]!
        p[i + 3 + k] = p[i + 6 + k]!
        p[i + 6 + k] = t
      }
    }
  }
  const raw = new BufferGeometry()
  raw.setAttribute('position', new BufferAttribute(p, 3))
  return withFinish(toCreasedNormals(raw, CREASE), finish)
}

/** Sets the surface finish, one value per triangle. */
export function withFinish(geometry: BufferGeometry, finish: Finish): BufferGeometry {
  const position = geometry.getAttribute('position')
  const values = new Float32Array(position.count)
  if (typeof finish === 'number') values.fill(finish)
  else {
    const a = new Vector3()
    const b = new Vector3()
    const c = new Vector3()
    const centre = new Vector3()
    for (let i = 0; i < position.count; i += 3) {
      a.fromBufferAttribute(position, i)
      b.fromBufferAttribute(position, i + 1)
      c.fromBufferAttribute(position, i + 2)
      centre.copy(a).add(b).add(c).divideScalar(3)
      b.sub(a)
      c.sub(a)
      b.cross(c).normalize()
      values.fill(finish(centre, b), i, i + 3)
    }
  }
  geometry.setAttribute('finish', new BufferAttribute(values, 1))
  return geometry
}

export interface ExtrudeOptions {
  chamferStart?: number
  chamferEnd?: number
  finish?: Finish
  /** Splits the walls along the axis. Long thin triangles do not cut cleanly. */
  steps?: number
}

/** Faces that could not be filled correctly. Tests expect this to stay empty. */
export const problems: string[] = []

/** Extrudes filled areas along an axis, with an optional chamfer at each end. */
export function extrude(
  regions: readonly Region[],
  axis: Axis,
  from: number,
  to: number,
  { chamferStart = 0, chamferEnd = 0, finish = 0, steps = 1 }: ExtrudeOptions = {},
): BufferGeometry {
  const out: number[] = []
  const put = place[axis]
  const facing = (r: Region): Region => ({
    ...r,
    outer: area(r.outer) > 0 ? r.outer : [...r.outer].reverse(),
    holes: r.holes.map((h) => (area(h) < 0 ? h : [...h].reverse())),
  })
  const full = regions.map(facing)
  const low = from + chamferStart
  const high = to - chamferEnd
  for (const loop of full.flatMap((r) => [r.outer, ...r.holes])) {
    for (let i = 0; i < loop.length; i++) {
      const p = loop[i]!
      const q = loop[(i + 1) % loop.length]!
      for (let s = 0; s < steps; s++) {
        const from = low + ((high - low) * s) / steps
        const to = low + ((high - low) * (s + 1)) / steps
        const a = put(...p, from)
        const c = put(...q, to)
        out.push(...a, ...put(...q, from), ...c, ...a, ...c, ...put(...p, to))
      }
    }
  }
  /** Fills areas with triangles. The height may differ from corner to corner. */
  const fill = (areas: readonly Region[], height: (loop: Point[]) => number, flip: boolean) => {
    for (const r of areas) {
      const loops = [r.outer, ...r.holes]
      const flat = loops.map((l) => l.map(([u, v]) => new Vector2(u, v)))
      const corners = loops.flatMap((l) => l.map(([u, v]) => put(u, v, height(l))))
      const all = flat.flat()
      const faces = ShapeUtils.triangulateShape(flat[0]!, flat.slice(1)) as [number, number, number][]
      // A face that does not cover exactly its outline would leave a hole in the solid
      const wanted = loops.reduce((sum, l) => sum + area(l), 0)
      const covered = faces.reduce((sum, [a, b, c]) => sum + Math.abs(ShapeUtils.area([all[a]!, all[b]!, all[c]!])), 0)
      if (Math.abs(covered - wanted) > Math.max(0.3, wanted * 1e-4)) {
        problems.push(`${axis} ${from.toFixed(1)} to ${to.toFixed(1)}: face covers ${covered.toFixed(1)} of ${wanted.toFixed(1)} mm²`)
      }
      for (const [a, b, c] of faces) for (const i of flip ? [a, c, b] : [a, b, c]) out.push(...corners[i]!)
    }
  }
  for (const [chamfer, edge, end, flip] of [
    [chamferStart, low, from, true],
    [chamferEnd, high, to, false],
  ] as const) {
    if (chamfer === 0) {
      fill(full, () => end, flip)
      continue
    }
    const small = shrink(full, chamfer).map(facing)
    fill(small, () => end, flip)
    // The sloped band between the full outline and the smaller one
    const back = (l: Point[]) => [...l].reverse()
    const inner = new Set(small.flatMap((r) => [back(r.outer), ...r.holes.map(back)]))
    fill(nest([...full.flatMap((r) => [r.outer, ...r.holes]), ...inner]), (l) => (inner.has(l) ? end : edge), flip)
  }
  return solidFromTriangles(out, finish)
}

export interface RevolveOptions {
  segments?: number
  /** Start and sweep in radians. A part turn gets flat end faces. */
  start?: number
  sweep?: number
  finish?: Finish
  /** Moves points of the finished surface, for example to shape a piston crown. */
  shape?: (at: Vector3, profileIndex: number) => void
}

/**
 * Turns a closed profile of [radius, height] points around an axis.
 * Points with radius 0 lie on the axis.
 */
export function revolve(profile: readonly Point[], axis: Axis, options: RevolveOptions = {}): BufferGeometry {
  const { segments = 64, start = 0, sweep = Math.PI * 2, finish = 0, shape } = options
  const full = sweep > Math.PI * 2 - 1e-6
  const turn = full ? segments : segments + 1
  const grid: Vector3[][] = Array.from({ length: turn }, (_, s) => {
    // A full turn starts at an odd angle, so that no edge lies exactly on a main axis
    const a = start + (full ? 0.0137 : 0) + (sweep * s) / segments
    return profile.map(([r, h], i) => {
      // For axis x, angle 0 points up (+y) and grows towards +z
      const p =
        axis === 'x'
          ? new Vector3(h, r * Math.cos(a), r * Math.sin(a))
          : axis === 'y'
            ? new Vector3(r * Math.sin(a), h, r * Math.cos(a))
            : new Vector3(r * Math.cos(a), r * Math.sin(a), h)
      shape?.(p, i)
      return p
    })
  })
  const out: number[] = []
  const tri = (a: Vector3, b: Vector3, c: Vector3) => out.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z)
  const n = profile.length
  for (let s = 0; s < segments; s++) {
    const one = grid[s]!
    const two = grid[(s + 1) % turn]!
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n
      const flatI = profile[i]![0] === 0
      const flatJ = profile[j]![0] === 0
      if (flatI && flatJ) continue
      if (!flatI) tri(one[i]!, two[i]!, flatJ ? one[j]! : two[j]!)
      if (!flatJ) tri(one[i]!, two[j]!, one[j]!)
    }
  }
  if (!full) {
    const flat = profile.map(([r, h]) => new Vector2(r, h))
    for (const [a, b, c] of ShapeUtils.triangulateShape(flat, []) as [number, number, number][]) {
      const first = grid[0]!
      const last = grid[turn - 1]!
      const sense = ShapeUtils.area(flat) < 0
      if (sense) {
        tri(first[a]!, first[c]!, first[b]!)
        tri(last[a]!, last[b]!, last[c]!)
      } else {
        tri(first[a]!, first[b]!, first[c]!)
        tri(last[a]!, last[c]!, last[b]!)
      }
    }
  }
  return solidFromTriangles(out, finish)
}

/** Plain cylinder with optional end chamfers. */
export function rod(axis: Axis, radius: number, from: number, to: number, chamfer = 0, finish: Finish = 0, segments = 48) {
  const c = chamfer
  const profile: Point[] =
    c > 0
      ? [[0, from], [radius - c, from], [radius, from + c], [radius, to - c], [radius - c, to], [0, to]]
      : [[0, from], [radius, from], [radius, to], [0, to]]
  return revolve(profile, axis, { segments, finish })
}

export function tube(axis: Axis, inner: number, outer: number, from: number, to: number, chamfer = 0, finish: Finish = 0, segments = 64) {
  const c = chamfer
  const profile: Point[] =
    c > 0
      ? [
          [inner + c, from], [outer - c, from], [outer, from + c], [outer, to - c],
          [outer - c, to], [inner + c, to], [inner, to - c], [inner, from + c],
        ]
      : [[inner, from], [outer, from], [outer, to], [inner, to]]
  return revolve(profile, axis, { segments, finish })
}

/** Round bar or pipe along a path, closed at both ends. The radius may change along the way. */
export function sweep(path: readonly Vector3[], radius: number | ((t: number) => number), segments = 24, finish: Finish = 0): BufferGeometry {
  const n = path.length
  const rings: Vector3[][] = []
  const normal = new Vector3()
  for (let i = 0; i < n; i++) {
    const tangent = path[Math.min(i + 1, n - 1)]!.clone().sub(path[Math.max(i - 1, 0)]!).normalize()
    if (i === 0) normal.set(Math.abs(tangent.x) > 0.8 ? 0 : 1, Math.abs(tangent.x) > 0.8 ? 1 : 0, 0)
    // Carry the same side along the path, so the surface does not twist
    normal.addScaledVector(tangent, -normal.dot(tangent)).normalize()
    const side = tangent.clone().cross(normal)
    const r = typeof radius === 'number' ? radius : radius(i / (n - 1))
    rings.push(
      Array.from({ length: segments }, (_, k) => {
        const a = (k / segments) * Math.PI * 2
        return path[i]!.clone().addScaledVector(normal, r * Math.cos(a)).addScaledVector(side, r * Math.sin(a))
      }),
    )
  }
  const out: number[] = []
  const tri = (a: Vector3, b: Vector3, c: Vector3) => out.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z)
  for (let i = 0; i < n - 1; i++) {
    for (let k = 0; k < segments; k++) {
      const m = (k + 1) % segments
      const [a, b, c, d] = [rings[i]![k]!, rings[i]![m]!, rings[i + 1]![m]!, rings[i + 1]![k]!]
      tri(a, b, c)
      tri(a, c, d)
    }
  }
  for (let k = 0; k < segments; k++) {
    const m = (k + 1) % segments
    tri(path[0]!, rings[0]![m]!, rings[0]![k]!)
    tri(path[n - 1]!, rings[n - 1]![k]!, rings[n - 1]![m]!)
  }
  return solidFromTriangles(out, finish)
}

/** Coil spring standing on y = 0. */
export function spring(radius: number, wire: number, coils: number, height: number, segments = 10): BufferGeometry {
  const steps = Math.round(coils * 26)
  const rise = height - wire
  const path = Array.from({ length: steps + 1 }, (_, i) => {
    const turns = (i / steps) * coils
    // Closed end coils, open ones between them
    const t = Math.min(1, Math.max(0, (turns - 0.8) / (coils - 1.6)))
    const ends = wire * 0.8
    const y = wire / 2 + Math.min(turns, 0.8) * (ends / 0.8) * 0.9 + t * (rise - ends * 1.8) + Math.max(0, turns - coils + 0.8) * (ends / 0.8) * 0.9
    return new Vector3(radius * Math.cos(turns * Math.PI * 2), y, radius * Math.sin(turns * Math.PI * 2))
  })
  return sweep(path, wire / 2, segments, 0.5)
}

/** Moved copy of a solid. */
export function moved(geometry: BufferGeometry, x = 0, y = 0, z = 0, turn?: Matrix4): BufferGeometry {
  const copy = geometry.clone()
  if (turn) copy.applyMatrix4(turn)
  return copy.translate(x, y, z)
}

/** First corner of every solid inside a geometry. */
export const solidsOf = (g: BufferGeometry): number[] => (g.userData['solids'] as number[] | undefined) ?? [0]

/** Puts solids of one part into one geometry. */
export function combine(parts: readonly BufferGeometry[]): BufferGeometry {
  const total = parts.reduce((n, g) => n + g.getAttribute('position').count, 0)
  const merged = new BufferGeometry()
  for (const [name, size] of [['position', 3], ['normal', 3], ['finish', 1]] as const) {
    const data = new Float32Array(total * size)
    let at = 0
    for (const g of parts) {
      const source = g.index ? g.toNonIndexed() : g
      data.set(source.getAttribute(name).array as Float32Array, at)
      at += source.getAttribute(name).count * size
    }
    merged.setAttribute(name, new BufferAttribute(data, size))
  }
  // Remember where each solid starts, so that they can be simplified one at a time
  const starts: number[] = []
  let corner = 0
  for (const g of parts) {
    for (const s of solidsOf(g)) starts.push(corner + s)
    corner += g.getAttribute('position').count
  }
  merged.userData['solids'] = starts
  merged.computeBoundingBox()
  merged.computeBoundingSphere()
  return merged
}

const evaluator = new Evaluator()
evaluator.attributes = ['position', 'normal', 'finish']
evaluator.useGroups = false

/** Joins tools that do not touch each other, so they can be cut in one go. */
function batches(tools: readonly BufferGeometry[]): BufferGeometry[] {
  const groups: BufferGeometry[][] = []
  for (const t of tools) {
    const room = t.boundingBox!.clone().expandByScalar(0.01)
    const free = groups.find((g) => g.every((o) => !o.boundingBox!.intersectsBox(room)))
    if (free) free.push(t)
    else groups.push([t])
  }
  return groups.map((g) => (g.length === 1 ? g[0]! : combine(g)))
}

/** Tells whether a point lies clearly inside one of the tools. Cutting sometimes leaves a splinter there. */
function insideOf(tools: readonly BufferGeometry[]): (p: Vector3) => boolean {
  const trees = tools.map((t) => ({ box: t.boundingBox!, tree: new MeshBVH(t.clone()) }))
  const ray = new Ray(new Vector3(), new Vector3(0.5773, 0.5211, 0.6285).normalize())
  const nearest = { point: new Vector3(), distance: 0, faceIndex: 0 }
  return (p) =>
    trees.some(({ box, tree }) => {
      if (!box.containsPoint(p)) return false
      ray.origin.copy(p)
      const hit = tree.raycastFirst(ray, DoubleSide)
      if (!hit?.face || hit.face.normal.dot(ray.direction) <= 0) return false
      tree.closestPointToPoint(p, nearest)
      return nearest.distance > 0.02
    })
}

/** Cuts holes that run in another direction than the solid was extruded in. */
export function drill(base: BufferGeometry, ...all: BufferGeometry[]): BufferGeometry {
  base.computeBoundingBox()
  const tools = all.filter((t) => {
    t.computeBoundingBox()
    return t.boundingBox!.intersectsBox(base.boundingBox!)
  })
  if (tools.length === 0) return base
  let result = new Brush(base)
  result.updateMatrixWorld()
  for (const t of batches(tools)) {
    const tool = new Brush(t)
    tool.updateMatrixWorld()
    result = evaluator.evaluate(result, tool, SUBTRACTION)
  }
  const g = result.geometry
  const clean = g.index ? g.toNonIndexed() : g
  const corners = clean.getAttribute('position').count
  const used = Math.min(corners, clean.drawRange.count)
  const position = clean.getAttribute('position').array
  const normal = clean.getAttribute('normal').array
  const finish = clean.getAttribute('finish').array
  const out = { position: [] as number[], normal: [] as number[], finish: [] as number[] }
  const [a, b, c, centre] = [new Vector3(), new Vector3(), new Vector3(), new Vector3()]
  const leftover = insideOf(tools)
  for (let i = 0; i < used; i += 3) {
    a.fromArray(position, i * 3)
    b.fromArray(position, i * 3 + 3).sub(a)
    c.fromArray(position, i * 3 + 6).sub(a)
    if (b.cross(c).length() < 1e-7) continue
    const corner = (k: number) => c.fromArray(position, (i + k) * 3)
    centre.copy(corner(0)).add(corner(1)).add(corner(2)).divideScalar(3)
    if (leftover(centre)) continue
    if ([0, 1, 2].some((k) => leftover(centre.copy(corner(k)).add(corner((k + 1) % 3)).divideScalar(2)))) continue
    for (let k = i; k < i + 3; k++) {
      // Normals along a cut edge are interpolated and need their length back
      c.fromArray(normal, k * 3).normalize()
      out.position.push(position[k * 3]!, position[k * 3 + 1]!, position[k * 3 + 2]!)
      out.normal.push(c.x, c.y, c.z)
      out.finish.push(finish[k]!)
    }
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(out.position), 3))
  geometry.setAttribute('normal', new BufferAttribute(new Float32Array(out.normal), 3))
  geometry.setAttribute('finish', new BufferAttribute(new Float32Array(out.finish), 1))
  return geometry
}

export const triangleCount = (g: BufferGeometry): number => (g.index?.count ?? g.getAttribute('position').count) / 3
