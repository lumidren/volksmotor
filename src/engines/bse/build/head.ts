import { BufferGeometry, Matrix4, Vector3 } from 'three'
import { bolt } from '../../../core/geometry/bolt'
import { bar, blend, box, circle, circleLoop, cut, join, polygon, trace, withHoles, type Point } from '../../../core/geometry/outline'
import { drill, extrude, moved, revolve, rod, set, sweep, tube, weld, type Finish } from '../../../core/geometry/solid'
import { dim } from '../facts'
import { chamberShape } from './chamber'
import { camBearings, camJournal, camStud, drainHalf, drainX, drainZ, hand, joint, layout as L, plugAxis, screws, toothed, top, valveX, type ValveSide } from './layout'
import { portPath } from './routes'

const { headBottom: low, headTop: high, front, rear, camZ, valveZ } = top
const face = [-130, 130, 190, 420] as const
const plan = [-260, 260, -150, 150] as const
const bores = L.cylinders.map((c) => L.cylinderX(c))
const boltZ = dim('head-bolt-offset')
const water = { low: 229, high: 262 }
/** Floor of the room for the valve gear, where the oil runs back. */
export const deckFloor = 271
/** Outside of the head on the exhaust side and on the intake side. */
export const sides = { exhaust: -79.5, intake: 68 }
const valves: readonly ValveSide[] = [top.intake, top.exhaust]
const pivotZ = top.intake.drive.pivot[0]
const pivotY = top.intake.drive.pivot[1]

// ------------------------------------------------------------ passages

/** Radius of a port: from just inside the valve seat to the joint. */
const portRadius = (v: ValveSide) => (t: number) => v.radius - 2.1 + (joint[v.name].r - v.radius + 2.1) * Math.min(1, t * 1.6)
/** Turns a shape built along +y onto the axis of the spark plug. */
const toPlug = new Matrix4().makeRotationX(Math.acos(plugAxis.dy))
const alongPlug = (g: BufferGeometry, h: number) => moved(g, h * plugAxis.x, plugAxis.y, plugAxis.z, toPlug)
/** Distance from the tip of the plug to its seat in the head. */
export const plugSeat = 22

/** Everything that is cut out around one cylinder at x = 0. h is 1 for cylinders 1 and 2, -1 for their mirror images. */
function cylinderTools(h: 1 | -1): BufferGeometry[] {
  const out: BufferGeometry[] = [
    extrude(trace((x, z) => chamberShape(h * x, z), [-60, 60, -60, 60], 0.8, 0.01), 'y', low - 3, top.intake.faceY),
    alongPlug(revolve([[0, -9], [7.03, -9], [7.03, plugSeat], [11.5, plugSeat + 1], [11.5, 120], [0, 120]], 'y', { finish: 1, segments: 44 }), h),
  ]
  // Coolant coming up from the block
  for (const k of [-1, 1]) for (const s of [-1, 1]) out.push(moved(rod('y', 3.6, low - 4, water.low + 3, 0, 0, 20), k * 27, 0, s * 40))
  // Threads for the intake manifold, and nothing may stand out beyond its joint
  for (const [dx, dy] of [[9, -25], [-23, 24]] as const) out.push(moved(rod('z', 3.6, joint.intake.z - 24, joint.intake.z + 3, 0, 1, 24), h * (top.intake.x + dx), joint.intake.y + dy, 0))
  for (const v of valves) {
    const r = v.radius
    const x = h * v.x
    const at = (g: BufferGeometry) => moved(g, x, v.faceY, valveZ)
    // Seat cut at 45 degrees, just wide enough for the valve
    out.push(at(revolve([[0, -6], [r + 0.5, -6], [r + 0.5, 0], [r + 0.05, 0.6], [r + 0.05, 1.45], [r - 2.05, 3.55], [r - 2.05, 7], [0, 7]], 'y', { finish: 1, segments: 64 })))
    out.push(sweep(portPath(v, x, 14), portRadius(v), 28))
    // Guide bore, spring seat and lifter bore
    out.push(at(rod('y', v.stem + 0.03, 8, 90, 0, 1, 32)))
    out.push(at(tube('y', 5.6, 13.2, top.springSeat, 130, 0, 1, 40)))
    out.push(moved(rod('y', 6.04, pivotY - 29.8, high + 2, 0, 1, 32), x, 0, pivotZ))
  }
  return out
}

/** Places where the cover screws into the frame, and the frame into the head, as [x, z]. */
export const frameStuds: Point[] = camBearings.map(([x]) => Math.min(x, 172.6)).flatMap((x): Point[] => [[x, camZ - camStud], [x, camZ + camStud]])

