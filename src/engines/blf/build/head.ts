import { BufferGeometry, CatmullRomCurve3, Matrix4, Vector3 } from 'three'
import { bolt } from '../../../core/geometry/bolt'
import { bar, blend, box, circle, circleLoop, cut, overlap, polygon, trace, withHoles, type Point } from '../../../core/geometry/outline'
import { weld, set, drill, extrude, moved, revolve, rod, sweep, tube, type Finish } from '../../../core/geometry/solid'
import { dim } from '../facts'
import { roofLines, roofHeight } from './chamber'
import { drainX, drainZ, layout as L, screws, top, type ValveSide } from './layout'
import { timing } from './timingLayout'

const { headBottom: low, headTop: high, front, rear } = top
const face = [-130, 130, 190, 420] as const
const plan = [-260, 260, -150, 150] as const
const bores = L.cylinders.map((c) => L.cylinderX(c))
const boltZ = dim('head-bolt-offset')
const water = { low: 229, high: 262 }
const deckFloor = 272

/** Everything a valve needs is laid out along its own axis: y runs up the stem, 0 is the valve face. */
const along = (v: ValveSide, x: number) => new Matrix4().makeTranslation(x, v.faceY, v.faceZ).multiply(new Matrix4().makeRotationX(v.s * top.tilt))
const placed = (g: BufferGeometry, m: Matrix4) => g.applyMatrix4(m)
const point = (v: ValveSide, x: number, up: number) => new Vector3(0, up, 0).applyMatrix4(along(v, x))

const valves = [top.intake, top.exhaust].flatMap((v) => [-1, 1].map((k) => ({ v, x: k * v.x, k })))

// ------------------------------------------------------------ passages

export const ports = {
  intake: { y: 276, z: -104, half: 12, r: 11.2 },
  exhaust: { y: 252, z: 84, half: 9, r: 11 },
}
function portPath(v: ValveSide, bore: number, k: number, beyond: number): Vector3[] {
  const p = ports[v.name]
  const x = bore + k * v.x
  const to = new Vector3(bore + k * p.half, p.y, p.z)
  const from = point(v, x, 4)
  const bend = point(v, x, 17)
  const before = to.clone().add(new Vector3(0, v.name === 'intake' ? -9 : -1, -v.s * 26))
  const curve = new CatmullRomCurve3([from, bend, before, to], false, 'centripetal').getSpacedPoints(18)
  return [...curve, to.clone().add(new Vector3(0, 0, v.s * beyond))]
}
const portRadius = (v: ValveSide) => (t: number) => v.radius - 2.1 + (ports[v.name].r - v.radius + 2.1) * Math.min(1, t * 1.6)

/** Middle line of the injector: down and inwards, below the intake port. */
export const injectorAxis = { from: new Vector3(0, 217.4, -34.5), direction: new Vector3(0, 0.407, -0.9135) }
const injectorAt = (bore: number, distance: number) => injectorAxis.from.clone().addScaledVector(injectorAxis.direction, distance).add(new Vector3(bore, 0, 0))

/** Everything that is cut out around one cylinder, for a cylinder at x = 0. */
function cylinderTools(): BufferGeometry[] {
  const out: BufferGeometry[] = []
  const b = 0
  {
    // Combustion chamber: pent roof inside the bore
    const roofPoints = polygon([[roofLines.intakeEdge - 6, low - 2], [roofLines.intakeEdge, low], [roofLines.ridge, low + roofHeight(roofLines.ridge)], [roofLines.exhaustEdge, low], [roofLines.exhaustEdge + 6, low - 2]])
    const prism = extrude(trace(roofPoints, face, 0.7, 0.005), 'x', -38, 38)
    // Trim the prism to the bore with a ring around it
    const ring = tube('y', L.boreRadius - 0.1, 70, low - 10, low + 30, 0, 1, 96)
    out.push(moved(drill(prism, ring), b, 0, 0))
    // Spark plug: thread, seat and the long well above it
    out.push(moved(revolve([[0, low + 12], [7.03, low + 12], [7.03, low + 30], [11.5, low + 31], [11.5, high + 5], [0, high + 5]], 'y', { finish: 1 }), b, 0, 0))
    // Injector: narrow at the tip, wide at the outside
    const inj = revolve([[0, -8], [4.1, -8], [4.1, 15], [8.3, 16], [8.3, 44], [11.4, 46], [11.4, 96], [0, 96]], 'y', { finish: 1, segments: 40 })
    const turnTo = new Matrix4().makeRotationX(-Math.acos(injectorAxis.direction.y))
    out.push(placed(inj, new Matrix4().makeTranslation(b, injectorAxis.from.y, injectorAxis.from.z).multiply(turnTo)))
    // Coolant coming up from the block
    for (const k of [-1, 1]) for (const s of [-1, 1]) out.push(moved(rod('y', 3.6, low - 4, water.low + 3, 0, 0, 20), b + k * 27, 0, s * 40))
  }
  for (const { v, x, k } of valves) {
    const r = v.radius
    const m = along(v, x)
    // Seat cut at 45 degrees, just wide enough for the valve
    out.push(placed(revolve([[0, -6], [r + 0.5, -6], [r + 0.5, 0], [r + 0.05, 0.6], [r + 0.05, 1.45], [r - 2.05, 3.55], [r - 2.05, 7], [0, 7]], 'y', { finish: 1, segments: 64 }), m))
    out.push(sweep(portPath(v, 0, k, 14), portRadius(v), 24))
    // Guide bore, spring seat and lifter bore
    out.push(placed(rod('y', v.stem + 0.03, 8, 90, 0, 1, 32), m))
    out.push(placed(tube('y', 5.6, 13.2, top.springSeat, 110, 0, 1, 40), m))
    out.push(moved(rod('y', 6.04, 281, high + 2, 0, 1, 32), x, 0, v.drive.pivot[0]))
  }
  return out
}

