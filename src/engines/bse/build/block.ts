import { BufferGeometry, Vector3 } from 'three'
import {
  bar, blend, box, circle, circleLoop, cut, grow, halfPlane, join, mirrorU, overlap, polygon, trace, withHoles,
  type Outline, type Point,
} from '../../../core/geometry/outline'
import { weld, drill, extrude, moved, revolve, rod, tube, type Finish } from '../../../core/geometry/solid'
import { dim } from '../facts'
import { ancillaryFace, chainPivot, coolantPump as C, drainHalf, drainX, drainZ, filterFace, guardPosts, layout as L, mainBore, oilWays, screws, senderWheel as S } from './layout'

const wall = dim('block-wall')
const barrel = L.boreRadius + dim('bore-wall')
const jacket = barrel + dim('jacket-width')
const skin = jacket + wall
const deck = L.deck
const jacketFloor = deck - dim('jacket-depth')
const boreBottom = deck - dim('bore-length')
const floorBottom = jacketFloor - 14
const sump = -dim('block-skirt-depth')
const wide = dim('block-half-width-sump')
const top = dim('block-half-width-deck')
const boltZ = dim('head-bolt-offset')
const end = L.halfLength
const bores = L.cylinders.map((c) => L.cylinderX(c))

const plan = [-240, 240, -170, 170] as const
const face = [-190, 190, -120, 260] as const

const boreUnion = (r: number): Outline => join(...bores.map((x) => circle(x, 0, r)))

/** Machined where a face points along the given axis and lies on the given plane. */
const machinedAt =
  (axis: 'x' | 'y' | 'z', ...planes: number[]): Finish =>
  (p: Vector3, n: Vector3) =>
    Math.abs(n[axis]) > 0.6 && planes.some((v) => Math.abs(p[axis] - v) < 1.2) ? 1 : 0

// ---------------------------------------------------------------- upper block

/** Oil drains from the head to the crankcase on the exhaust side. */
const drains = drainX.map((x) => bar([x - drainHalf, drainZ], [x + drainHalf, drainZ], 4.2))
const drainBottom = 62

function upperBlock(): BufferGeometry[] {
  const boltColumns = L.mainX.flatMap((x) => [circle(x, boltZ, 11.5), circle(x, -boltZ, 11.5)])
  const ends = [box(-end, -end + 9, -top - 4, top - 6, 5), box(end - 9, end, -top - 4, top - 6, 5)]
  const body = overlap(
    blend(9, ...bores.map((x) => circle(x, 0, skin)), ...boltColumns, ...ends, ...drains.map((d) => grow(d, 4.5))),
    box(-end, end, -130, 130),
  )
  const flange = blend(6, box(-end, end, -top - 11, top, 9), ...boltColumns)
  const water = blend(3, ...bores.map((x) => circle(x, 0, jacket)))
  const boltHoles = L.mainX.flatMap((x) => [circleLoop(x, boltZ, 5.3, 32), circleLoop(x, -boltZ, 5.3, 32)])
  const layer = (shape: Outline, from: number, to: number, holes: Point[][], more = {}) =>
    extrude(withHoles(trace(shape, plan), holes), 'y', from, to, more)
  const plain = cut(body, water, ...drains)

  return [
    layer(cut(body, boreUnion(L.boreRadius + 3), ...drains), floorBottom, jacketFloor, []),
    layer(plain, jacketFloor, 140, []),
    layer(plain, 140, deck - 13, boltHoles),
    layer(cut(flange, water, ...drains), deck - 13, deck, boltHoles, { chamferEnd: 0.8, finish: machinedAt('y', deck) }),
    // Cylinder barrels, joined to each other, with honed bores
    extrude(
      withHoles(trace(blend(4, ...bores.map((x) => circle(x, 0, barrel))), plan), bores.map((x) => circleLoop(x, 0, L.boreRadius, 128))),
      'y', boreBottom, deck,
      {
        chamferStart: 1,
        chamferEnd: 0.5,
        finish: (p, n) => {
          if (p.y > deck - 1 && n.y > 0.5) return 1
          return Math.abs(n.y) < 0.9 && bores.some((x) => Math.hypot(p.x - x, p.z) < L.boreRadius + 0.6) ? 2 : 0
        },
      },
    ),
    // Oil drain channels below the deck area
    extrude(
      drains.flatMap((d) => trace(cut(grow(d, 4), d), plan)),
      'y', drainBottom, floorBottom + 1,
    ),
  ]
}