/** Holes between the cylinders and at the ends. */
function otherTools(): BufferGeometry[] {
  const out: BufferGeometry[] = []
  for (const x of L.mainX) {
    for (const s of [-1, 1]) {
      out.push(moved(revolve([[0, low - 4], [5.6, low - 4], [5.6, top.boltSeat], [11, top.boltSeat], [11, high + 4], [0, high + 4]], 'y', { finish: 1, segments: 36 }), x, 0, s * boltZ))
    }
  }
  for (const x of drainX) out.push(extrude(trace(bar([x - drainHalf, drainZ], [x + drainHalf, drainZ], 4.2), plan), 'y', low - 4, deckFloor + 6))
  // Bearings of the camshaft, the seat of its seal and the free room behind the last bearing
  out.push(moved(rod('x', camJournal + 0.03, front - 4, 180, 0, 1, 72), 0, high, camZ))
  out.push(moved(rod('x', 20, front - 4, front + 8, 0, 1, 64), 0, high, camZ))
  out.push(moved(rod('x', senderDisc.r + 2, 179.5, senderDisc.x + 4, 0, 0.5, 64), 0, high, camZ))
  // Hall sender in the end wall
  out.push(moved(rod('x', 6.05, 180, rear + 4, 0, 1, 32), 0, hall.y, hall.z), moved(rod('x', 2.6, rear - 8, rear + 4, 0, 1, 20), 0, hall.y, hall.z + 17))
  // Coolant outlet at the flywheel end
  out.push(moved(rod('x', 12, rear - 20, rear + 4, 0, 0, 44), 0, outletY, 0))
  // Threads
  for (const [x, y] of screws.intake) out.push(moved(rod('z', 3.55, joint.intake.z - 24, joint.intake.z + 3, 0, 1, 24), x, y, 0))
  for (const [x, y] of screws.exhaust) out.push(moved(rod('z', 3.55, joint.exhaust.z - 3, joint.exhaust.z + 22, 0, 1, 24), x, y, 0))
  for (const [z, y] of screws.connection) out.push(moved(rod('x', 3.05, rear - 18, rear + 3, 0, 1, 24), 0, y, z))
  for (const [z, y] of screws.guard) out.push(moved(rod('x', 3.05, front - 3, front + 16, 0, 1, 24), 0, y, z))
  out.push(moved(rod('x', 4.05, front - 3, front + 20, 0, 1, 28), 0, toothed.tensioner.centre[1], toothed.tensioner.centre[0]))
  for (const [x, z] of frameStuds) out.push(moved(rod('y', 4.05, high - 26, high + 3, 0, 1, 24), x, 0, z))
  return out
}
export const outletY = 246
/** Disc with windows behind the last bearing of the camshaft, and the Hall sender that reads it. */
export const senderDisc = { x: 183, r: 30 }
export const hall = { z: 10, y: high - 13 }

// ------------------------------------------------------------ solids

const wall = { out: sides.exhaust, in: sides.intake }
const outer = polygon([[wall.out + 1.5, low + 1.5], [wall.out + 1.5, high - 1.5], [wall.in - 1.5, high - 1.5], [wall.in - 1.5, low + 1.5]], 1.5)
const waterRoom = polygon([[-64, water.low + 2], [-66, water.high - 2], [58, water.high - 2], [58, water.low + 2]], 2)
const gearRoom = polygon([[-71, deckFloor + 3], [-71, high + 10], [59, high + 10], [59, deckFloor + 3]], 3)

const machined: Finish = (p, n) => {
  if (Math.abs(n.y) > 0.7 && (p.y < low + 1 || p.y > high - 0.6)) return 1
  return Math.abs(n.x) > 0.7 && (p.x < front + 1 || p.x > rear - 1) ? 1 : 0
}

/** Chamber, ports, guides and seats of one cylinder, at x = 0. */
export function buildHeadCylinder(h: 1 | -1): BufferGeometry {
  const solids: BufferGeometry[] = [
    rod('y', 36, water.low - 3, top.intake.faceY + 9, 2, 0, 64),
    sweep([24, 44, 62].map((d) => new Vector3(h * plugAxis.x, plugAxis.y + plugAxis.dy * d - 1, plugAxis.z + plugAxis.dz * d)), 15, 36),
  ]
  for (const v of valves) {
    const x = h * v.x
    const at = (g: BufferGeometry) => moved(g, x, v.faceY, valveZ)
    solids.push(sweep(portPath(v, x, 0).slice(1, -2), (t) => portRadius(v)(t) + 4, 28))
    solids.push(at(rod('y', 6.6, 14, top.springSeat + 11, 1, 0, 32)))
    solids.push(at(rod('y', 14.8, top.springSeat - 10, top.springSeat + 0.01, 0, 0, 40)))
    solids.push(moved(rod('y', 9.6, deckFloor - 8, pivotY - 5, 1, (p, n) => (n.y > 0.8 && p.y > pivotY - 6 ? 1 : 0), 36), x, 0, pivotZ))
  }
  const beyond = extrude(trace(box(-60, 60, 200, 330), [-80, 80, 180, 350], 4), 'z', joint.intake.z - 0.05, 200)
  return drill(weld(solids), ...cylinderTools(h), beyond)
}

