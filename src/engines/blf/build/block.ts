import { BufferGeometry, Vector3 } from 'three'
import {
  bar, blend, box, circle, circleLoop, cut, grow, halfPlane, join, mirrorU, overlap, polygon, trace, withHoles,
  type Outline, type Point,
} from '../../../core/geometry/outline'
import { weld, drill, extrude, moved, revolve, rod, type Finish } from '../../../core/geometry/solid'
import { dim } from '../facts'
import { bracketFace, screws, drainX, drainZ, layout as L, mainBore } from './layout'
import { timing } from './timingLayout'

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
const drains = drainX.map((x) => bar([x - 12, drainZ], [x + 12, drainZ], 4.2))
const drainBottom = 62
const gallery = { z0: -79, z1: -59, low: 152, high: 188, deep: 130, deepTo: -48 }

function upperBlock(): BufferGeometry[] {
  const boltColumns = L.mainX.flatMap((x) => [circle(x, boltZ, 11.5), circle(x, -boltZ, 11.5)])
  const ends = [box(-end, -end + 11, -top + 6, top + 4, 5), box(end - 11, end, -top + 6, top + 4, 5)]
  const body = overlap(
    blend(9, ...bores.map((x) => circle(x, 0, skin)), ...boltColumns, ...ends, ...drains.map((d) => grow(d, 4.5))),
    box(-end, end, -130, 130),
  )
  const flange = blend(6, box(-end, end, -top, top + 11, 9), ...boltColumns)
  const water = blend(3, ...bores.map((x) => circle(x, 0, jacket)))

  // Coolant gallery along the intake side, deeper where the pump feeds it at the pulley end
  const channel = (x1: number): Outline =>
    join(box(-end - 40, x1, gallery.z0, gallery.z1, 5), ...bores.filter((x) => x < x1).map((x) => box(x - 20, x + 20, gallery.z1 - 8, -jacket + 8)))
  const skinTo = (x1: number) => box(-end + 20, x1 + wall, gallery.z0 - wall, -58, 9)
  const full = 142

  const boltHoles = L.mainX.flatMap((x) => [circleLoop(x, boltZ, 5.3, 32), circleLoop(x, -boltZ, 5.3, 32)])
  const layer = (shape: Outline, from: number, to: number, holes: Point[][], more = {}) =>
    extrude(withHoles(trace(shape, plan), holes), 'y', from, to, more)

  const plain = cut(body, water, ...drains)
  const openTo = (x1: number) => cut(blend(4, body, skinTo(x1)), blend(3, water, channel(x1)), ...drains)
  const shortened = (shape: Outline) => overlap(shape, halfPlane(-1, 0, -(gallery.deepTo + wall - 9)))
  const lid = (shape: Outline, from: number, to: number, more: object) => extrude(trace(cut(shape, grow(water, 2)), plan), 'y', from, to, more)

  return [
    layer(cut(body, boreUnion(L.boreRadius + 3), ...drains), floorBottom, jacketFloor, []),
    layer(plain, jacketFloor, gallery.deep, []),
    layer(openTo(gallery.deepTo), gallery.deep, gallery.low, boltHoles),
    layer(openTo(full), gallery.low, gallery.high, boltHoles),
    layer(plain, gallery.high, deck - 13, boltHoles),
    lid(skinTo(gallery.deepTo), gallery.deep - wall, gallery.deep, { chamferStart: 4 }),
    lid(shortened(skinTo(full)), gallery.low - wall, gallery.low, { chamferStart: 4 }),
    lid(skinTo(full), gallery.high, gallery.high + wall, { chamferEnd: 4 }),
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
    Array.from({ length: 7 }, (_, i) => circleLoop(-162 + i * 54, side * (wide + 4.5), 3.3, 32)),
  )
  const bosses = [-1, 1].flatMap((side) => Array.from({ length: 7 }, (_, i) => circle(-162 + i * 54, side * (wide + 4.5), 8)))
  const frame = cut(blend(5, box(-end - 8, end + 10, -edge + 4, edge - 4, 6), ...bosses), box(-end + 6, end - 6, -wide + wall, wide - wall, 4))
  const flange = extrude(withHoles(trace(frame, plan), flangeHoles), 'y', sump, sump + 9, {
    chamferStart: 0.6, chamferEnd: 1, finish: machinedAt('y', sump),
  })
  return [shell, flange]
}

/** Inner walls that carry the crankshaft. */
function bulkheads(): BufferGeometry[] {
  const t = L.bulkhead
  const windows = [-1, 1].map((s) => circle(s * 44, 62, 9.5))
  const shape = cut(
    overlap(grow(caseInner, 2), halfPlane(0, 1, floorBottom + 2), halfPlane(0, -1, 34)),
    box(-47.5, 47.5, -60, 0),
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
      ...(x === L.mainX[0] ? [-1, 1].map((s) => moved(rod('y', 4.05, -40, -8, 0, 1, 24), 0, 0, s * 68)) : []),
      ...bores.filter((b) => Math.abs(b - x) < L.spacing).map((b) => moved(rod('y', L.boreRadius + 1.4, 69, 140, 0, 0, 96), b - x, 0, 0)),
    ]
    return moved(drill(web, ...tools), x, 0, 0)
  })
}

