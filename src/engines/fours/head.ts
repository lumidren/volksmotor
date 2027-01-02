import { BufferGeometry, Matrix4, type Vector3 } from 'three'
import { bolt } from '../../core/geometry/bolt'
import { bar, blend, box, circle, circleLoop, cut, grow, join, overlap, polygon, trace, withHoles, type Outline, type Point } from '../../core/geometry/outline'
import { drill, extrude, moved, revolve, rod, set, sweep, tube, weld, type Finish } from '../../core/geometry/solid'
import type { Four, ValveSide } from './layout'
import type { Ports } from './ports'

export interface HeadSpec {
  front: number
  rear: number
  /** Middle and half width of every camshaft bearing */
  bearings: Readonly<Record<'intake' | 'exhaust', readonly (readonly [number, number])[]>>
  /** Radius of the camshafts in their bearings */
  journal: number
  /** Screws that hold the camshaft frame, as [x, z] */
  frameBolts: readonly Point[]
  /** Studs or screws for the manifolds, on the slanted faces: [x, up, radius] */
  manifoldScrews: Readonly<Record<'intake' | 'exhaust', readonly (readonly [number, number, number])[]>>
  /** Wider room around both camshafts for their drive: from and to along the crank, and its radius */
  drive?: { from: number; to: number; r: number }
  /** Opening for the coolant at the flywheel end, as [y above the block, z, radius] */
  coolantOut: readonly [number, number, number]
  /** Coolant also passes between head and block here, on its way out: [x, z, radius] */
  channels?: readonly (readonly [number, number, number])[]
  /** Opens the end walls where the camshafts pass. [side, which end, radius] */
  ends: readonly (readonly ['intake' | 'exhaust', 'front' | 'rear', number])[]
  /** Further cuts and threaded holes */
  tools: readonly BufferGeometry[]
  extra?: readonly BufferGeometry[]
}