// ------------------------------------------------------------------ crankcase

const halfCase = polygon([[0, 130], [skin - 10, 130], [skin - 10, 106], [74 - 10, 76], [wide - 10, 34], [wide - 10, sump], [wide - 10, sump - 40], [0, sump - 40]], 10)
const caseOuter = overlap(mirrorU(halfCase), halfPlane(0, -1, -sump))
const caseInner = mirrorU(grow(halfCase, -wall))
/** The whole side view of the block: crankcase with the cylinder part on top. */
const silhouette = blend(14, caseOuter, box(-skin, skin, 90, deck - 13))

function crankcase(): BufferGeometry[] {
  const openRoom = join(caseInner, box(-wide + wall, wide - wall, sump - 20, sump + 10))
  let shell = extrude(trace(cut(overlap(caseOuter, halfPlane(0, 1, floorBottom)), openRoom), face), 'x', -end, end, {
    finish: machinedAt('y', sump),
  })
  const drainCutters = extrude(drains.flatMap((d) => trace(d, plan)), 'y', drainBottom - 8, floorBottom + 8)
  shell = drill(shell, drainCutters)

  // Sump flange with its row of bolt holes
  const edge = wide + 11
  const flangeHoles: Point[][] = [-1, 1].flatMap((side) =>
    Array.from({ length: 7 }, (_, i) => circleLoop(-168 + i * 56, side * (wide + 4.5), 3.3, 32)),
  )
  const bosses = [-1, 1].flatMap((side) => Array.from({ length: 7 }, (_, i) => circle(-168 + i * 56, side * (wide + 4.5), 8)))
  const frame = cut(blend(5, box(-end, end + 10, -edge + 4, edge - 4, 6), ...bosses), box(-end + 6, end - 6, -wide + wall, wide - wall, 4))
  const flange = extrude(withHoles(trace(frame, plan), flangeHoles), 'y', sump, sump + 9, {
    chamferStart: 0.6, chamferEnd: 1, finish: machinedAt('y', sump),
  })
  return [shell, flange]
}

const oilPumpLegs = 64
/** The legs of the oil pump stand a little behind the middle of the first bearing wall, clear of the end wall. */
export const pumpLegShift = 2.5
/** Inner walls that carry the crankshaft. */
function bulkheads(): BufferGeometry[] {
  const t = L.bulkhead
  const windows = [-1, 1].map((s) => circle(s * 44, 62, 9.5))
  const shape = cut(
    overlap(grow(caseInner, 2), halfPlane(0, 1, floorBottom + 2), halfPlane(0, -1, 34)),
    box(-47.5, 47.5, -70, 0),
    circle(0, 0, mainBore),
    ...windows,
  )
  const seat: Finish = (p, n) =>
    (Math.abs(n.x) < 0.3 && Math.hypot(p.y, p.z) < mainBore + 0.5) || (Math.abs(p.y) < 0.4 && n.y < -0.9) ? 1 : 0
  const web = extrude(trace(shape, face), 'x', -t, t, { chamferStart: 0.8, chamferEnd: 0.8, finish: seat })
  return L.mainX.map((x) => {
    const tools = [
      moved(rod('y', 5.05, -10, 56, 0, 1, 24), 0, 0, L.mainBoltZ),
      moved(rod('y', 5.05, -10, 56, 0, 1, 24), 0, 0, -L.mainBoltZ),
      // Threads for the legs of the oil pump
      ...(x === L.mainX[0] ? [-1, 1].map((s) => moved(rod('y', 4.05, -46, -14, 0, 1, 24), pumpLegShift, 0, s * oilPumpLegs)) : []),
      ...bores.filter((b) => Math.abs(b - x) < L.spacing).map((b) => moved(rod('y', L.boreRadius + 1.4, 69, 140, 0, 0, 96), b - x, 0, 0)),
    ]
    return moved(drill(web, ...tools), x, 0, 0)
  })
}

// ------------------------------------------------------------------ end faces

const bellBolts: Point[] = [[-66, 196], [-112, 160], [-139, 92], [-136, 8], [-112, -50], [66, 196], [112, 160], [139, 92], [136, 8], [112, -50]]
const below = (y: number) => halfPlane(0, 1, y)
const above = (y: number) => halfPlane(0, -1, -y)
/** Screws of the sealing flange and of the coolant pump, as [z, y]. */
export const flangeScrews: Point[] = [[-50, 46], [50, 46], [-58, 4], [58, 4], [-58, -44], [58, -44]]
export const pumpScrews: Point[] = [[C.z, C.y + 43], [C.z + 38, C.y - 21], [C.z - 37, C.y - 22]]

