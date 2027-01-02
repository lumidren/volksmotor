import { BufferGeometry, type Vector3 } from 'three'
import {
  bar, blend, box, circle, circleLoop, cut, grow, halfPlane, join, mirrorU, overlap, polygon, trace, withHoles, type Outline, type Point,
} from '../../core/geometry/outline'
import { drill, extrude, moved, revolve, rod, weld, type Finish } from '../../core/geometry/solid'
import { mainBoltZ } from './crankshaft'
import type { Four } from './layout'

type Side = -1 | 1
export interface BlockSpec {
  /** Ends of the casting along the crank, without the machined rims */
  front: number
  rear: number
  /** Height of the joint with the sump, and half the width there */
  sump: number
  wide: number
  wall: number
  /** Screws of the cover at the pulley end and of the gearbox, as [z, y] */
  frontBolts: readonly Point[]
  bellBolts: readonly Point[]
  /** Opening for the crankshaft at the pulley end */
  frontHole: number
  /** Further holes in the front wall for pins and screws, as [z, y, radius] */
  frontPins: readonly (readonly [number, number, number])[]
  /** Round pocket for the coolant pump, open to the coolant jacket. Its axis is along the crank */
  pocket?: { z: number; y: number; r: number; depth: number }
  /** Threaded bosses on the two long sides: [x, y, reach, radius]. A reach above 60 is the distance from the middle of the engine */
  bosses: Readonly<Record<'intake' | 'exhaust', readonly (readonly [number, number, number, number?])[]>>
  /** Machined pads with oil or coolant holes, on the long sides */
  pads: readonly { s: Side; outline: Outline; bounds: readonly [number, number, number, number]; to: number; holes: readonly (readonly [number, number, number])[] }[]
  /** Balance shafts that run inside the walls of the crankcase */
  tunnels?: readonly { z: number; y: number; r: number; from: number; to: number }[]
  sumpBolts: readonly Point[]
  /** Threads from below into the bearing walls, as [x, z] */
  lowThreads?: readonly Point[]
  /** Further castings that belong to the block, such as the room for its chains */
  solids?: readonly BufferGeometry[]
  /** Further cuts */
  tools?: readonly BufferGeometry[]
}