// ------------------------------------------------------------------ end faces

const frontBolts: Point[] = [[-62, 198], [86, 196], [-60, 88], [88, 132], [-101, 30], [101, 30], [-101, -30], [101, -30]]
const bellBolts: Point[] = [[-66, 196], [-112, 160], [-139, 92], [-136, 8], [-112, -50], [66, 196], [112, 160], [139, 92], [136, 8], [112, -50]]
const below = (y: number) => halfPlane(0, 1, y)
const above = (y: number) => halfPlane(0, -1, -y)

function endPlates(): BufferGeometry[] {
  // Coolant pump housing: an open cup at the pulley end with a duct up into the gallery
  const pump = { z: -90, y: 124 }
  const pumpLugs = screws.coolantPump.map(([z, y]) => circle(z, y, 8))
  const pumpHoles = screws.coolantPump.map(([z, y]) => circleLoop(z, y, 3.05, 24))
  const cupRoom = blend(8, circle(pump.z, pump.y, 30), box(-92, -66, 128, gallery.high - 3, 7))
  const cup = extrude(trace(cut(grow(cupRoom, wall), cupRoom), face), 'x', -end - 4, -end + 26)
  const intoGallery = box(gallery.z0, -62, gallery.deep + 1, gallery.high - 4, 3)
  const cupBack = extrude(trace(cut(grow(cupRoom, wall), intoGallery, circle(-98, 120, 13)), face), 'x', -end + 20, -end + 26, { chamferEnd: 1.5 })
  const cupRim = extrude(withHoles(trace(cut(blend(5, grow(cupRoom, wall + 2.5), ...pumpLugs), cupRoom), face), pumpHoles), 'x', -end - 12, -end + 6, { chamferStart: 0.8, finish: machinedAt('x', -end - 12) })

  // Pulley end: a thin wall with a raised, machined edge for the timing cover
  const outline = overlap(
    blend(8, silhouette, box(-top, top + 11, 120, deck + 20, 6), polygon([[40, 140], [74, 128], [wide - 3, 44], [40, 44]], 3), ...frontBolts.map(([z, y]) => circle(z, y, 9))),
    below(deck), above(sump),
  )
  const clear = [circle(0, 0, 30.5), cupRoom]
  const pins: Point[] = [...timing.tensioner.bolts.map(([z, y]): Point => [z, y]), [timing.guidePins[1]![0], timing.guidePins[1]![1]], [40, 168], [52, 20]]
  const holes = frontBolts.map(([z, y]) => circleLoop(z, y, 3.6, 32))
  const pinHoles = pins.map(([z, y]) => circleLoop(z, y, 3.4, 32))
  const wallPlate = extrude(withHoles(trace(cut(outline, ...clear), face), [...holes, ...pinHoles]), 'x', -end - 5, -end)
  const edge = blend(
    5,
    cut(outline, grow(outline, -8)),
    ...frontBolts.map(([z, y]) => circle(z, y, 8.5)),
    circle(0, 0, 41),
    ...pins.map(([z, y]) => circle(z, y, 7.5)),
  )
  const rim = extrude(
    withHoles(trace(cut(overlap(edge, outline), ...clear), face), [...holes, ...pinHoles]),
    'x', -end - 12, -end - 4, { chamferStart: 0.8, finish: machinedAt('x', -end - 12) },
  )
  // Ribs that carry the crank load out to the bolts and the chain guides
  const ribs = join(
    ...[...pins, [-60, 88], [72, 132], [-92, 30], [92, 30], [-92, -30], [92, -30]].map(([z, y]): Outline => {
      const r = Math.hypot(z!, y!)
      return bar([(z! / r) * 38, (y! / r) * 38], [z!, y!], 2.6)
    }),
  )
  const ribPlate = extrude(trace(cut(ribs, ...clear, ...pins.map(([z, y]) => circle(z, y, 3.6)), ...frontBolts.map(([z, y]) => circle(z, y, 3.8))), face), 'x', -end - 9, -end - 4, { chamferStart: 1.6 })

  // Flywheel end: closed wall, ring for the crank seal, and the flange for the gearbox
  const lugs = bellBolts.map(([z, y]) => circle(z, y, 13))
  const arc = mirrorU(polygon([[0, 196], [60, 196], [106, 160], [132, 92], [129, 8], [106, -50], [0, -50]], 3))
  const gaps = mirrorU(polygon([[92, 128], [104, 92], [98, 66], [87, 94]], 7))
  const bell = overlap(blend(12, arc, silhouette, ...lugs), below(deck), above(sump))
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
  const threads = screws.coolantPump.map(([z, y]) => moved(rod('x', 3.05, -end - 14, -end + 4, 0, 1, 24), 0, y, z))
  return [...[wallPlate, rim, ribPlate, cup, cupBack, cupRim].map((g) => drill(g, ...threads)), rearWall, rearRim]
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
  const between = [-164, -123, -82, -41, 0, 41, 82, 123, 160]
  const footBand = overlap(cut(grow(silhouette, 2.2), grow(silhouette, -2.5)), halfPlane(0, 1, deck - 10), halfPlane(0, -1, -sump - 4))
  const sides: Outline = (z) => 51 - Math.abs(z)
  const bands = trace(overlap(ribBand, sides), face)
  const shortBands = trace(overlap(ribBand, sides, halfPlane(0, 1, 118)), face)
  const feet = trace(overlap(footBand, sides), face)
  const shortFeet = trace(overlap(footBand, sides, halfPlane(0, 1, 118)), face)
  for (const x of between) {
    const main = Math.abs(x) % 82 === 0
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
  long(104, 6, -end + 27, end - 1)

  // Slanted ribs in the flat part of the skirt
  for (const s of [-1, 1]) {
    for (const [a, b] of [[[-160, -48], [-84, 28]], [[-4, 28], [-80, -48]], [[4, 28], [80, -48]], [[160, -48], [84, 28]]] as [Point, Point][]) {
      const z = [s * (wide - 2.5), s * (wide + 4)].sort((p, q) => p - q) as Point
      out.push(extrude(trace(bar(a, b, 2.3), plan), 'z', z[0], z[1], { chamferStart: 0.8, chamferEnd: 0.8 }))
    }
  }

  // Gussets that brace the gearbox flange
  for (const [y, reach, length] of [[150, 104, 62], [92, 128, 84], [6, 128, 58]] as const) {
    for (const s of [-1, 1]) {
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
  const intake: [number, number, number, number?][] = [
    [-150, 88, 16], [-112, 58, 18], [-82, 92, 15], [-82, 4, 9, 9], [-40, 62, 18], [0, 96, 12], [0, 2, 9, 9], [44, 60, 20], [82, 90, 15], [82, 4, 9, 9], [122, 62, 16], [14, 124, 12, 12], [-60, -40, 8, 8.5], [60, -40, 8, 8.5],
  ]
  const exhaust: [number, number, number, number?][] = [
    ...screws.bracket.map(([x, y]): [number, number, number, number] => [x, y, bracketFace, 12]), [-82, 126, 18, 11], [-30, 86, 16], [-30, 24, 9], [26, 86, 16], [26, 24, 9], [82, 92, 14], [124, 60, 18], [60, -40, 8, 8.5], [-60, -40, 8, 8.5],
  ]
  for (const [x, y, reach, r] of intake) boss(x, y, -1, reach, r)
  for (const [x, y, reach, r] of exhaust) boss(x, y, 1, reach, r)
  // Ribs must not run across the screw holes
  for (const s of [-1, 1]) for (let i = 0; i < 7; i++) threads.push(moved(rod('y', 3.3, sump - 2, sump + 18, 0, 1, 24), -162 + i * 54, 0, s * (wide + 4.5)))
  out.splice(0, out.length, ...out.map((g) => drill(g, ...threads)))

  // Machined pad where the oil cooler sits, on the exhaust side
  const padShape = blend(4, box(-22, 74, 40, 74, 6), circle(-16, 46, 8), circle(68, 68, 8))
  const padZ = wallAt(40) + 5.5
  out.push(
    extrude(withHoles(trace(padShape, plan), [circleLoop(4, 57, 6, 28), circleLoop(48, 57, 6, 28)]), 'z', wallAt(74) - 2, padZ + 6, {
      chamferEnd: 1, finish: machinedAt('z', padZ + 6),
    }),
  )
  return out
}

function bossSolid(profile: Point[], length: number): BufferGeometry {
  return revolve(profile, 'z', {
    segments: 36,
    finish: (p, n) => ((n.z > 0.5 && p.z > length - 1.2) || (Math.hypot(p.x, p.y) < 5 && Math.abs(n.z) < 0.5) ? 1 : 0),
  })
}

/** Machined faces that other parts bolt to. */
export const coolerSeat = () => wallAt(40) + 11.5
export const knockBoss = { x: 14, y: 124, tip: () => -(wallAt(124) + 12) }

/** Outer casting, and the cylinders and bearing walls inside it. */
export function buildBlock(): { shell: BufferGeometry; inside: BufferGeometry } {
  const upper = upperBlock()
  // The last two of the upper part are the cylinder barrels and the oil drains
  const barrels = upper.splice(-2)
  // The drains must be open all the way, also through ribs and on both sides of the bearing walls
  const open = extrude(drains.flatMap((d) => trace(d, plan)), 'y', drainBottom - 10, deck + 1)
  return { shell: drill(weld([...upper, ...crankcase(), ...endPlates(), ...details()]), open), inside: drill(weld([...barrels, ...bulkheads()]), open) }
}