/** Room for the coolant pump, open at the pulley end, and the suction room behind it with the seat of the thermostat. */
function pumpRoom(): { solids: BufferGeometry[]; tools: BufferGeometry[] } {
  const at = (g: BufferGeometry) => moved(g, 0, C.y, C.z)
  const ears = thermostatScrews.map(([x, y]) => circle(x, y, 8.5))
  const seat = blend(7, circle(C.thermostatX, C.y, 32), ...ears)
  const lugs = extrude(trace(blend(6, circle(C.z, C.y, C.r + C.wall), ...pumpScrews.map(([z, y]) => circle(z, y, 8))), face), 'x', -end, -end + 16, { finish: machinedAt('x', -end) })
  return {
    solids: [
      at(rod('x', C.r + C.wall, -end, C.to, 2, machinedAt('x', -end), 72)),
      lugs,
      // Web that ties the pump room to the side of the block
      extrude(trace(polygon([[jacket + 1.5, 104], [C.z, C.y - C.r - 3], [C.z, C.y + C.r + 3], [jacket + 1.5, 184]], 2), face), 'x', -end, C.to - 2, { finish: machinedAt('x', -end) }),
      moved(rod('z', 30, 84, C.thermostatFace - 10, 0, 0, 56), C.thermostatX, C.y, 0),
      extrude(trace(seat, plan), 'z', C.thermostatFace - 12, C.thermostatFace, { chamferStart: 1, finish: machinedAt('z', C.thermostatFace) }),
    ],
    tools: [
      at(rod('x', C.r, -end - 5, C.divider - 3, 0, 1, 72)),
      at(rod('x', 15, C.divider - 6, C.divider + 8, 0, 1, 48)),
      at(rod('x', C.r - 1, C.divider + 3, C.to - 7, 3, 0, 64)),
      // Into the water jacket of the first cylinder
      moved(rod('z', 8.5, 20, C.z, 0, 0, 32), -176, C.y - 7, 0),
      // Seat of the thermostat and the end of the coolant pipe
      moved(revolve([[0, 70], [22.5, 70], [22.5, C.thermostatFace - 7], [28.05, C.thermostatFace - 7], [28.05, C.thermostatFace + 4], [0, C.thermostatFace + 4]], 'z', { segments: 64, finish: 1 }), C.thermostatX, C.y, 0),
      moved(rod('x', pipeEnd.r, C.to - 20, C.to + 4, 0, 1, 40), 0, pipeEnd.y, pipeEnd.z),
      ...thermostatScrews.map(([x, y]) => moved(rod('z', 3.05, C.thermostatFace - 16, C.thermostatFace + 4, 0, 1, 24), x, y, 0)),
      ...pumpScrews.map(([z, y]) => moved(rod('x', 3.05, -end - 4, -end + 15, 0, 1, 24), 0, y, z)),
    ],
  }
}
/** [x, y] on the face of the thermostat seat */
export const thermostatScrews: Point[] = [[C.thermostatX - 27, C.y + 24], [C.thermostatX + 27, C.y - 24]]
/** Hole for the steel pipe that brings the coolant back. */
export const pipeEnd = { y: 148, z: 94, r: 11.6 }