/** Cast-iron block: real bores, a coolant jacket closed at the top, a crankcase with bearing walls. */
export function ironBlock(L: Four, S: BlockSpec) {
  const { wall, front, rear, sump, wide } = S
  const deck = L.deck
  const barrel = L.boreRadius + L.dim('bore-wall')
  const jacket = barrel + L.dim('jacket-width')
  const skin = jacket + wall
  const jacketFloor = deck - L.dim('jacket-depth')
  const boreBottom = deck - L.dim('bore-length')
  const top = L.dim('block-half-width-deck')
  const roof = deck - 11
  const bores = L.cylinders.map((c) => L.cylinderX(c))
  const plan = [front - 40, rear + 40, -170, 170] as const
  const face = [-190, 190, -130, deck + 30] as const
  const boreUnion = (r: number): Outline => join(...bores.map((x) => circle(x, 0, r)))
  const at = (axis: 'x' | 'y' | 'z', ...planes: number[]): Finish => (p: Vector3, n: Vector3) => (Math.abs(n[axis]) > 0.6 && planes.some((v) => Math.abs(p[axis] - v) < 1.2) ? 1 : 0)
  const headBolts: Point[] = L.boltX.flatMap((x): Point[] => [[x, L.boltZ], [x, -L.boltZ]])
  const drains = L.drainX.map((x) => bar([x - 11, L.drainZ], [x + 11, L.drainZ], 4.6))
  const drainBottom = 66
  /** Coolant passes to the head through these holes. */
  const waterHoles: Point[] = bores.flatMap((x): Point[] => [-1, 1].flatMap((a) => [-1, 1].map((b): Point => [x + a * L.waterHole[0], b * L.waterHole[1]])))

  // ------------------------------------------------------------ crankcase outline
  const half = polygon([[0, 130], [skin - 9, 130], [skin - 9, 112], [84 - 9, 78], [wide - 9, 42], [wide - 9, sump - 40], [0, sump - 40]], 9)
  const caseOuter = overlap(mirrorU(half), halfPlane(0, -1, -sump))
  const caseInner = mirrorU(grow(half, -wall))
  const silhouette = blend(14, caseOuter, box(-skin, skin, 90, deck - 13))
  const wallAt = (y: number) => {
    let [lo, hi] = [40, 140]
    for (let i = 0; i < 24; i++) {
      const mid = (lo + hi) / 2
      if (silhouette(mid, y) < 0) lo = mid
      else hi = mid
    }
    return lo
  }

  function upper(): BufferGeometry[] {
    const columns = headBolts.map(([x, z]) => circle(x, z, 11))
    const ends = [box(front, front + 10, -top + 5, top - 5, 5), box(rear - 10, rear, -top + 5, top - 5, 5)]
    const body = overlap(blend(10, ...bores.map((x) => circle(x, 0, skin)), ...columns, ...ends, ...drains.map((d) => grow(d, 4.5))), box(front, rear, -130, 130))
    const flange = blend(6, box(front, rear, -top, top, 9), ...drains.map((d) => grow(d, 5)))
    const water = blend(3, ...bores.map((x) => circle(x, 0, jacket)))
    const boltHoles = headBolts.map(([x, z]) => circleLoop(x, z, L.dim('head-bolt-thread') / 2 + 0.3, 32))
    const layer = (shape: Outline, from: number, to: number, holes: Point[][], more = {}) => extrude(withHoles(trace(shape, plan), holes), 'y', from, to, more)
    return [
      layer(cut(body, boreUnion(L.boreRadius + 3), ...drains), jacketFloor - 12, jacketFloor, []),
      layer(cut(body, water, ...drains), jacketFloor, deck - 54, []),
      layer(cut(body, water, ...drains), deck - 54, roof, boltHoles),
      layer(cut(flange, boreUnion(barrel - 2), ...drains), roof, deck, [...boltHoles, ...waterHoles.map(([x, z]) => circleLoop(x, z, 3.3, 20))], { chamferEnd: 0.8, finish: at('y', deck) }),
      // Cylinder barrels, joined to each other, with honed bores
      extrude(withHoles(trace(blend(4, ...bores.map((x) => circle(x, 0, barrel))), plan), bores.map((x) => circleLoop(x, 0, L.boreRadius, 128))), 'y', boreBottom, deck, {
        chamferStart: 1, chamferEnd: 0.5,
        finish: (p, n) => (p.y > deck - 1 && n.y > 0.5 ? 1 : Math.abs(n.y) < 0.9 && bores.some((x) => Math.hypot(p.x - x, p.z) < L.boreRadius + 0.6) ? 2 : 0),
      }),
      extrude(drains.flatMap((d) => trace(cut(grow(d, 4), d), plan)), 'y', drainBottom, jacketFloor - 11),
    ]
  }

  function crankcase(): BufferGeometry[] {
    const shell = extrude(trace(cut(overlap(caseOuter, halfPlane(0, 1, jacketFloor - 12)), caseInner), face), 'x', front, rear, { finish: at('y', sump) })
    const holes = S.sumpBolts.map(([x, z]) => circleLoop(x, z, 3.5, 32))
    const bosses = S.sumpBolts.map(([x, z]) => circle(x, z, 8.5))
    const edge = wide + 7
    const frame = cut(blend(5, box(front - 8, rear + 8, -edge, edge, 6), ...bosses), box(front + 7, rear - 7, -wide + wall, wide - wall, 4))
    return [shell, extrude(withHoles(trace(frame, plan), holes), 'y', sump, sump + 11, { chamferStart: 0.6, chamferEnd: 1, finish: at('y', sump) })]
  }

  function bulkheads(): BufferGeometry[] {
    const windows = [-1, 1].map((s) => circle(s * 47, 72, 9))
    const shape = cut(overlap(grow(caseInner, 2), halfPlane(0, 1, jacketFloor - 10), halfPlane(0, -1, 36)), box(-53.5, 53.5, -60, 0), circle(0, 0, L.mainBore), ...windows)
    const seat: Finish = (p, n) => ((Math.abs(n.x) < 0.3 && Math.hypot(p.y, p.z) < L.mainBore + 0.5) || (Math.abs(p.y) < 0.4 && n.y < -0.9) ? 1 : 0)
    const web = extrude(trace(shape, face), 'x', -L.bulkhead, L.bulkhead, { chamferStart: 0.8, chamferEnd: 0.8, finish: seat })
    return L.mainX.map((x) => moved(drill(web,
      ...[-1, 1].map((s) => moved(rod('y', L.dim('main-bolt-thread') / 2 + 0.05, -10, 58, 0, 1, 24), 0, 0, s * mainBoltZ)),
      ...bores.filter((b) => Math.abs(b - x) < L.spacing).map((b) => moved(rod('y', L.boreRadius + 1.4, boreBottom - 30, 150, 0, 0, 96), b - x, 0, 0))), x, 0, 0))
  }

  function endPlates(): BufferGeometry[] {
    const below = halfPlane(0, 1, deck)
    const above = halfPlane(0, -1, -sump)
    const pocket = S.pocket ? [circle(S.pocket.z, S.pocket.y, S.pocket.r + 7)] : []
    const outline = overlap(blend(8, silhouette, box(-top, top, 130, deck + 20, 6), ...pocket, ...S.frontBolts.map(([z, y]) => circle(z, y, 9)), ...S.frontPins.map(([z, y, r]) => circle(z, y, r + 4.5))), below, above)
    const holes = [...S.frontBolts.map(([z, y]) => circleLoop(z, y, 3.4, 32)), ...S.frontPins.map(([z, y, r]) => circleLoop(z, y, r, 32))]
    const clear = circle(0, 0, S.frontHole)
    const pinPads = S.frontPins.map(([z, y, r]) => circle(z, y, r + 4.5))
    const wallPlate = extrude(withHoles(trace(cut(outline, clear), face), holes), 'x', front - 5, front + 1)
    const edge = blend(5, cut(outline, grow(outline, -9)), ...S.frontBolts.map(([z, y]) => circle(z, y, 9)), circle(0, 0, S.frontHole + 9), ...pinPads, ...pocket)
    const rim = extrude(withHoles(trace(cut(overlap(edge, outline), clear), face), holes), 'x', front - 10, front - 4, { chamferStart: 0.8, finish: at('x', front - 10) })
    const spokes = [...S.frontBolts.filter(([, y]) => y < 170), ...S.frontPins.map(([z, y]): Point => [z, y])].map(([z, y]) => {
      const r = Math.hypot(z, y)
      return bar([(z / r) * (S.frontHole + 7), (y / r) * (S.frontHole + 7)], [z, y], 2.4)
    })
    const ribs = extrude(withHoles(trace(overlap(cut(join(...spokes), clear, ...S.frontPins.map(([z, y, r]) => circle(z, y, r + 0.5)), ...S.frontBolts.map(([z, y]) => circle(z, y, 4))), outline), face), []), 'x', front - 8, front - 4, { chamferStart: 1.4 })

    const lugs = S.bellBolts.map(([z, y]) => circle(z, y, 13))
    const arc = mirrorU(polygon([[0, deck - 6], [64, deck - 6], [108, 166], [134, 96], [132, 10], [110, sump + 4], [0, sump + 4]], 3))
    const gaps = mirrorU(polygon([[96, 132], [108, 96], [104, 66], [95, 92]], 6))
    const bell = overlap(blend(12, arc, silhouette, ...lugs), below, above)
    const seal = circle(0, 0, 52)
    const bellHoles = S.bellBolts.map(([z, y]) => circleLoop(z, y, 6.2, 40))
    const sealHoles = Array.from({ length: 6 }, (_, i) => circleLoop(59 * Math.sin((i + 0.5) * 1.0472), 59 * Math.cos((i + 0.5) * 1.0472), 2.9, 16))
    const rearWall = extrude(withHoles(trace(cut(bell, seal, gaps), face), bellHoles), 'x', rear - 1, rear + 6)
    const stars = S.bellBolts.map(([z, y]) => {
      const r = Math.hypot(z, y)
      return bar([(z / r) * 64, (y / r) * 64], [z * 0.93, y * 0.93], 2.6)
    })
    const raised = overlap(blend(5, cut(bell, grow(bell, -11)), ...lugs.map((l) => grow(l, -1)), circle(0, 0, 67), ...stars, cut(grow(gaps, 6), gaps)), bell)
    const rearRim = extrude(withHoles(trace(cut(raised, seal, gaps), face), [...bellHoles, ...sealHoles]), 'x', rear + 5, rear + 12, { chamferEnd: 0.8, finish: at('x', rear + 12) })
    const out = [wallPlate, rim, ribs, rearWall, rearRim]
    if (S.pocket) out.push(moved(rod('x', S.pocket.r + 5, front, front + S.pocket.depth + 5, 0, 0, 64), 0, S.pocket.y, S.pocket.z))
    return out
  }

  function details(): { solids: BufferGeometry[]; tools: BufferGeometry[] } {
    const solids: BufferGeometry[] = []
    const tools: BufferGeometry[] = []
    // Upright ribs at every main bearing and between them, and two long ones along the crankcase
    const band = overlap(cut(grow(silhouette, 6), grow(silhouette, -2.5)), halfPlane(0, 1, deck - 10), halfPlane(0, -1, -sump - 4))
    const sides: Outline = (z) => 52 - Math.abs(z)
    const full = trace(overlap(band, sides), face)
    const short = trace(overlap(band, sides, halfPlane(0, 1, 112)), face)
    for (let i = -4; i <= 4; i++) {
      const x = i * 44
      if (x - 4 < front || x + 4 > rear) continue
      solids.push(moved(extrude(i % 2 ? short : full, 'x', -2.5, 2.5, { chamferStart: 0.9, chamferEnd: 0.9 }), x))
    }
    for (const y of [44, 106]) {
      const z = wallAt(y)
      for (const s of [-1, 1]) solids.push(extrude(trace(box(front + 1, rear - 1, Math.min(s * (z - 3), s * (z + 6)), Math.max(s * (z - 3), s * (z + 6)), 1.4), plan), 'y', y - 2.5, y + 2.5, { chamferStart: 0.8, chamferEnd: 0.8 }))
    }
    // Slanted ribs in the flat part of the crankcase
    for (const s of [-1, 1]) for (const [a, b] of [[[-172, sump + 14], [-92, 38]], [[-4, 38], [-84, sump + 14]], [[4, 38], [84, sump + 14]], [[172, sump + 14], [92, 38]]] as [Point, Point][]) {
      const z = [s * (wide - 2.5), s * (wide + 4)].sort((p, q) => p - q) as Point
      solids.push(extrude(trace(bar(a, b, 2.3), plan), 'z', z[0], z[1], { chamferStart: 0.8, chamferEnd: 0.8 }))
    }
    for (const [side, s] of [['intake', 1], ['exhaust', -1]] as const) for (const [x, y, reach, r = 10.5] of S.bosses[side]) {
      const from = wallAt(y) - 4
      const tip = reach > 60 ? reach : wallAt(y) + reach
      const g = revolve([[0, from], [r + 1.5, from], [r, tip - 1], [r - 1, tip], [0, tip]], 'z', { segments: 36, finish: (p, n) => (n.z > 0.5 && p.z > tip - 1.2 ? 1 : 0) })
      const hole = rod('z', 4.05, tip - 20, tip + 30, 0, 1, 24)
      for (const k of [g, hole]) {
        if (s < 0) k.rotateY(Math.PI)
        k.translate(x, y, 0)
      }
      solids.push(g)
      tools.push(hole)
    }
    for (const p of S.pads) {
      const near = Math.min(...[p.bounds[2] + 8, p.bounds[3] - 8].map((y) => wallAt(y))) - 5
      const span = [p.s * near, p.s * p.to].sort((a, b) => a - b) as Point
      const pad = extrude(trace(p.outline, p.bounds), 'z', span[0], span[1], { ...(p.s > 0 ? { chamferEnd: 1 } : { chamferStart: 1 }), finish: at('z', p.s * p.to) })
      // Nothing of it may stand inside the crankcase
      solids.push(drill(pad, extrude(trace(overlap(caseInner, halfPlane(0, 1, jacketFloor - 12)), face), 'x', front, rear)))
      for (const [x, y, r] of p.holes) tools.push(moved(rod('z', r, Math.min(p.s * (p.to - 24), p.s * (p.to + 6)), Math.max(p.s * (p.to - 24), p.s * (p.to + 6)), 0, 1, 28), x, y, 0))
    }
    for (const [x, z] of S.sumpBolts) tools.push(moved(rod('y', 3.5, sump - 2, sump + 20, 0, 1, 24), x, 0, z))
    return { solids, tools }
  }

  return () => {
    const up = upper()
    const barrels = up.splice(-2)
    const d = details()
    const tunnels = S.tunnels ?? []
    const open = [
      ...d.tools, ...(S.tools ?? []),
      // Screws at both ends also pass the flange for the sump
      ...[...S.frontPins, ...S.frontBolts.map(([z, y]) => [z, y, 3.4] as const)].map(([z, y, r]) => moved(rod('x', r, front - 14, front, 0, 1, 24), 0, y, z)),
      ...Array.from({ length: 6 }, (_, i) => moved(rod('x', 2.9, rear + 4, rear + 14, 0, 1, 16), 0, 59 * Math.cos((i + 0.5) * 1.0472), 59 * Math.sin((i + 0.5) * 1.0472))),
      ...(S.lowThreads ?? []).map(([x, z]) => moved(rod('y', 4.05, -40, -4, 0, 1, 24), x, 0, z)),
      ...headBolts.map(([x, z]) => moved(rod('y', L.dim('head-bolt-thread') / 2 + 0.3, deck - 54, deck + 1, 0, 1, 32), x, 0, z)),
      extrude(drains.flatMap((o) => trace(o, plan)), 'y', drainBottom - 10, deck + 1),
      ...(S.pocket ? [moved(rod('x', S.pocket.r, front - 12, front + S.pocket.depth, 0, 1, 64), 0, S.pocket.y, S.pocket.z)] : []),
      ...tunnels.map((t) => moved(rod('x', t.r, t.from, t.to, 0, 1, 56), 0, t.y, t.z)),
    ]
    const tubes = tunnels.map((t) => moved(rod('x', t.r + 5, Math.max(front, t.from), Math.min(rear, t.to + 5), 0, 0, 56), 0, t.y, t.z))
    return { shell: drill(weld([...up, ...crankcase(), ...endPlates(), ...d.solids, ...tubes, ...(S.solids ?? [])]), ...open), inside: drill(weld([...barrels, ...bulkheads()]), ...open) }
  }
}
