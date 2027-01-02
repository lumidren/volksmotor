import { BufferGeometry, Matrix4, type Vector3 } from 'three'
import { bolt } from '../../core/geometry/bolt'
import { bar, blend, box, circle, circleLoop, cut, halfPlane, mirrorU, overlap, polygon, trace, withHoles, type Outline, type Point } from '../../core/geometry/outline'
import { drill, extrude, moved, revolve, rod, set, sweep, tube, weld, type Finish } from '../../core/geometry/solid'
import { drainR, drainsOf, headBoltsOf, waterHolesOf } from './block'
import type { Side, Vr, VrValve } from './layout'
import type { VrPorts } from './ports'

export interface VrHeadSpec {
  front: number
  rear: number
  /** Screws for the manifolds: [x, height above the gasket, radius] */
  manifoldScrews: Readonly<Record<'intake' | 'exhaust', readonly (readonly [number, number, number])[]>>
  journal: number
  bearingHalf: number
  /** Screws of the cover, as [x, z] */
  coverScrews: readonly Point[]
  /** Openings in the wall towards the chains */
  rearOpen: readonly Outline[]
  solids: readonly BufferGeometry[]
  tools: readonly BufferGeometry[]
  /** Hole for the injector of a cylinder, built at x = 0, and the boss around it. A `column` stays standing where the injector passes between the ports */
  injector?: (s: Side) => { hole: BufferGeometry; boss: BufferGeometry; column?: BufferGeometry }
}