function endPlates(): BufferGeometry[] {
  // Pulley end: a closed wall with a machined face around the crankshaft for the sealing flange
  const outline = overlap(
    blend(8, silhouette, box(-top - 11, top, 120, deck + 20, 6), ...screws.bracket.map(([z, y]) => circle(z, y, 12))),
    below(deck), above(sump),
  )
  const throughChain = blend(6, circle(0, 0, 33), box(-48.5, 48.5, sump - 20, 0))
  const holes = [...flangeScrews, chainPivot, ...guardPosts].map(([z, y]) => circleLoop(z, y, 3.05, 24))
  const frontWall = extrude(withHoles(trace(cut(outline, throughChain), face), holes), 'x', -end, -end + 7, { finish: machinedAt('x', -end) })
  const threads = [chainPivot, ...guardPosts].map(([z, y]) => moved(tube('x', 3.05, 7, -end, -end + 9, 0, machinedAt('x', -end), 28), 0, y, z))
  // Raised pads for the engine bracket
  const pads = screws.bracket.map(([z, y]) => moved(tube('x', 4.2, 12, -end - 14, -end + 24, 0.8, (p, n) => (n.x < -0.8 && p.x < -end - 13 ? 1 : 0), 40), 0, y, z))

  // Flywheel end: closed wall, ring for the crank seal, and the flange for the gearbox
  const lugs = bellBolts.map(([z, y]) => circle(z, y, 13))
  const arc = mirrorU(polygon([[0, 196], [60, 196], [106, 160], [132, 92], [129, 8], [106, -50], [0, -50]], 3))
  const gaps = mirrorU(polygon([[92, 128], [104, 92], [98, 66], [87, 94]], 7))
  const bell = overlap(blend(12, arc, silhouette, box(-top - 11, top, 120, deck + 20, 6), ...lugs), below(deck), above(sump))
  const seal = circle(0, 0, 50)
  const bellHoles = bellBolts.map(([z, y]) => circleLoop(z, y, 5.6, 40))
  const sealHoles = Array.from({ length: 6 }, (_, i) => circleLoop(57.5 * Math.sin((i + 0.5) * 1.0472), 57.5 * Math.cos((i + 0.5) * 1.0472), 2.9, 16))
  const rearWall = extrude(withHoles(trace(cut(bell, seal, gaps), face), bellHoles), 'x', end, end + 6)
  const spokes = bellBolts.map(([z, y]): Outline => {
    const r = Math.hypot(z, y)
    return bar([(z / r) * 62, (y / r) * 62], [z * 0.93, y * 0.93], 2.6)
  })
  const raised = overlap(blend(5, cut(bell, grow(bell, -11)), ...lugs.map((l) => grow(l, -1)), circle(0, 0, 65), ...spokes, cut(grow(gaps, 6), gaps)), bell)
  const rearRim = extrude(withHoles(trace(cut(raised, seal, gaps), face), [...bellHoles, ...sealHoles]), 'x', end + 5, end + 12, {
    chamferEnd: 0.8, finish: machinedAt('x', end + 12),
  })
  return [frontWall, ...threads, ...pads, rearWall, rearRim]
}

// ------------------------------------------------------------ ribs and bosses

/** Distance of the outer wall from the centre at a given height. */
function wallAt(y: number): number {
  let lo = 40
  let hi = 130
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) / 2
    if (silhouette(mid, y) < 0) lo = mid
    else hi = mid
  }
  return lo
}