/** Aluminium head of the 2.0 litre fours: real ports, chambers, guides, a coolant room and an open valve room above. */
export function headParts(L: Four, P: Ports, S: HeadSpec) {
  const low = L.headBottom
  const high = L.camY
  const { front, rear } = S
  const plan = [front - 20, rear + 20, -130, 130] as const
  const face = [-140, 140, low - 20, high + 70] as const
  const bores = L.cylinders.map((c) => L.cylinderX(c))
  const water = { low: low + 25, high: low + 58 }
  const deckFloor = low + 66
  const valves = [L.intake, L.exhaust].flatMap((v) => [-1, 1].map((k) => ({ v, x: k * v.x, k })))
  const portRadius = (v: ValveSide) => (t: number) => v.radius - 2.3 + (P.ports[v.name].r - v.radius + 2.3) * Math.min(1, t * 1.6)
  const boltSeat = low + 82
  const injectorTurn = (b: number, d: number) => new Matrix4().makeTranslation(b, 0, 0).multiply(new Matrix4().makeTranslation(...P.injectorAt(0, d).toArray())).multiply(new Matrix4().makeRotationX(Math.acos(P.injector.out.y)))

  const machined: Finish = (p: Vector3, n: Vector3) => {
    if (Math.abs(n.y) > 0.7 && (p.y < low + 1 || p.y > high - 0.6)) return 1
    return Math.abs(n.x) > 0.7 && (p.x < front + 1 || p.x > rear - 1) ? 1 : 0
  }

  /** What is cut out around a cylinder at x = 0. */
  function cylinderTools(): BufferGeometry[] {
    const out: BufferGeometry[] = []
    const line: Point[] = []
    for (let z = -47; z <= 47; z += 1) line.push([z, low + Math.max(0, L.roofHeight(z))])
    const prism = extrude(trace(polygon([[-47, low - 3], ...line, [47, low - 3]]), face, 0.7, 0.005), 'x', -44, 44)
    out.push(drill(prism, tube('y', L.boreRadius - 0.1, 76, low - 10, low + 40, 0, 1, 96)))
    // Spark plug: thread, seat and the long well above it
    out.push(revolve([[0, low + 14], [7.03, low + 14], [7.03, low + 34], [11.6, low + 35], [11.6, high + 5], [0, high + 5]], 'y', { finish: 1 }))
    out.push(revolve([[0, -8], [4.1, -8], [4.1, 15], [8.3, 16], [8.3, 40], [11.4, 42], [11.4, 110], [0, 110]], 'y', { finish: 1, segments: 40 }).applyMatrix4(injectorTurn(0, 0)))
    for (const k of [-1, 1]) for (const s of [-1, 1]) out.push(moved(rod('y', 3.4, low - 4, water.low + 3, 0, 0, 20), k * L.waterHole[0], 0, s * L.waterHole[1]))
    for (const { v, x, k } of valves) {
      const r = v.radius
      const m = P.along(v, x)
      out.push(revolve([[0, -6], [r + 0.5, -6], [r + 0.5, 0], [r + 0.05, 0.6], [r + 0.05, 1.45], [r - 2.05, 3.55], [r - 2.05, 7], [0, 7]], 'y', { finish: 1, segments: 64 }).applyMatrix4(m))
      out.push(sweep(P.portPath(v, 0, k, 16), portRadius(v), 24))
      out.push(rod('y', v.stem + 0.03, 8, v.length, 0, 1, 32).applyMatrix4(m))
      out.push(tube('y', 5.6, 12, v.seat, v.length + 14, 0, 1, 40).applyMatrix4(m))
      out.push(rod('y', 6.04, -33.3, 30, 0, 1, 32).applyMatrix4(P.lifterAt(v, x)))
    }
    return out
  }

  /** Chamber, ports, guides and seats of one cylinder, at x = 0. */
  function cylinder(): BufferGeometry {
    const ridge = low + L.roofHeight(L.ridge)
    const solids: BufferGeometry[] = [
      rod('y', 36, water.low - 3, Math.max(water.low + 1, ridge + 8), 2, 0, 64),
      rod('y', 14.6, water.low - 3, high, 0, machined, 56),
      sweep([P.injectorAt(0, 26), P.injectorAt(0, 46), P.injectorAt(0, 60)], 14.5, 36),
    ]
    for (const { v, x, k } of valves) {
      const m = P.along(v, x)
      solids.push(sweep(P.portPath(v, 0, k, 0).slice(1, -1), (t) => portRadius(v)(t) + 4.2, 24))
      solids.push(rod('y', 6.6, 14, v.seat + 12, 1, 0, 32).applyMatrix4(m))
      solids.push(rod('y', 13.4, v.seat - 10, v.seat + 0.01, 0, 0, 40).applyMatrix4(m))
      solids.push(rod('y', 9, -46, -9, 1, 0, 36).applyMatrix4(P.lifterAt(v, x)))
    }
    return drill(weld(solids), ...cylinderTools())
  }

  const symmetric = (points: Point[], r: number): Outline => polygon([...points.map(([z, y]): Point => [z, low + y]), ...[...points].reverse().map(([z, y]): Point => [-z, low + y])], r)
  const h = high - low
  const outer = symmetric([[99.5, 1.5], [99.5, 7], [69, 82], [69, 92], [95.5, 109], [95.5, h - 1.5]], 1.5)
  const waterRoom = symmetric([[72, 27], [66, 42], [60, 56]], 2)
  const gearRoom = symmetric([[59, 69], [61, 92], [88, 111], [88, h + 10]], 3)
  const headBolts: Point[] = L.boltX.flatMap((x): Point[] => [[x, L.boltZ], [x, -L.boltZ]])

  /** Two cylinders around the camshafts, where their drive runs */
  const drive = (r: number): BufferGeometry[] => (S.drive ? [-1, 1].map((k) => moved(rod('x', r, S.drive!.from - (r > S.drive!.r ? 4 : 0), S.drive!.to + (r > S.drive!.r ? 4 : 0), 0, 0, 72), 0, high, k * L.camZ)) : [])

  /** Everything between two heights, for cutting. */
  const slab = (from: number, to: number) => extrude(trace(box(-160, 160, from, to), [-170, 170, from - 5, to + 5], 5), 'x', front - 60, rear + 60)
  /** Everything between the camshafts below a height, for cutting. */
  const between = (to: number) => extrude(trace(box(-L.camZ, L.camZ, high - 90, to), [-90, 90, high - 95, to + 5], 5), 'x', front - 60, rear + 60)

  function head(): { shell: BufferGeometry; inside: BufferGeometry } {
    const inner: BufferGeometry[] = []
    const solids: BufferGeometry[] = [
      extrude(trace(cut(outer, waterRoom, gearRoom), face), 'x', front + 9, rear - 9, { finish: machined, steps: 31 }),
      extrude(trace(outer, face), 'x', front, front + 9.5, { chamferStart: 0.8, finish: machined }),
      extrude(trace(outer, face), 'x', rear - 9.5, rear, { chamferEnd: 0.8, finish: machined }),
    ]
    // Hollows between the ports, which give the sides of this head their look
    const scallops = [1, -1].flatMap((s) => [-88, 0, 88].map((x) => moved(sweep([P.onFace(s as 1 | -1, 0, -24, 9), P.onFace(s as 1 | -1, 0, 28, 7), P.onFace(s as 1 | -1, 0, 74, 7)], 13, 28), x, 0, 0)))
    for (const [x, z] of headBolts) inner.push(moved(rod('y', 11.2, water.low - 3, boltSeat + 0.01, 0, 0, 40), x, 0, z))
    for (const [x, z] of S.frameBolts) solids.push(moved(rod('y', 7.4, high - 36, high, 0, machined, 28), x, 0, z))
    for (const x of L.drainX) inner.push(extrude(trace(bar([x - 11, L.drainZ], [x + 11, L.drainZ], 8.4), plan), 'y', low + 2, deckFloor + 4))
    // Lower halves of the camshaft bearings
    for (const v of [L.intake, L.exhaust]) for (const [x, half] of S.bearings[v.name]) {
      const wall = overlap(box(Math.min(v.s * 36, v.s * 93), Math.max(v.s * 36, v.s * 93), high - 40, high + 20), (_, y) => y - high, blend(6, circle(v.s * L.camZ, high, S.journal + 9), box(Math.min(v.s * L.camZ, v.s * 96), Math.max(v.s * L.camZ, v.s * 96), high - 42, high + 9)))
      solids.push(extrude(trace(wall, face), 'x', x - half, x + half, { chamferStart: 0.5, chamferEnd: 0.5, finish: machined }))
    }
    // Raised machined faces for the manifolds
    for (const v of [L.intake, L.exhaust]) {
      const p = P.ports[v.name]
      const screws = S.manifoldScrews[v.name]
      const shape = overlap(blend(7, ...bores.map((b) => bar([b - p.half, p.up], [b + p.half, p.up], p.r + 6.5)), ...(v.s > 0 ? bores.map((b) => circle(b, 21, 17)) : []), ...screws.map(([x, u]) => circle(x, u, 8)), bar([bores[0]! - 20, p.up], [bores[3]! + 20, p.up], 6)), box(front + 4, rear - 4, -3, 84))
      const span = [v.s * -10, v.s * 5].sort((a, b) => a - b) as Point
      solids.push(extrude(trace(shape, [front, rear, -20, 100]), 'z', span[0], span[1], { ...(v.s > 0 ? { chamferEnd: 0.8 } : { chamferStart: 0.8 }), finish: (q, n) => (Math.abs(n.z) > 0.8 && Math.abs(q.z - v.s * 5) < 1 ? 1 : 0) }).applyMatrix4(P.frame(v.s)))
    }
    solids.push(...(S.extra ?? []))
    solids.push(...drive((S.drive?.r ?? 0) + 6).map((g) => drill(g, slab(high, high + 90), between(high + 90))))
    const own = cylinderTools()
    const [cy, cz, cr] = S.coolantOut
    const tools: BufferGeometry[] = [
      ...bores.flatMap((b) => own.map((t) => moved(t, b))),
      ...headBolts.map(([x, z]) => moved(revolve([[0, low - 4], [6, low - 4], [6, boltSeat], [11, boltSeat], [11, high + 4], [0, high + 4]], 'y', { finish: 1, segments: 36 }), x, 0, z)),
      ...L.drainX.map((x) => extrude(trace(bar([x - 11, L.drainZ], [x + 11, L.drainZ], 4.6), plan), 'y', low - 4, deckFloor + 12)),
      ...(S.channels ?? []).map(([x, z, r]) => moved(rod('y', r, low - 4, water.low + 9, 0, 0, 28), x, 0, z)),
      moved(rod('x', cr, rear - 40, rear + 4, 0, 0, 40), 0, low + cy, cz),
      ...S.frameBolts.map(([x, z]) => moved(rod('y', 3.05, high - 28, high + 3, 0, 1, 20), x, 0, z)),
      ...[L.intake, L.exhaust].flatMap((v) => S.manifoldScrews[v.name].map(([x, u, r]) => moved(rod('z', r, -22, v.s > 0 ? 22 : 2.5, 0, 1, 24), x, u, 0).applyMatrix4(P.frame(v.s)))),
      ...[L.intake, L.exhaust].map((v) => moved(rod('x', S.journal + 0.05, front + 4, rear - 4, 0, 1, 72), 0, high, v.s * L.camZ)),
      ...S.ends.map(([side, end, r]) => moved(rod('x', r, end === 'front' ? front - 4 : rear - 14, end === 'front' ? front + 14 : rear + 4, 0, 1, 72), 0, high, L[side].s * L.camZ)),
      ...drive(S.drive?.r ?? 0),
      ...S.tools,
    ]
    return { shell: drill(weld(solids), ...scallops, ...tools), inside: drill(weld(inner), ...tools) }
  }

  function gasket(): BufferGeometry {
    const half = L.dim('block-half-width-deck') - 0.5
    const sheet = withHoles(trace(cut(blend(6, box(front + 3, rear - 14, -half, half, 8), ...L.drainX.map((x) => bar([x - 11, L.drainZ], [x + 11, L.drainZ], 9))), ...L.drainX.map((x) => bar([x - 11, L.drainZ], [x + 11, L.drainZ], 4.9))), plan), [
      ...bores.map((b) => circleLoop(b, 0, L.boreRadius + 0.6, 128)),
      ...headBolts.map(([x, z]) => circleLoop(x, z, 6.2, 36)),
      ...bores.flatMap((b) => [-1, 1].flatMap((k) => [-1, 1].map((s) => circleLoop(b + k * L.waterHole[0], s * L.waterHole[1], 3.1, 20)))),
      ...(S.channels ?? []).map(([x, z, r]) => circleLoop(x, z, r, 28)),
    ])
    return extrude(sheet, 'y', L.deck + 0.02, L.deck + L.gasket - 0.02)
  }
  function bolts(): BufferGeometry {
    const thread = L.dim('head-bolt-thread')
    const one = bolt({ thread, length: boltSeat - L.deck + 48, head: thread + 3.5, headHeight: 9, flange: 20, points: 12 }).applyMatrix4(new Matrix4().makeRotationX(Math.PI))
    return set(headBolts.map(([x, z]) => moved(one, x, boltSeat + 0.02, z)))
  }

  // ------------------------------------------------------------ camshaft frame and cover in one casting
  const tunnel = 29
  const skin = 33.5
  const camTop = high + skin
  /** Upper halves of the camshaft bearings. `more` joins seats for pumps and senders, `holes` cuts through everything. */
  function frame(more: readonly BufferGeometry[], holes: readonly BufferGeometry[], split?: number): BufferGeometry {
    const y = high + 0.03
    /** Seats of the screws that hold the frame */
    const seat = split === undefined ? 22 : 9
    const above: Outline = (_, v) => y - v
    const arch = blend(9, circle(-L.camZ, high, skin), circle(L.camZ, high, skin), box(-95, 95, y - 10, y + 12), box(-28, 28, y - 10, y + 17))
    const closed = blend(3, circle(-L.camZ, high, tunnel), circle(L.camZ, high, tunnel), box(-87, 87, y - 20, y + 4), box(-24, 24, y - 20, y + 12, 2))
    // A low frame is open on top, a casting with the cover is not
    const room = split === undefined ? closed : box(-87, 87, y - 20, y + 90)
    const fit: Finish = (p, n) => (n.y < -0.8 && p.y < y + 0.6 ? 1 : 0)
    const solids: BufferGeometry[] = [
      extrude(trace(cut(overlap(arch, above), room), face), 'x', front + 6, rear - 6, { finish: fit, steps: 9 }),
      extrude(trace(overlap(arch, above), face), 'x', front, front + 6.5, { chamferStart: 1, finish: fit }),
      extrude(trace(overlap(arch, above), face), 'x', rear - 6.5, rear, { chamferEnd: 1, finish: fit }),
    ]
    for (const v of [L.intake, L.exhaust]) for (const [x, half] of S.bearings[v.name]) solids.push(extrude(trace(overlap(arch, above, (z) => 31 - v.s * z), face), 'x', x - half, x + half, { chamferStart: 0.5, chamferEnd: 0.5, finish: fit }))
    for (const b of bores) solids.push(moved(tube('y', 11.8, 15.6, y, y + 27, 0.8, (p, n) => (n.y > 0.7 || Math.hypot(p.x, p.z) < 12 ? 1 : fit(p, n)), 48), b, 0, 0))
    for (const [x, z] of S.frameBolts) solids.push(moved(rod('y', 7.6, y, y + seat, 0.8, (p, n) => (n.y > 0.7 ? 1 : fit(p, n)), 28), x, 0, z))
    const rib = overlap(cut(grow(arch, 3.2), grow(arch, -1.5)), above, (_, v) => y + 9 - v)
    for (const x of [-88, 0, 88]) solids.push(moved(extrude(trace(rib, face), 'x', -2, 2, { chamferStart: 0.8, chamferEnd: 0.8 }), x))
    solids.push(...drive((S.drive?.r ?? 0) + 6).map((g) => drill(g, slab(high - 90, y), between(high + 24))))
    if (split !== undefined) {
      // Cross bars tie the wells of the coils to the bearings, and a spine ties them to each other
      for (const b of bores) for (const k of [-1, 1]) solids.push(extrude(trace(box(Math.min(k * 14, k * 40), Math.max(k * 14, k * 40), y, y + 12, 1), face), 'x', b - 2.5, b + 2.5, { finish: fit }))
      solids.push(...[[front + 5, bores[0]! - 13], ...bores.slice(0, 3).map((b) => [b + 13, b + L.spacing - 13]), [bores[3]! + 13, Math.min(rear - 5, (S.drive?.from ?? rear) - 16)]].map(([a, b]) => extrude(trace(box(-3, 3, y, y + 12, 1), face), 'x', a!, b!, { finish: fit })))
    }
    const whole = split === undefined ? weld([...solids, ...more]) : weld([drill(weld(solids), slab(high + split, high + 90)), ...bridges(y), ...more])
    return drill(whole,
      ...drive(S.drive?.r ?? 0),
      ...S.frameBolts.map(([x, z]) => moved(revolve([[0, y - 3], [3.3, y - 3], [3.3, y + seat], [7.3, y + seat], [7.3, y + 70], [0, y + 70]], 'y', { segments: 32, finish: 1 }), x, 0, z)),
      ...bores.map((b) => moved(rod('y', 11.8, y - 3, y + 60, 0, 1, 48), b, 0, 0)),
      ...[L.intake, L.exhaust].map((v) => moved(rod('x', S.journal + 0.05, front + 4, rear - 4, 0, 1, 72), 0, high, v.s * L.camZ)),
      ...S.ends.map(([side, end, r]) => moved(rod('x', r, end === 'front' ? front - 4 : rear - 14, end === 'front' ? front + 14 : rear + 4, 0, 1, 72), 0, high, L[side].s * L.camZ)),
      ...holes)
  }
  /** Upper halves of the bearings, which stand above the edge of a low frame */
  const bridges = (y: number) => [L.intake, L.exhaust].flatMap((v) => S.bearings[v.name].map(([x, half]) => extrude(trace(overlap(circle(v.s * L.camZ, high, S.journal + 9), (_, h) => y - h), face), 'x', x - half, x + half, { chamferStart: 0.5, chamferEnd: 0.5 })))

  /** Separate cover over a low frame. */
  function cover(split: number, screws: readonly Point[], more: readonly BufferGeometry[], holes: readonly BufferGeometry[]): BufferGeometry {
    const y = high + split + 0.03
    const arch = blend(9, circle(-L.camZ, high, skin), circle(L.camZ, high, skin), box(-95, 95, high, y + 7), box(-32, 32, high, y + 18))
    const above: Outline = (_, v) => y - v
    const room = blend(3, circle(-L.camZ, high, skin - 3.5), circle(L.camZ, high, skin - 3.5), box(-90, 90, high, y + 3.5), box(-28.5, 28.5, high, y + 14.5, 2))
    const solids: BufferGeometry[] = [
      extrude(trace(cut(overlap(arch, above), room), face), 'x', front + 4, rear - 4, { steps: 9 }),
      extrude(trace(overlap(arch, above), face), 'x', front, front + 4.5, { chamferStart: 1 }),
      extrude(trace(overlap(arch, above), face), 'x', rear - 4.5, rear, { chamferEnd: 1 }),
      ...bores.map((b) => moved(tube('y', 11.8, 16, y, y + 21, 0.8, 0, 48), b, 0, 0)),
      ...screws.map(([x, z]) => moved(rod('y', 7.2, y, y + 9, 0.8, (_, n) => (Math.abs(n.y) > 0.7 ? 1 : 0), 28), x, 0, z)),
    ]
    solids.push(...drive((S.drive?.r ?? 0) + 2.3).map((g) => drill(g, slab(high - 90, y), between(high + 24))))
    // The chain runs high between the two camshafts
    const hood = (by: number) => (S.drive ? [extrude(trace(box(-L.camZ, L.camZ, high + by, high + S.drive.r - 1.5 + by * 0.75, 4), face), 'x', S.drive.from - 3 - by, S.drive.to + by)] : [])
    solids.push(...hood(4).map((g) => drill(g, slab(high - 90, y))))
    const ribbed = overlap(cut(grow(arch, 2.4), grow(arch, -1.5)), (_, v) => y + 9 - v)
    for (const x of [-154, -110, -66, -22, 22, 66, 110]) solids.push(moved(extrude(trace(ribbed, face), 'x', -1.4, 1.4, { chamferStart: 0.6, chamferEnd: 0.6 }), x))
    return drill(weld([...solids, ...more]),
      ...drive(S.drive?.r ?? 0), ...hood(0),
      ...bores.map((b) => moved(rod('y', 11.8, y - 3, y + 60, 0, 1, 48), b, 0, 0)),
      ...S.ends.map(([side, end, r]) => moved(rod('x', r, end === 'front' ? front - 4 : rear - 14, end === 'front' ? front + 14 : rear + 4, 0, 1, 72), 0, high, L[side].s * L.camZ)),
      ...screws.map(([x, z]) => moved(revolve([[0, y - 3], [3.3, y - 3], [3.3, y + 9], [7.3, y + 9], [7.3, y + 60], [0, y + 60]], 'y', { segments: 32, finish: 1 }), x, 0, z)),
      ...holes)
  }
  const coverScrews = (split: number, screws: readonly Point[]) => set(screws.map(([x, z]) => moved(bolt({ thread: 6, length: 20, head: 8, headHeight: 5.5, flange: 12.5 }).applyMatrix4(new Matrix4().makeRotationX(Math.PI)), x, high + split + 9.05, z)))
  const frameBolts = (split?: number) => set(S.frameBolts.map(([x, z]) => moved(bolt({ thread: 6, length: split === undefined ? 44 : 32, head: 8, headHeight: 5.5, flange: 12.5 }).applyMatrix4(new Matrix4().makeRotationX(Math.PI)), x, high + (split === undefined ? 22.05 : 9.05), z)))
  return { head, cylinder, gasket, bolts, frame, frameBolts, cover, coverScrews, camTop, boltSeat, tunnel, joinAll: join }
}