/** One flat aluminium head over both rows: long and short ports, chambers, guides, a coolant room and the valve room. */
export function vrHead(L: Vr, P: VrPorts, S: VrHeadSpec) {
  const low = L.headBottom
  const high = L.camY
  const { front, rear } = S
  const face = [-170, 170, low - 20, high + 90] as const
  const plan = [front - 20, rear + 40, -160, 170] as const
  const valvesOf = (s: Side) => [L.valves.intake[s], L.valves.exhaust[s]].flatMap((v) => [-1, 1].map((k) => ({ v, x: k * v.x, k })))
  const portRadius = (v: VrValve) => (t: number) => v.radius - 2.3 + (P.flange[v.name].r - v.radius + 2.3) * Math.min(1, t * 1.5)
  const bolts = headBoltsOf(L)
  const boltSeat = low + 60
  const water = { low: low + 18.7, high: low + 56 }
  const floor = low + 64
  const width = L.dim('head-half-width')
  const machined: Finish = (p: Vector3, n: Vector3) => (Math.abs(n.y) > 0.7 && (p.y < low + 1 || p.y > high - 0.6) ? 1 : Math.abs(n.x) > 0.7 && (p.x < front + 1 || p.x > rear - 1) ? 1 : 0)
  const row = (s: Side) => L.cylinders.filter((c) => L.rowOf(c) === s).map((c) => L.cylinderX(c))

  /** What is cut out around a cylinder of a row, at x = 0 */
  function cylinderTools(s: Side, ports = true): BufferGeometry[] {
    const out: BufferGeometry[] = []
    const z0 = s * L.rowZ
    const line: Point[] = []
    for (let d = -46; d <= 46; d += 1) line.push([z0 + d, low + Math.max(0, L.roofHeight(s, z0 + d))])
    const prism = extrude(trace(polygon([[z0 - 46, low - 3], ...line, [z0 + 46, low - 3]]), face, 0.7, 0.005), 'x', -46, 46)
    out.push(drill(prism, moved(tube('y', L.boreRadius - 0.1, 80, low - 10, low + 40, 0, 1, 96), 0, 0, z0)))
    const plugBase = P.plugAt(s, 0, -12)
    out.push(revolve([[0, 9], [7.03, 9], [7.03, 30], [11.2, 31], [11.2, 190], [0, 190]], 'y', { finish: 1 }).applyMatrix4(plugBase))
    for (const { v, x, k } of valvesOf(s)) {
      const r = v.radius
      const m = P.along(v, x)
      out.push(revolve([[0, -6], [r + 0.5, -6], [r + 0.5, 0], [r + 0.05, 0.6], [r + 0.05, 1.45], [r - 2.05, 3.55], [r - 2.05, 7], [0, 7]], 'y', { finish: 1, segments: 64 }).applyMatrix4(m))
      if (ports) out.push(sweep(P.portPath(v, 0, k, 16), portRadius(v), 24))
      out.push(rod('y', v.stem + 0.03, 8, v.length, 0, 1, 32).applyMatrix4(m))
      out.push(tube('y', 5.6, 12, v.seat, v.length + 46, 0, 1, 40).applyMatrix4(m))
      out.push(rod('y', 6.04, -33.3, 30, 0, 1, 32).applyMatrix4(P.lifterAt(v, x)))
    }
    if (S.injector) out.push(S.injector(s).hole)
    return out
  }
  /** Chamber, ports, guides and seats of one cylinder of a row, at x = 0 */
  function cylinder(s: Side): BufferGeometry {
    const ridge = low + L.roofHeight(1, L.ridge)
    const solids: BufferGeometry[] = [moved(rod('y', 36, water.low - 3, Math.max(water.low + 1, ridge + 8), 2, 0, 64), 0, 0, s * L.rowZ), rod('y', 14.4, 14, (high - ridge) / Math.cos(P.lean) + 11, 0, 0, 56).applyMatrix4(P.plugAt(s, 0, -12))]
    for (const { v, x, k } of valvesOf(s)) {
      const m = P.along(v, x)
      solids.push(sweep(P.portPath(v, 0, k, 0).slice(1, -1), (t) => portRadius(v)(t) + 4.2, 24))
      solids.push(rod('y', 6.6, 14, v.seat + 12, 1, 0, 32).applyMatrix4(m), rod('y', 13, v.seat - 12, v.seat + 0.01, 0, 0, 40).applyMatrix4(m), rod('y', 9, -46, -9, 1, 0, 36).applyMatrix4(P.lifterAt(v, x)))
    }
    if (S.injector) solids.push(S.injector(s).boss)
    const lid = extrude(trace(box(-200, 200, high - 0.01, high + 120), [-210, 210, high - 5, high + 130], 5), 'x', -80, 80)
    // The head bolts pass between the cylinders, close to the walls of the ports
    const past = [-1, 1].flatMap((k) => [-L.boltZ, 0, L.boltZ].map((z) => moved(revolve([[0, low - 4], [6, low - 4], [6, boltSeat], [9.8, boltSeat], [9.8, high + 4], [0, high + 4]], 'y', { finish: 1, segments: 36 }), (k * L.spacing) / 2, 0, z)))
    const faces = [[P.flange.intake.z, P.flange.intake.z + 60], [P.flange.exhaust.z - 60, P.flange.exhaust.z]].map(([a, b]) => extrude(trace(box(-90, 90, low - 10, high + 20), [-100, 100, low - 20, high + 30], 5), 'z', a!, b!))
    const casting = drill(weld(solids), lid, ...faces, ...past, ...cylinderTools(s))
    const column = S.injector?.(s).column
    return column ? weld([casting, drill(column, lid.clone(), ...faces.map((f) => f.clone()), ...cylinderTools(s, false))]) : casting
  }

  const sym = (points: Point[], r: number): Outline => overlap(mirrorU(polygon([[0, points[0]![1]], ...points, [0, points[points.length - 1]![1]]], r)), halfPlane(0, 1, high), halfPlane(0, -1, -low))
  const outer = sym([[width - 1, low - 20], [width - 1, high + 20]], 1)
  const waterRoom = mirrorU(polygon([[0, water.low], [width - 12, water.low], [width - 12, water.high], [0, water.high]], 2))
  const valveRoom = mirrorU(polygon([[0, floor + 2], [width - 9, floor + 2], [width - 9, high + 40], [0, high + 40]], 3))
  const saddle = (s: Side): Outline => blend(5, circle(s * L.camZ, high, S.journal + 8), box(Math.min(s * (L.camZ - 27), s * (L.camZ + 27)), Math.max(s * (L.camZ - 27), s * (L.camZ + 27)), floor - 3, high + 20))
  const capScrewZ = (s: Side) => [s * (L.camZ - 20.5), s * (L.camZ + 20.5)]

  function head(): { shell: BufferGeometry; inside: BufferGeometry } {
    const solids: BufferGeometry[] = [
      extrude(trace(cut(outer, waterRoom, valveRoom), face), 'x', front + 9, rear - 9, { finish: machined, steps: 31 }),
      extrude(trace(outer, face), 'x', front, front + 9.5, { chamferStart: 0.8, finish: machined }), extrude(trace(cut(outer, ...S.rearOpen), face), 'x', rear - 9.5, rear, { finish: machined }),
    ]
    const inner: BufferGeometry[] = []
    for (const [x, z] of bolts) inner.push(moved(rod('y', 10.4, water.low - 3, boltSeat + 0.01, 0, 0, 40), x, 0, z))
    for (const [x, z] of drainsOf(L)) inner.push(extrude(trace(circle(x, z, drainR + 3.4), plan), 'y', low + 2, floor + 3))
    for (const s of [1, -1] as const) for (const x of L.boltX) solids.push(extrude(trace(overlap(saddle(s), halfPlane(0, 1, high)), face), 'x', x - S.bearingHalf, x + S.bearingHalf, { chamferStart: 0.5, chamferEnd: 0.5, finish: machined }))
    // Raised machined faces for the manifolds
    for (const name of ['intake', 'exhaust'] as const) {
      const f = P.flange[name]
      const s = name === 'intake' ? 1 : -1
      const shape = overlap(blend(6, ...L.cylinders.map((c) => bar([L.cylinderX(c) - f.half, f.y], [L.cylinderX(c) + f.half, f.y], f.r + 6)), ...S.manifoldScrews[name].map(([x, u]) => circle(x, low + u, 8)), bar([L.cylinderX(1) - 15, f.y], [L.cylinderX(6) + 15, f.y], 6)), box(front + 3, rear - 3, low + 3, high - 4))
      const span = [s * (width - 8), f.z].sort((a, b) => a - b) as Point
      solids.push(extrude(trace(shape, [front, rear, low - 5, high + 5]), 'z', span[0], span[1], { ...(s > 0 ? { chamferEnd: 0.8 } : { chamferStart: 0.8 }), finish: (q, n) => (Math.abs(n.z) > 0.8 && Math.abs(q.z - f.z) < 1 ? 1 : 0) }))
    }
    for (const [x, z] of S.coverScrews) solids.push(moved(rod('y', 5.6, high - 30, high, 0, machined, 28), x, 0, z))
    solids.push(...S.solids)
    const own = { 1: cylinderTools(1), [-1]: cylinderTools(-1) } as Record<Side, BufferGeometry[]>
    const tools: BufferGeometry[] = [
      ...([1, -1] as const).flatMap((s) => row(s).flatMap((x) => own[s].map((t) => moved(t, x)))),
      ...bolts.map(([x, z]) => moved(revolve([[0, low - 4], [6, low - 4], [6, boltSeat], [9.8, boltSeat], [9.8, high + 4], [0, high + 4]], 'y', { finish: 1, segments: 36 }), x, 0, z)),
      ...drainsOf(L).map(([x, z]) => extrude(trace(circle(x, z, drainR), plan), 'y', low - 4, floor + 14)),
      ...waterHolesOf(L).map(([x, z]) => moved(rod('y', 3.4, low - 4, water.low + 3, 0, 0, 20), x, 0, z)),
      ...S.manifoldScrews.intake.map(([x, u, r]) => moved(rod('z', r, P.flange.intake.z - 20, P.flange.intake.z + 2, 0, 1, 24), x, low + u, 0)),
      ...S.manifoldScrews.exhaust.map(([x, u, r]) => moved(rod('z', r, P.flange.exhaust.z - 2, P.flange.exhaust.z + 15, 0, 1, 24), x, low + u, 0)),
      ...([1, -1] as const).map((s) => moved(rod('x', S.journal + 0.05, front + 4, rear + 2, 0, 1, 72), 0, high, s * L.camZ)),
      ...([1, -1] as const).flatMap((s) => L.boltX.flatMap((x) => capScrewZ(s).map((z) => moved(rod('y', 3.05, high - 26, high + 3, 0, 1, 20), x, 0, z)))),
      ...S.coverScrews.map(([x, z]) => moved(rod('y', 3.05, high - 20, high + 3, 0, 1, 20), x, 0, z)), ...S.tools,
    ]
    return { shell: drill(weld(solids), ...tools), inside: drill(weld(inner), ...tools.map((t) => t.clone())) }
  }
  /** Upper halves of the camshaft bearings on one side */
  const caps = (s: Side) => set(L.boltX.map((x) => drill(extrude(trace(overlap(blend(4, circle(s * L.camZ, high, S.journal + 7), box(Math.min(s * (L.camZ - 27), s * (L.camZ + 27)), Math.max(s * (L.camZ - 27), s * (L.camZ + 27)), high - 5, high + 9, 2)), halfPlane(0, -1, -high - 0.03)), face), 'x', x - S.bearingHalf, x + S.bearingHalf, { chamferStart: 0.5, chamferEnd: 0.5, finish: (p, n) => (n.y < -0.8 && p.y < high + 0.6 ? 1 : 0) }),
    moved(rod('x', S.journal + 0.05, x - 20, x + 20, 0, 1, 72), 0, high, s * L.camZ), ...capScrewZ(s).flatMap((z) => [moved(rod('y', 3.3, high - 5, high + 30, 0, 1, 24), x, 0, z), moved(rod('y', 6, high + 9, high + 40, 0, 1, 28), x, 0, z)]))))
  const down = new Matrix4().makeRotationX(Math.PI)
  const capScrews = (s: Side) => set(L.boltX.flatMap((x) => capScrewZ(s).map((z) => moved(bolt({ thread: 6, length: 32, head: 7.4, headHeight: 5, flange: 11 }).applyMatrix4(down), x, high + 9.05, z))))

  function gasket(): BufferGeometry {
    const half = L.dim('block-half-width-deck') - 0.5
    return extrude(withHoles(trace(cut(blend(6, box(front + 3, rear - 3, -half, half, 8), ...bolts.map(([x, z]) => circle(x, z, 10.5))), ...drainsOf(L).map(([x, z]) => circle(x, z, drainR + 0.3))), plan), [
      ...L.cylinders.map((c) => circleLoop(L.cylinderX(c), L.rowOf(c) * L.rowZ, L.boreRadius + 0.9, 128)), ...bolts.map(([x, z]) => circleLoop(x, z, 6.2, 36)), ...waterHolesOf(L).map(([x, z]) => circleLoop(x, z, 3.1, 20)),
    ]), 'y', L.deck + 0.02, L.deck + L.gasket - 0.02)
  }
  const boltSet = () => {
    const thread = L.dim('head-bolt-thread')
    const one = bolt({ thread, length: boltSeat - L.deck + 46, head: 13, headHeight: 9, flange: 18.6, points: 12 }).applyMatrix4(down)
    return set(bolts.map(([x, z]) => moved(one, x, boltSeat + 0.02, z)))
  }
  return { head, cylinder, gasket, bolts: boltSet, caps, capScrews, water, floor }
}