function details(): BufferGeometry[] {
  const out: BufferGeometry[] = []
  // Upright ribs that follow the side of the block at every main bearing
  const ribBand = overlap(cut(grow(silhouette, 7), grow(silhouette, -2.5)), halfPlane(0, 1, deck - 10), halfPlane(0, -1, -sump - 4))
  const between = [-176, -132, -88, -44, 0, 44, 88, 132, 172]
  const footBand = overlap(cut(grow(silhouette, 2.2), grow(silhouette, -2.5)), halfPlane(0, 1, deck - 10), halfPlane(0, -1, -sump - 4))
  const sides: Outline = (z) => 51 - Math.abs(z)
  const bands = trace(overlap(ribBand, sides), face)
  const shortBands = trace(overlap(ribBand, sides, halfPlane(0, 1, 118)), face)
  const feet = trace(overlap(footBand, sides), face)
  const shortFeet = trace(overlap(footBand, sides, halfPlane(0, 1, 118)), face)
  for (const x of between) {
    const main = Math.abs(x) % 88 === 0
    out.push(moved(extrude(main ? bands : shortBands, 'x', -2.4, 2.4, { chamferStart: 0.9, chamferEnd: 0.9 }), x))
    out.push(moved(extrude(main ? feet : shortFeet, 'x', -4.6, 4.6, { chamferStart: 1.8, chamferEnd: 1.8 }), x))
  }
  // Long ribs along the skirt
  const long = (y: number, reach: number, x0: number, x1: number) => {
    const z = wallAt(y)
    for (const s of [-1, 1]) {
      const inner = s * (z - 3)
      const outer = s * (z + reach)
      out.push(extrude(trace(box(x0, x1, Math.min(inner, outer), Math.max(inner, outer), 1.4), plan), 'y', y - 2.4, y + 2.4, { chamferStart: 0.8, chamferEnd: 0.8 }))
    }
  }
  long(30, 6, -end + 1, end - 1)
  long(104, 6, -end + 1, end - 1)

  // Slanted ribs in the flat part of the skirt
  for (const s of [-1, 1]) {
    for (const [a, b] of [[[-160, -48], [-84, 28]], [[-4, 28], [-80, -48]], [[4, 28], [80, -48]], [[160, -48], [84, 28]]] as [Point, Point][]) {
      const z = [s * (wide - 2.5), s * (wide + 4)].sort((p, q) => p - q) as Point
      out.push(extrude(trace(bar(a, b, 2.3), plan), 'z', z[0], z[1], { chamferStart: 0.8, chamferEnd: 0.8 }))
    }
  }

  // Gussets that brace the gearbox flange
  for (const [at, reach, length] of [[150, 104, 62], [92, 128, 84], [6, 128, 58]] as const) {
    for (const s of [-1, 1]) {
      // The speed sender sits beside the lowest one on the front
      const y = at === 6 && s > 0 ? -26 : at
      const z = wallAt(y) - 3
      const shape = polygon([[end + 2, s * z], [end + 2, s * reach], [end - 4, s * reach], [end - length, s * (z + 4)], [end - length, s * z]], 1.5)
      out.push(extrude(trace(shape, plan), 'y', y - 3, y + 3, { chamferStart: 1, chamferEnd: 1 }))
    }
  }

  // Threaded bosses for brackets, pump, knock sensor and coolant pipe
  const threads: BufferGeometry[] = []
  const boss = (x: number, y: number, side: -1 | 1, reach: number, r = 10.5, hole = 4.2) => {
    const start = wallAt(y) - 3.5
    // A large value is the distance of the machined face from the middle of the engine
    const tip = reach > 60 ? reach : wallAt(y) + reach
    const length = tip - start
    const profile: Point[] = [
      [0, 0], [r + 1.5, 0], [r, length - 1], [r - 1, length], [hole + 0.8, length], [hole, length - 0.8], [hole, Math.max(3.5, length - 20)], [0, Math.max(3, length - 22)],
    ]
    const solid = bossSolid(profile, length)
    if (side < 0) solid.rotateY(Math.PI)
    threads.push(moved(rod('z', hole, tip - 20, tip + 30, 0, 1, 24), x, y, 0))
    if (side < 0) threads[threads.length - 1]!.translate(0, 0, -2 * tip - 10)
    out.push(solid.translate(x, y, side * start))
  }
  const front: [number, number, number, number?][] = [
    ...screws.ancillary.map(([x, y]): [number, number, number, number] => [x, y, ancillaryFace, 12]),
    ...screws.filter.map(([x, y]): [number, number, number, number] => [x, y, filterFace, 11]),
    [knockBoss.x, knockBoss.y, knockBoss.reach, 12], ...coilScrews.map(([x, y]): [number, number, number, number] => [x, y, coilFace, 9]), [-20, 30, 9, 9], [150, 44, 9, 9], [60, -36, 8, 8.5], [-60, -36, 8, 8.5],
  ]
  const back: [number, number, number, number?][] = [
    [-150, 88, 16], [-112, 58, 14], [-82, 126, 14, 11], [-44, 62, 14], [-30, 24, 9], [44, 62, 14], [26, 24, 9], [82, 126, 14, 11], [124, 60, 14], [150, 92, 14], [60, -36, 8, 8.5], [-60, -36, 8, 8.5],
  ]
  for (const [x, y, reach, r] of front) boss(x, y, 1, reach, r)
  for (const [x, y, reach, r] of back) boss(x, y, -1, reach, r)
  // Ribs must not run across the screw holes
  for (const s of [-1, 1]) for (let i = 0; i < 7; i++) threads.push(moved(rod('y', 3.3, sump - 2, sump + 18, 0, 1, 24), -168 + i * 56, 0, s * (wide + 4.5)))
  out.splice(0, out.length, ...out.map((g) => drill(g, ...threads)))

  // Frame around the two oil ways to the filter bracket
  const padShape = blend(6, box(34, 86, 62, 86, 8), ...screws.filter.map(([x, y]) => circle(x, y, 10)), bar([30, 44], [90, 104], 6), bar([90, 44], [30, 104], 6))
  out.push(
    drill(extrude(withHoles(trace(padShape, plan), oilWays.map(([x, y]) => circleLoop(x, y, 6, 28))), 'z', wallAt(104) - 2, filterFace, { chamferEnd: 1, finish: machinedAt('z', filterFace) }),
      ...screws.filter.map(([x, y]) => moved(rod('z', 4.2, filterFace - 20, filterFace + 4, 0, 1, 24), x, y, 0))),
  )
  return out
}

