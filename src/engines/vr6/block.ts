import { BufferGeometry, Matrix4, type Vector3 } from 'three'
import { blend, box, circle, circleLoop, cut, grow, halfPlane, join, mirrorU, overlap, polygon, trace, withHoles, type Outline, type Point } from '../../core/geometry/outline'
import { drill, extrude, moved, revolve, rod, weld, type Finish } from '../../core/geometry/solid'
import { mainBoltZ } from './crank'
import type { Side, Vr } from './layout'

export interface VrBlockSpec {
  front: number
  rear: number
  sump: number
  wide: number
  wall: number
  frontHole: number
  /** Screws and pins in the front wall at the pulley end, as [z, y, radius] */
  frontPins: readonly (readonly [number, number, number])[]
  /** Pins in the wall behind the chains, as [z, y, radius] */
  rearPins: readonly (readonly [number, number, number])[]
  /** Openings in the wall behind the chains */
  rearOpen: readonly Outline[]
  bosses: Readonly<Record<'intake' | 'exhaust', readonly (readonly [number, number, number, number?])[]>>
  pads: readonly { s: Side; outline: Outline; bounds: readonly [number, number, number, number]; to: number; holes: readonly (readonly [number, number, number])[] }[]
  pocket?: { z: number; y: number; r: number; depth: number }
  sumpBolts: readonly Point[]
  lowThreads?: readonly Point[]
  solids: readonly BufferGeometry[]
  tools: readonly BufferGeometry[]
}

/** Three drains for the oil that comes back from the head, as [x, z]. They pass beside the outer row of head bolts. */
export const drainsOf = (L: Vr): Point[] => [-2, 0, 2].map((i) => [i * L.spacing + 5, -83.5])
export const drainR = 5.6
/** Middle of the coolant jacket around a cylinder */
export const jacketRadius = (L: Vr) => L.boreRadius + L.dim('bore-wall') + L.dim('jacket-width') / 2 - 0.1
/** Coolant rises into the head here */
export const waterHolesOf = (L: Vr): Point[] => L.cylinders.flatMap((c): Point[] => (L.rowOf(c) > 0 ? [-1, 1] : [-1]).map((k): Point => [L.cylinderX(c) + k * 0.6647 * jacketRadius(L), L.rowOf(c) * (L.rowZ + 0.7341 * jacketRadius(L))]))
export const headBoltsOf = (L: Vr): Point[] => L.boltX.flatMap((x): Point[] => [[x, -L.boltZ], [x, 0], [x, L.boltZ]])