/** Holes between the cylinders and at the ends. */
function otherTools(): BufferGeometry[] {
  const out: BufferGeometry[] = []
  for (const x of L.mainX) {
    for (const s of [-1, 1]) {
      out.push(moved(revolve([[0, low - 4], [5.6, low - 4], [5.6, top.boltSeat], [11, top.boltSeat], [11, high + 4], [0, high + 4]], 'y', { finish: 1, segments: 36 }), x, 0, s * boltZ))
    }
  }
  for (const x of drainX) out.push(extrude(trace(bar([x - 12, drainZ], [x + 12, drainZ], 4.2), plan), 'y', low - 4, deckFloor + 3))
  // Coolant outlet at the flywheel end, for the distribution housing
  out.push(moved(rod('x', 10, rear - 20, rear + 4, 0, 0, 40), 0, 250, -26))
  // Coolant from the block passes through the head to the same housing
  out.push(moved(rod('y', 4.6, low - 4, 231, 0, 0, 24), 170.5, 0, -10), moved(rod('x', 6, 165, rear + 4, 0, 0, 28), 0, 229, -10))
  // Exhaust gas for the recirculation valve, taken from cylinder 4
  out.push(moved(rod('x', 7, 128, rear + 4, 0, 0, 32), 0, 251, 62))
  // Pins for the two chain rails
  for (const [z, y] of [timing.pivot, timing.guidePins[0]!]) out.push(moved(rod('x', 3.42, front - 3, front + 12, 0, 1, 28), 0, y, z))
  // Threads for manifolds and distribution housing
  for (const [x, y] of screws.intake) out.push(moved(rod('z', 3.05, -106, -78, 0, 1, 24), x, y, 0))
  for (const [x, y] of screws.exhaust) out.push(moved(rod('z', 3.3, 66, 86, 0, 1, 24), x, y, 0))
  for (const [z, y] of screws.distribution) out.push(moved(rod('x', 3.05, rear - 18, rear + 3, 0, 1, 24), 0, y, z))
  // Camshaft housing bolts
  for (const [x, z] of housingBolts) out.push(moved(rod('y', 3.05, high - 24, high + 3, 0, 1, 20), x, 0, z))
  return out
}

export const housingBolts: Point[] = [-176, -102, -62, -20, 20, 62, 102, 165].flatMap((x): Point[] => [[x, -84], [x, 80]])

// ------------------------------------------------------------ solids

const outer = polygon([[-66, low + 1.5], [-70, 216], [-96, 228], [-99, 236], [-99, 300], [-91, high - 1.5], [86, high - 1.5], [78.5, 302], [78.5, low + 1.5]], 1.5)
const waterRoom = polygon([[-56, water.low + 2], [-84, 247], [-84, water.high - 2], [60, water.high - 2], [60, water.low + 2]], 2)
const gearRoom = polygon([[-88, deckFloor + 3], [-88, 298], [-79, high + 10], [74, high + 10], [70, 300], [70, deckFloor + 3]], 3)

const machined: Finish = (p, n) => {
  if (Math.abs(n.y) > 0.7 && (p.y < low + 1 || p.y > high - 0.6)) return 1
  return Math.abs(n.x) > 0.7 && (p.x < front + 1 || p.x > rear - 1) ? 1 : 0
}

/** Chamber, ports, guides and seats of one cylinder, at x = 0. */
export function buildCylinder(): BufferGeometry {
  const solids: BufferGeometry[] = []
  solids.push(rod('y', 33, water.low - 3, low + roofHeight(roofLines.ridge) + 7, 2, 0, 64))
  solids.push(rod('y', 14.4, water.low - 3, high, 0, machined, 56))
  solids.push(sweep([injectorAt(0, 30), injectorAt(0, 52), injectorAt(0, 71)], 14.5, 36))
  for (const { v, x, k } of valves) {
    const m = along(v, x)
    const path = portPath(v, 0, k, 0)
    solids.push(sweep(path.slice(4, -3), (t) => portRadius(v)(t) + 4.2, 24))
    solids.push(placed(rod('y', 6.6, 14, top.springSeat + 12, 1, 0, 32), m))
    solids.push(placed(rod('y', 14.8, top.springSeat - 10, top.springSeat + 0.01, 0, 0, 40), m))
    solids.push(moved(rod('y', 9.6, deckFloor - 6, 306, 1, (p, n) => (n.y > 0.8 && p.y > 305 ? 1 : 0), 36), x, 0, v.drive.pivot[0]))
  }
  const cutters = cylinderTools()
  return drill(weld(solids), ...cutters)
}