function bossSolid(profile: Point[], length: number): BufferGeometry {
  return revolve(profile, 'z', {
    segments: 36,
    finish: (p, n) => ((n.z > 0.5 && p.z > length - 1.2) || (Math.hypot(p.x, p.y) < 5 && Math.abs(n.z) < 0.5) ? 1 : 0),
  })
}

/** Machined face of the knock sensor: place and reach above the wall. */
export const knockBoss = { x: -44, y: 112, reach: 13, tip: () => wallAt(112) + 13 }
/** Screws of the bracket for the ignition transformer. */
export const coilScrews: Point[] = [[-8, 177], [38, 177]]
export const coilFace = 84
/** Hole for the speed sender, above the wheel on the crankshaft. */
export const senderAt = { y: 8, face: () => wallAt(8) + 9 }

/** Threads in the pulley end that reach through more than one wall. */
const endHoles = (): BufferGeometry[] => [
  ...[...flangeScrews, ...guardPosts].map(([z, y]) => moved(rod('x', 3.05, -end - 4, -end + 8.5, 0, 1, 24), 0, y, z)),
  moved(rod('x', 3.05, -end - 4, -end + 13, 0, 1, 24), 0, chainPivot[1], chainPivot[0]),
  ...Array.from({ length: 6 }, (_, i) => moved(rod('x', 2.95, end + 5, end + 15, 0, 1, 24), 0, 57.5 * Math.cos((i + 0.5) * 1.0472), 57.5 * Math.sin((i + 0.5) * 1.0472))),
  ...screws.bracket.map(([z, y]) => moved(rod('x', 4.2, -end - 20, -end + 8.5, 0, 1, 28), 0, y, z)),
]
/** Threads in the front: x, y, distance of the face, depth and radius. */
const frontThreads: [number, number, number, number, number][] = [
  ...screws.ancillary.map(([x, y]): [number, number, number, number, number] => [x, y, ancillaryFace, 13.5, 4.2]),
  ...screws.filter.map(([x, y]): [number, number, number, number, number] => [x, y, filterFace, 18.5, 4.2]),
  ...coilScrews.map(([x, y]): [number, number, number, number, number] => [x, y, coilFace, 12, 3.15]),
  [knockBoss.x, knockBoss.y, knockBoss.tip(), 11, 4.15],
]
/** Outer casting, and the cylinders and bearing walls inside it. */
export function buildBlock(): { shell: BufferGeometry; inside: BufferGeometry } {
  const upper = upperBlock()
  // The last two of the upper part are the cylinder barrels and the oil drains
  const barrels = upper.splice(-2)
  const room = pumpRoom()
  // The drains must be open all the way, also through ribs and on both sides of the bearing walls
  const open = extrude(drains.flatMap((d) => trace(d, plan)), 'y', drainBottom - 10, deck + 1)
  const sender = moved(rod('z', senderHole, 70, 130, 0, 1, 40), S.x + 1, senderAt.y, 0)
  const senderBoss = moved(rod('z', 14, wallAt(senderAt.y) - 4, senderAt.face(), 0.8, (_, n) => (n.z > 0.8 ? 1 : 0), 40), S.x + 1, senderAt.y, 0)
  const ends = endHoles()
  const bolts = L.mainX.flatMap((x) => [-1, 1].map((s) => moved(rod('y', 5.3, 138, deck + 3, 0, 1, 32), x, 0, s * boltZ)))
  const threads = frontThreads.map(([x, y, tip, deep, r]) => moved(rod('z', r, tip - deep, tip + 4, 0, 1, 24), x, y, 0))
  const shell = drill(weld([...upper, ...crankcase(), ...endPlates(), ...details(), ...room.solids, senderBoss, moved(rod('z', 7.5, wallAt(senderAt.y) - 4, senderAt.face(), 0.8, 0, 28), S.x - 18, senderAt.y, 0)]), open, sender, moved(rod('z', 2.55, senderAt.face() - 9, senderAt.face() + 4, 0, 1, 20), S.x - 18, senderAt.y, 0), ...room.tools, ...ends, ...bolts, ...threads)
  return { shell, inside: drill(weld([...barrels, ...bulkheads()]), open, sender, ...ends) }
}
export const senderHole = 9.05