/** Cast-iron block with two staggered rows of leaning bores, closed at the top. */
export function vrBlock(L: Vr, S: VrBlockSpec) {
  const { front, rear, sump, wide, wall } = S
  const deck = L.deck
  const face = [-230, 230, -140, deck + 20] as const
  const plan = [front - 30, rear + 30, -210, 170] as const
  const at = (axis: 'x' | 'y' | 'z', ...planes: number[]): Finish => (p: Vector3, n: Vector3) => (Math.abs(n[axis]) > 0.6 && planes.some((v) => Math.abs(p[axis] - v) < 1.2) ? 1 : 0)
  /** A rod along the axis of a cylinder, between two distances from its foot */
  const along = (c: number, r: number, from: number, to: number, finish: Finish = 0, segments = 96) => {
    const s = L.rowOf(c)
    const [fz, fy] = L.foot(s)
    return rod('y', r, from, to, 0, finish, segments).applyMatrix4(new Matrix4().makeTranslation(L.cylinderX(c), fy, fz).multiply(new Matrix4().makeRotationX(s * L.half)))
  }
  const slab = (from: number, to: number) => extrude(trace(box(-260, 260, from, to), [-270, 270, from - 5, to + 5], 5), 'x', front - 80, rear + 80)
  const barrel = L.boreRadius + L.dim('bore-wall')
  const jacket = barrel + L.dim('jacket-width')
  const jacketFloor = deck - L.dim('jacket-depth')
  const bottom = L.dim('bore-start')
  const bolts = headBoltsOf(L)
  const drains = drainsOf(L)

  // ------------------------------------------------------------ outline seen from the end
  const shoulder = L.axisZ(1, deck) + jacket + wall
  const half = polygon([[0, deck - 8], [shoulder - 8, deck - 8], [L.axisZ(1, jacketFloor) + jacket + wall - 8, jacketFloor - 4], [wide - 8, 62], [wide - 8, sump - 40], [0, sump - 40]], 8)
  const outer = overlap(mirrorU(half), halfPlane(0, -1, -sump), halfPlane(0, 1, deck))
  const innerHalf = polygon([[0, jacketFloor - 22], [L.axisZ(1, jacketFloor) + jacket - 16, jacketFloor - 22], [wide - wall - 8, 56], [wide - wall - 8, sump - 40], [0, sump - 40]], 8)
  const inner = mirrorU(innerHalf)
  const wallAt = (y: number) => {
    let [lo, hi] = [40, 180]
    for (let i = 0; i < 24; i++) {
      const mid = (lo + hi) / 2
      if (outer(mid, y) < 0) lo = mid
      else hi = mid
    }
    return lo
  }

  return () => {
    const tools: BufferGeometry[] = []
    const keep = [slab(deck, deck + 90), slab(-400, sump)]
    // ---------------------------------------------------------- walls and deck
    const hull = drill(extrude(trace(outer, face), 'x', front, rear, { finish: (p, n) => ((Math.abs(n.y) > 0.6 && Math.min(Math.abs(p.y - sump), Math.abs(p.y - deck)) < 1.2) || (Math.abs(n.x) > 0.6 && Math.min(Math.abs(p.x - front), Math.abs(p.x - rear)) < 1.2) ? 1 : 0) }), extrude(trace(inner, face), 'x', front + 8, rear - 8))
    // Flange at the top, wide enough for the outer row of head bolts
    const top = L.dim('block-half-width-deck')
    const flange = extrude(trace(blend(7, box(front, rear, -top, top, 9), ...bolts.map(([x, z]) => circle(x, z, 11))), plan), 'y', deck - 13, deck, { finish: at('y', deck) })
    const columns = bolts.filter(([, z]) => z !== 0).map(([x, z]) => moved(rod('y', 10.5, deck - 62, deck - 2, 0, 0, 32), x, 0, z))
    const webs = bolts.filter(([, z]) => z !== 0).map(([x, z]) => extrude(trace(box(x - 4, x + 4, Math.min(z, z - Math.sign(z) * 26), Math.max(z, z - Math.sign(z) * 26), 1), plan), 'y', deck - 60, deck - 2))
    const water = L.cylinders.map((c) => along(c, jacket, jacketFloor - 4, deck + 40, 0, 72))
    // ---------------------------------------------------------- foot for the sump
    const edge = wide + 7
    const foot = cut(blend(5, box(front - 6, rear + 6, -edge, edge, 6), ...S.sumpBolts.map(([x, z]) => circle(x, z, 8.5))), box(front + 8, rear - 8, -wide + wall, wide - wall, 4))
    const frame = extrude(withHoles(trace(foot, plan), S.sumpBolts.map(([x, z]) => circleLoop(x, z, 3.5, 32))), 'y', sump, sump + 11, { chamferEnd: 1, finish: at('y', sump) })
    // ---------------------------------------------------------- walls of the main bearings
    const webShape = cut(overlap(grow(inner, 2), halfPlane(0, -1, 36)), box(-56.5, 56.5, -60, 0), circle(0, 0, L.mainBore), ...[-1, 1].map((s) => circle(s * 52, 78, 9)))
    const seat: Finish = (p, n) => ((Math.abs(n.x) < 0.3 && Math.hypot(p.y, p.z) < L.mainBore + 0.5) || (Math.abs(p.y) < 0.4 && n.y < -0.9) ? 1 : 0)
    const web = extrude(trace(webShape, face), 'x', -L.bulkhead, L.bulkhead, { chamferStart: 0.8, chamferEnd: 0.8, finish: seat })
    const bulkheads = L.mainX.map((x) => moved(web.clone(), x))
    // ---------------------------------------------------------- ribs, bosses and pads outside
    const band = overlap(cut(grow(outer, 5), grow(outer, -2.5)), halfPlane(0, 1, deck - 14), halfPlane(0, -1, -sump - 4), (z) => 48 - Math.abs(z))
    const rib = trace(band, face)
    const ribs = [-3, -2, -1, 0, 1, 2, 3].map((i) => moved(extrude(rib, 'x', -2.5, 2.5, { chamferStart: 0.9, chamferEnd: 0.9 }), i * L.spacing + 12))
    const details: BufferGeometry[] = []
    for (const y of [40, 108]) for (const s of [-1, 1]) {
      const z = wallAt(y)
      details.push(extrude(trace(box(front + 1, rear - 1, Math.min(s * (z - 3), s * (z + 5)), Math.max(s * (z - 3), s * (z + 5)), 1.4), plan), 'y', y - 2.5, y + 2.5, { chamferStart: 0.8, chamferEnd: 0.8 }))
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
      details.push(g)
      tools.push(hole)
    }
    for (const p of S.pads) {
      const near = Math.min(...[p.bounds[2] + 8, p.bounds[3] - 8].map((y) => wallAt(y))) - 5
      const span = [p.s * near, p.s * p.to].sort((a, b) => a - b) as Point
      details.push(drill(extrude(trace(p.outline, p.bounds), 'z', span[0], span[1], { ...(p.s > 0 ? { chamferEnd: 1 } : { chamferStart: 1 }), finish: at('z', p.s * p.to) }), extrude(trace(inner, face), 'x', front, rear)))
      for (const [x, y, r] of p.holes) tools.push(moved(rod('z', r, Math.min(p.s * (p.to - 20), p.s * (p.to + 6)), Math.max(p.s * (p.to - 20), p.s * (p.to + 6)), 0, 1, 28), x, y, 0))
    }
    // ---------------------------------------------------------- end walls
    const pinPads = S.frontPins.map(([z, y, r]) => circle(z, y, r + 4.5))
    const pocket = S.pocket ? [circle(S.pocket.z, S.pocket.y, S.pocket.r + 7)] : []
    const plate = overlap(blend(8, outer, ...pinPads, ...pocket), halfPlane(0, 1, deck), halfPlane(0, -1, -sump))
    const rim = blend(5, cut(plate, grow(plate, -9)), circle(0, 0, S.frontHole + 9), ...pinPads, ...pocket)
    const ends = [
      extrude(trace(plate, face), 'x', front - 4, front + 1), extrude(trace(overlap(rim, plate), face), 'x', front - 9, front - 3, { chamferStart: 0.8, finish: at('x', front - 9) }),
      ...S.rearPins.map(([z, y, r]) => moved(rod('x', r + 4.5, rear - 7, rear, 0, 0, 28), 0, y, z)),
    ]
    if (S.pocket) ends.push(moved(rod('x', S.pocket.r + 5, front, front + S.pocket.depth + 5, 0, 0, 64), 0, S.pocket.y, S.pocket.z))
    // ---------------------------------------------------------- everything that is cut
    const clear = L.cylinders.map((c) => along(c, L.boreRadius + 1.4, -60, bottom + 1, 0, 64))
    tools.push(
      ...S.tools, moved(rod('x', S.frontHole, front - 20, front + 12, 0, 1, 72), 0, 0, 0), ...S.rearOpen.map((o) => extrude(trace(o, face), 'x', rear - 12, rear + 8)),
      ...S.frontPins.map(([z, y, r]) => moved(rod('x', r, front - 13, front + 4, 0, 1, 28), 0, y, z)), ...S.rearPins.map(([z, y, r]) => moved(rod('x', r, rear - 6, rear + 4, 0, 1, 28), 0, y, z)),
      ...bolts.map(([x, z]) => moved(rod('y', L.dim('head-bolt-thread') / 2 + 0.3, deck - 54, deck + 2, 0, 1, 32), x, 0, z)),
      ...waterHolesOf(L).map(([x, z]) => moved(rod('y', 3.3, deck - 16, deck + 2, 0, 0, 20), x, 0, z)),
      ...S.sumpBolts.map(([x, z]) => moved(rod('y', 3.5, sump - 2, sump + 20, 0, 1, 24), x, 0, z)),
      ...(S.pocket ? [moved(rod('x', S.pocket.r, front - 12, front + S.pocket.depth, 0, 1, 64), 0, S.pocket.y, S.pocket.z)] : []),
    )
    /** The drains run down inside the wall on the exhaust side */
    const drainShape = (by: number): Outline => join(...drains.map(([x, z]) => circle(x, z, drainR + by)))
    const drainWalls = extrude(trace(drainShape(4), plan), 'y', 58, deck - 2)
    /** Their lower ends open to the side, past the wall of the main bearing */
    const drainHoles = weld([extrude(trace(drainShape(0), plan), 'y', 50, deck + 2), extrude(trace(join(...drains.map(([x, z]) => circle(x + 9, z, drainR))), plan), 'y', 50, 80)])
    const centre = bolts.filter(([, z]) => z === 0).map(([x]) => moved(rod('y', 9.6, deck - 62, deck - 2, 0, 0, 32), x, 0, 0))
    const body = drill(weld([hull, flange, ...columns, ...webs]), ...water.map((w) => drill(w, slab(deck - 12, deck + 200))))
    const shell = drill(weld([body, frame, ...ribs, ...details, ...ends, drainWalls, ...S.solids]), ...keep.map((k) => k.clone()), ...tools.map((t) => t.clone()), ...L.cylinders.map((c) => along(c, barrel - 2, bottom - 30, deck + 60)), drainHoles)
    const barrels = L.cylinders.map((c) => drill(along(c, barrel, bottom, deck + 40, (p, n) => (p.y > deck - 1 && n.y > 0.5 ? 1 : 0)), slab(deck, deck + 90), along(c, L.boreRadius, -20, deck + 60, 2, 128)))
    const low = L.mainX.flatMap((x) => [-1, 1].map((s) => moved(rod('y', L.dim('main-bolt-thread') / 2 + 0.05, -10, 58, 0, 1, 24), x, 0, s * mainBoltZ)))
    const inside = drill(weld([...barrels, ...centre, ...bulkheads]), ...clear, ...L.cylinders.map((c) => along(c, L.boreRadius, -20, deck + 60, 2, 128)), ...low,
      ...(S.lowThreads ?? []).map(([x, z]) => moved(rod('y', 4.05, -40, -4, 0, 1, 24), x, 0, z)), ...tools.map((t) => t.clone()), drainHoles.clone())
    return { shell, inside }
  }
}