/** Outer casting, and what lies inside it between the cylinders. The cylinders themselves are `buildCylinder`. */
export function buildHead(): { shell: BufferGeometry; inside: BufferGeometry } {
  const inner: BufferGeometry[] = []
  const solids: BufferGeometry[] = [
    extrude(trace(cut(outer, waterRoom, gearRoom), face), 'x', front + 13, rear - 11, { finish: machined, steps: 29 }),
    extrude(trace(outer, face), 'x', front, front + 13, { chamferStart: 0.8, finish: machined }),
    extrude(trace(outer, face), 'x', rear - 11, rear, { chamferEnd: 0.8, finish: machined }),
  ]
  // Strip along the middle that closes against the camshaft housing
  solids.push(extrude(trace(box(front + 8, rear - 6, -4, 4, 0), plan), 'y', high - 13, high, { finish: machined, chamferStart: 1 }))
  for (const x of L.mainX) for (const s of [-1, 1]) inner.push(moved(rod('y', 11.2, water.low - 3, top.boltSeat + 0.01, 0, 0, 40), x, 0, s * boltZ))
  for (const [x, z] of housingBolts) {
    solids.push(moved(rod('y', 7.4, high - 34, high, 0, machined, 28), x, 0, z))
  }
  for (const x of drainX) inner.push(extrude(trace(bar([x - 12, drainZ], [x + 12, drainZ], 8.6), plan), 'y', low + 2, deckFloor + 1))

  // Flanges for the manifolds, with a raised machined face
  const flange = (v: ValveSide, from: number, to: number) => {
    const p = ports[v.name]
    const studs: Point[] = v.s < 0 ? screws.intake : screws.exhaust
    const shape = overlap(blend(7, ...bores.map((b) => bar([b - p.half, p.y], [b + p.half, p.y], p.r + 7)), ...studs.map(([x, y]) => circle(x, y, 7.5)), bar([bores[0]! - 20, p.y], [bores[3]! + 20, p.y], 6)), box(-178, 178, 190, 340))
    const g = extrude(withHoles(trace(shape, [-200, 200, 200, 330]), studs.map(([x, y]) => circleLoop(x, y, v.s < 0 ? 3.05 : 3.3, 24))), 'z', Math.min(from, to), Math.max(from, to), {
      ...(v.s < 0 ? { chamferStart: 0.8 } : { chamferEnd: 0.8 }),
      finish: (q, n) => (Math.abs(n.z) > 0.8 && Math.abs(q.z - to) < 1 ? 1 : 0),
    })
    return g
  }
  solids.push(flange(top.intake, -95, -104), flange(top.exhaust, 75, 84))
  const own = cylinderTools()
  const cutters = [...bores.flatMap((b) => own.map((t) => moved(t, b))), ...otherTools()]
  const finish = (list: BufferGeometry[]) => drill(weld(list), ...cutters)
  return { shell: finish(solids), inside: finish(inner) }
}

export function buildHeadGasket(): BufferGeometry {
  const half = { in: -dim('block-half-width-deck') + 0.5, ex: dim('block-half-width-deck') + 10.5 }
  const outline = box(-L.halfLength, L.halfLength, half.in, half.ex, 8)
  const sheet = withHoles(trace(cut(outline, ...drainX.map((x) => bar([x - 12, drainZ], [x + 12, drainZ], 4.6))), plan), [
    ...bores.map((b) => circleLoop(b, 0, L.boreRadius + 0.6, 128)),
    ...L.mainX.flatMap((x) => [circleLoop(x, boltZ, 5.8, 36), circleLoop(x, -boltZ, 5.8, 36)]),
    ...bores.flatMap((b) => [-1, 1].flatMap((k) => [-1, 1].map((s) => circleLoop(b + k * 27, s * 40, 3.2, 20)))),
    circleLoop(170.5, -10, 4.4, 24),
  ])
  const y = L.deck
  const plate = extrude(sheet, 'y', y + 0.02, y + top.gasket - 0.02)
  return plate
}

export function buildHeadBolts(): BufferGeometry {
  const reach = 76
  const one = bolt({ thread: 10, length: top.boltSeat - L.deck + reach, head: 13.5, headHeight: 9, flange: 19, points: 12 })
  // The bolt tool builds along +y with the head below; turn it over
  const over = one.applyMatrix4(new Matrix4().makeRotationX(Math.PI))
  return set(L.mainX.flatMap((x) => [-1, 1].map((s) => moved(over, x, top.boltSeat + 0.02, s * boltZ))))
}