/** Outer casting, and what lies inside it between the cylinders. The cylinders themselves are `buildHeadCylinder`. */
export function buildHead(): { shell: BufferGeometry; inside: BufferGeometry } {
  const inner: BufferGeometry[] = []
  const solids: BufferGeometry[] = [
    extrude(trace(cut(outer, waterRoom, gearRoom), face), 'x', front + 9, rear - 7, { finish: machined, steps: 29 }),
    extrude(trace(outer, face), 'x', front, front + 9, { chamferStart: 0.8, finish: machined }),
    extrude(trace(outer, face), 'x', rear - 7, rear, { chamferEnd: 0.8, finish: machined }),
  ]
  for (const x of L.mainX) for (const s of [-1, 1]) inner.push(moved(rod('y', 11.2, water.low - 3, top.boltSeat + 0.01, 0, 0, 40), x, 0, s * boltZ))
  // Walls that carry the camshaft
  const pedestal = trace(polygon([[camZ - 32, deckFloor - 3], [camZ - 31, high], [camZ + 31, high], [camZ + 32, deckFloor - 3]]), face)
  for (const [x, half] of camBearings) inner.push(extrude(pedestal, 'x', x - half, x + half, { finish: machined, chamferStart: 0.6, chamferEnd: 0.6 }))
  for (const x of drainX) inner.push(extrude(trace(bar([x - drainHalf, drainZ], [x + drainHalf, drainZ], 6.4), plan), 'y', low + 2, deckFloor + 1))
  // Threads that reach into the water need their own columns
  for (const [z, y] of screws.connection) solids.push(moved(rod('x', 7, rear - 21, rear - 2, 1, 0, 28), 0, y, z))
  for (const [z, y] of screws.guard) solids.push(moved(rod('x', 7, front + 2, front + 18, 1, 0, 28), 0, y, z))

  solids.push(moved(rod('x', 8.5, front + 2, front + 23, 1, 0, 32), 0, toothed.tensioner.centre[1], toothed.tensioner.centre[0]))

  // Faces for the two manifolds, one pad for each port
  for (const v of valves) {
    const j = joint[v.name]
    const list: Point[] = screws[v.name]
    const inward = v.name === 'intake' ? -1 : 1
    const from = v.name === 'intake' ? wall.in - 4 : wall.out + 4
    const pads = L.cylinders.map((c, i) => {
      const x = valveX(c, v)
      const own = list.slice(i * 2, i * 2 + 2)
      return blend(7, circle(x, j.y, j.r + 6), ...own.flatMap(([a, b]) => [circle(a, b, 7.5), bar([x, j.y], [a, b], 5)]))
    })
    const g = extrude(trace(join(...pads), [-200, 200, 200, 330]), 'z', Math.min(from, j.z), Math.max(from, j.z), {
      ...(inward > 0 ? { chamferStart: 0.8 } : { chamferEnd: 0.8 }),
      finish: (q, n) => (Math.abs(n.z) > 0.8 && Math.abs(q.z - j.z) < 1 ? 1 : 0),
    })
    solids.push(g)
    for (const [x, y] of list) solids.push(moved(rod('z', 7.5, Math.min(from, j.z + inward * 25), Math.max(from, j.z + inward * 25), 0.5, 0, 28), x, y, 0))
  }
  const cutters = [...L.cylinders.flatMap((c) => cylinderTools(hand(c)).map((t) => moved(t, L.cylinderX(c)))), ...otherTools()]
  const finish = (list: BufferGeometry[]) => drill(weld(list), ...cutters)
  return { shell: finish(solids), inside: finish(inner) }
}

export function buildHeadGasket(): BufferGeometry {
  const half = dim('block-half-width-deck')
  const outline = box(-L.halfLength, L.halfLength, -half - 10.5, half - 0.5, 8)
  const sheet = withHoles(trace(cut(outline, ...drainX.map((x) => bar([x - drainHalf, drainZ], [x + drainHalf, drainZ], 4.6))), plan), [
    ...bores.map((b) => circleLoop(b, 0, L.boreRadius + 0.6, 128)),
    ...L.mainX.flatMap((x) => [circleLoop(x, boltZ, 5.8, 36), circleLoop(x, -boltZ, 5.8, 36)]),
    ...bores.flatMap((b) => [-1, 1].flatMap((k) => [-1, 1].map((s) => circleLoop(b + k * 27, s * 40, 3.2, 20)))),
  ])
  return extrude(sheet, 'y', L.deck + 0.02, L.deck + top.gasket - 0.02)
}

export function buildHeadBolts(): BufferGeometry {
  const one = bolt({ thread: 10, length: top.boltSeat - L.deck + 76, head: 13.5, headHeight: 9, flange: 19, points: 12 })
  // The bolt tool builds along +y with the head below; turn it over
  const over = one.applyMatrix4(new Matrix4().makeRotationX(Math.PI))
  return set(L.mainX.flatMap((x) => [-1, 1].map((s) => moved(over, x, top.boltSeat + 0.02, s * boltZ))))
}
