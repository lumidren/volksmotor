import { BufferGeometry, Matrix4, Vector3 } from 'three'
import { bolt } from '../../../core/geometry/bolt'
import { bar, blend, box, circle, circleLoop, cut, grow, join, overlap, polygon, trace, withHoles, type Point } from '../../../core/geometry/outline'
import { combine, drill, extrude, moved, revolve, rod, set, sweep, tube, weld } from '../../../core/geometry/solid'
import { dim } from '../facts'
import { flangeScrews, pumpLegShift } from './block'
import { chainPivot, flangeEnd, flangeFront as front, gears as G, layout as L, oilPump as P, pickupPath, pumpOutlet, pumpRooms, sumpBottom as bottom } from './layout'

const toX = new Matrix4().makeRotationZ(-Math.PI / 2)
const ring = (n: number, r: number, hole: number, start = 0) =>
  Array.from({ length: n }, (_, i) => circleLoop(r * Math.sin(start + (i * 2 * Math.PI) / n), r * Math.cos(start + (i * 2 * Math.PI) / n), hole, 32))
const end = L.halfLength

// ------------------------------------------------------------ flywheel end

const plane = flangeEnd + 0.05
export function buildFlywheel(): BufferGeometry {
  const teeth = 124
  const gear: Point[] = Array.from({ length: teeth }, (_, i) => i).flatMap((i): Point[] =>
    [[-0.32, 117.6], [-0.15, 121.8], [0.15, 121.8], [0.32, 117.6]].map(([t, r]): Point => {
      const a = ((i + t!) / teeth) * Math.PI * 2
      return [r! * Math.sin(a), r! * Math.cos(a)]
    }),
  )
  const disc = revolve(
    [[13.5, plane], [113.5, plane], [115, plane + 1.5], [115, plane + 25], [113.5, plane + 26.5], [80, plane + 26.5], [78, plane + 24], [74, plane + 12], [45, plane + 9.5], [13.5, plane + 9.5]],
    'x', { segments: 128, finish: (_, n) => (Math.abs(n.x) > 0.9 ? 1 : 0.3) },
  )
  const holes = Array.from({ length: 6 }, (_, i) => moved(rod('x', 4.9, plane - 3, plane + 14, 0, 1, 28), 0, 30 * Math.cos((i * Math.PI) / 3), 30 * Math.sin((i * Math.PI) / 3)))
  return combine([drill(disc, ...holes), extrude([{ outer: gear.reverse(), holes: [circleLoop(0, 0, 115.02, 128)] }], 'x', plane + 1, plane + 11, { finish: 0.4 })])
}
/** Ring at the flywheel end that holds the crank seal. */
export function buildRearFlange(): BufferGeometry {
  return combine([
    extrude(withHoles(trace(cut(circle(0, 0, 63), circle(0, 0, 44.5)), [-70, 70, -70, 70]), ring(6, 57.5, 3, Math.PI / 6)), 'x', end + 12.05, end + 18, { chamferEnd: 0.8, finish: 1 }),
    tube('x', 41.1, 45, end + 4, end + 17, 0.5, 0.4, 96),
  ])
}

export const buildRearFlangeBolts = (): BufferGeometry => {
  const one = bolt({ thread: 5.6, length: 11, head: 8, headHeight: 4, flange: 11 }).applyMatrix4(new Matrix4().makeRotationZ(Math.PI / 2))
  return set(Array.from({ length: 6 }, (_, i) => moved(one, end + 18.05, 57.5 * Math.cos(((i + 0.5) * Math.PI) / 3), 57.5 * Math.sin(((i + 0.5) * Math.PI) / 3))))
}

// ------------------------------------------------------------ sealing flange at the pulley end

const joint = -dim('block-skirt-depth') - 0.05
const face = [-130, 130, -190, 90] as const
export const guardLugs: Point[] = [[-77, 18], [78, 14]]
/** Foot screws that come up from the sump. */
const footScrews: Point[] = [[-199, -72], [-199, 72]]
export function buildFrontFlange(): BufferGeometry {
  const shape = overlap(
    blend(8, circle(0, 0, 46), ...flangeScrews.map(([z, y]) => circle(z, y, 9)), box(-56, 56, joint, 30, 4), box(-99, 99, joint - 10, joint + 11, 3), ...guardLugs.map(([z, y]) => circle(z, y, 7))),
    (_, y) => joint + 0.05 - y,
  )
  const room = blend(8, circle(0, 0, 35), box(-41, 50.5, joint - 20, 0, 2), bar([40, -26], chainPivot, 9))
  const holes = flangeScrews.map(([z, y]) => circleLoop(z, y, 3.4, 28))
  const solids = [
    extrude(withHoles(trace(cut(shape, room), face), holes), 'x', front + 4, -end - 0.05, { finish: (_, n) => (n.x > 0.8 ? 1 : 0) }),
    extrude(withHoles(trace(cut(shape, circle(0, 0, 28)), face), holes), 'x', front, front + 4.5, { chamferStart: 0.8 }),
    ...guardLugs.map(([z, y]) => moved(rod('x', 7, front - 8, front + 1, 0.6, (_, n) => (n.x < -0.8 ? 1 : 0), 32), 0, y, z)),
  ]
  const tools = [
    ...guardLugs.map(([z, y]) => moved(rod('x', 2.55, front - 12, front + 4, 0, 1, 20), 0, y, z)),
    ...footScrews.map(([x, z]) => moved(rod('y', 3.05, joint - 4, joint + 9, 0, 1, 20), x, 0, z)),
  ]
  return drill(weld(solids), ...tools)
}
/** Lip seal that runs on the collar of the crankshaft. */
export const buildFrontSeal = (): BufferGeometry =>
  revolve([[20.05, front + 2], [21.5, front + 0.2], [27.9, front + 0.2], [27.9, front + 6], [22.5, front + 6], [20.05, front + 4]], 'x', { segments: 64 })
export const buildFrontFlangeBolts = (): BufferGeometry => {
  const one = bolt({ thread: 6, length: 24, head: 8, headHeight: 5.5, flange: 12.5 }).applyMatrix4(toX)
  return set(flangeScrews.map(([z, y]) => moved(one, front - 0.05, y, z)))
}

// ------------------------------------------------------------ sump

const wide = dim('block-half-width-sump') + 4.5
export const drainPlug = { x: -30, y: bottom + 14, z: 92.5 }
export const levelSender = { x: -30, z: 10 }
const plan = [-240, 230, -140, 140] as const
const sumpScrews: Point[] = [...[-1, 1].flatMap((s) => Array.from({ length: 7 }, (_, i): Point => [-168 + i * 56, s * wide])), ...footScrews]
export function buildSump(): BufferGeometry {
  // The first part, around the chain of the oil pump, is narrower, which leaves room for the two screws into the front flange
  const nose = polygon([[front + 2, joint - 2], [front + 2, bottom + 14], [front + 18, bottom + 2], [-170, bottom + 2], [-170, joint - 2]], 2)
  const side = polygon([[-191, joint - 2], [-191, bottom + 2], [30, bottom + 2], [64, bottom + 20], [96, -124], [180, -112], [182, joint - 2]], 2)
  const sides = [-240, 220, -200, -40] as const
  const bowl = weld([
    extrude(trace(side, sides), 'z', -91.5, 91.5, { chamferStart: 9, chamferEnd: 9 }),
    extrude(trace(nose, sides), 'z', -60, 60, { chamferStart: 6, chamferEnd: 6 }),
  ])
  const room = [
    extrude(trace(join(grow(side, -3), box(-188, 176, joint - 12, joint + 20, 4)), [-240, 220, -200, -20]), 'z', -87.5, 87.5, { chamferStart: 8, chamferEnd: 8 }),
    extrude(trace(join(grow(nose, -3), box(front + 5, -174, joint - 12, joint + 20, 4)), [-240, 220, -200, -20]), 'z', -56, 56, { chamferStart: 5, chamferEnd: 5 }),
  ]
  const holes: Point[][] = sumpScrews.map(([x, z]) => circleLoop(x, z, 3.6, 28))
  const rim = cut(blend(6, box(front, 199, -103, 103, 8), ...sumpScrews.slice(0, 14).map(([x, z]) => circle(x, z, 8.5))), box(front + 5, 178, -56, 56, 6), box(-188, 178, -83, 83, 8))
  const flange = extrude(withHoles(trace(rim, plan), holes), 'y', joint - 7, joint, { chamferStart: 1, finish: (p, n) => (n.y > 0.8 && p.y > joint - 1 ? 1 : 0) })
  const ribs = [-60, -30, 50, 70].map((z) => moved(extrude(trace(box(-150, 20, bottom, bottom + 4, 1), sides), 'z', -2, 2, { chamferStart: 0.8, chamferEnd: 0.8 }), 0, 0, z))
  const { x, y, z } = drainPlug
  const plugHole = moved(rod('z', 7.05, z - 20, z + 10, 0, 1, 32), x, y, 0)
  const senderHole = moved(rod('y', 15.05, bottom - 8, bottom + 12, 0, 1, 44), levelSender.x, 0, levelSender.z)
  const senderThreads = senderScrews.map(([a, b]) => moved(rod('y', 2.55, bottom - 8, bottom + 7, 0, 1, 20), a, 0, b))
  const boss = moved(rod('z', 13, z - 9, z + 3, 0.8, (p, n) => (n.z > 0.8 && p.z > z + 2 ? 1 : 0), 40), x, y, 0)
  const seat = extrude(trace(blend(6, circle(levelSender.x, levelSender.z, 20), ...senderScrews.map(([a, b]) => circle(a, b, 6.5))), plan), 'y', bottom - 3, bottom + 8.5, { chamferStart: 0.8, finish: (p, n) => (n.y < -0.8 && p.y < bottom - 2 ? 1 : 0) })
  // Where the sump joins the gearbox
  const foot = [-60, 60].map((at) => moved(rod('x', 9, 168, 200, 1, (_, n) => (n.x > 0.8 ? 1 : 0), 36), 0, -98, at))
  return combine([drill(bowl, ...room, plugHole, senderHole, ...senderThreads), flange, ...ribs, drill(boss, plugHole), drill(seat, senderHole, ...senderThreads), ...foot])
}
const senderScrews: Point[] = [0, 1, 2].map((i): Point => [levelSender.x + 24 * Math.sin((i * 2 * Math.PI) / 3), levelSender.z + 24 * Math.cos((i * 2 * Math.PI) / 3)])
export function buildSumpBolts(): BufferGeometry {
  const one = bolt({ thread: 6, length: 15, head: 8, headHeight: 5.5, flange: 12 })
  return set(sumpScrews.map(([x, z]) => moved(one, x, joint - 7.05, z)))
}
export function buildDrainPlug(): BufferGeometry {
  const { x, y, z } = drainPlug
  return moved(bolt({ thread: 14, length: 14, head: 19, headHeight: 8, flange: 24 }).applyMatrix4(new Matrix4().makeRotationX(-Math.PI / 2)), x, y, z + 3.05)
}
/** Oil level and temperature sender G266, screwed in from below. */
export function buildG266(): BufferGeometry {
  const y = bottom - 3.05
  const body = extrude(withHoles(trace(blend(6, circle(levelSender.x, levelSender.z, 19), ...senderScrews.map(([a, b]) => circle(a, b, 6))), plan), senderScrews.map(([a, b]) => circleLoop(a, b, 2.8, 24))), 'y', y - 4, y, { chamferStart: 1 })
  const one = bolt({ thread: 5, length: 11, head: 7, headHeight: 4, flange: 9.5 })
  return combine([
    body,
    moved(combine([
      rod('y', 14.9, y - 1, bottom + 14, 0.6, 0, 44),
      revolve([[0, bottom + 13.5], [9, bottom + 13.5], [9, bottom + 52], [7, bottom + 54], [0, bottom + 54]], 'y', { segments: 32 }),
      rod('y', 12, y - 9, y - 3, 1, 0, 40),
    ]), levelSender.x, 0, levelSender.z),
    extrude(trace(box(levelSender.x + 8, levelSender.x + 34, levelSender.z - 8, levelSender.z + 8, 3), plan, 0.7), 'y', y - 10.5, y - 3.5, { chamferStart: 1 }),
    ...senderScrews.map(([a, b]) => moved(one, a, y - 4.05, b)),
  ])
}
/** Sheet that keeps the oil in the sump away from the turning crankshaft. */
export function buildBaffle(): BufferGeometry {
  const windows = [-100, -44, 12, 68, 124].map((x) => box(x - 14, x + 14, -30, 30, 8))
  const sheet = cut(box(-122, 160, -80, 80, 10), ...windows)
  return combine([
    extrude(trace(sheet, plan), 'y', -95, -93.5, { finish: 0.5 }),
    ...windows.map((_, i) => moved(extrude(trace(polygon([[0, -93.6], [0, -95], [24, -101], [24.5, -99.8]]), [-4, 30, -105, -88], 0.5), 'z', -28, 28, { finish: 0.5 }), -114 + i * 56)),
  ])
}

// ------------------------------------------------------------ oil pump

const [az, ay] = P.axis
const two = az + 2 * G.pitch
/** Outline of a gear with a tooth pointing up. */
function gearOutline(): Point[] {
  const angle = (27 * Math.PI) / 180
  const base = G.pitch * Math.cos(angle)
  const inv = (a: number) => Math.tan(a) - a
  const halfAt = (r: number) => Math.PI / (2 * G.teeth) - 0.012 + inv(angle) - (r > base ? inv(Math.acos(base / r)) : 0)
  const radii = [G.root, base, 16, 17, 18, 19, G.outer]
  return Array.from({ length: G.teeth }, (_, i) => (i * 2 * Math.PI) / G.teeth).flatMap((mid): Point[] => [
    ...radii.map((r): Point => [r * Math.sin(mid - halfAt(r)), r * Math.cos(mid - halfAt(r))]),
    ...[...radii].reverse().map((r): Point => [r * Math.sin(mid + halfAt(r)), r * Math.cos(mid + halfAt(r))]),
  ])
}
const gear = (from: number, to: number) => extrude([{ outer: gearOutline().reverse(), holes: [] }], 'x', from, to, { finish: 1 })
/** Driven by the chain. Drawn around its own axis, with a tooth up. */
export const buildDriveGear = (): BufferGeometry =>
  combine([gear(G.from + 0.05, G.to - 0.05), rod('x', 7, P.x + 2.3, G.from + 1, 0.4, 1, 48), rod('x', 6, G.to - 1, G.to + 7, 0.5, 1, 40)])
export const buildIdleGear = (): BufferGeometry =>
  combine([gear(G.from + 0.05, G.to - 0.05), rod('x', 6, G.from - 6, G.from + 1, 0.5, 1, 40), rod('x', 6, G.to - 1, G.to + 7, 0.5, 1, 40)])

const pumpFace = [-110, 120, -190, -20] as const
const body = blend(8, circle(az, ay, G.outer + 7), circle(two, ay, G.outer + 7))
const coverScrews: Point[] = [[az - 23, ay - 18], [az - 23, ay + 18], [two + 23, ay - 18], [two + 23, ay + 18]]
const withScrews = blend(5, body, ...coverScrews.map(([z, y]) => circle(z, y, 7)))
const legX = L.mainX[0]! + pumpLegShift
const legZ = 64
export function buildPumpHousing(): BufferGeometry {
  const chambers = join(circle(az, ay, G.outer + 0.06), circle(two, ay, G.outer + 0.06), circle(...pumpRooms.suction, 6.5), circle(...pumpRooms.pressure, 6.5))
  const solids = [
    extrude(trace(withScrews, pumpFace), 'x', G.from - 8, G.to, { chamferStart: 1, finish: (p, n) => (n.x > 0.8 && p.x > G.to - 1 ? 1 : 0) }),
    // Arms up to the bearing wall
    extrude(trace(blend(8, body, bar([az - 18, ay + 14], [-legZ, -60], 8), bar([two + 4, ay + 14], [legZ - 6, -60], 11), bar([-legZ, -60], [-legZ, -42], 8), box(46, legZ + 9, -66, -34.1, 3)), pumpFace), 'x', G.from - 6.5, G.from + 8, { chamferStart: 1, chamferEnd: 1 }),
    moved(rod('y', 9, -60, -34.1, 1, (_, n) => (n.y > 0.8 ? 1 : 0), 40), legX, 0, -legZ),
  ]
  const outlet = pumpOutlet.map(([z, y]) => new Vector3(G.from + 1, y, z))
  const tools = [
    extrude(trace(chambers, pumpFace, 0.7, 0.01), 'x', G.from, G.to + 4, { finish: 1 }),
    moved(rod('x', 7.04, G.from - 12, G.from + 2, 0, 1, 40), 0, ay, az),
    moved(rod('x', 6.04, G.from - 6.5, G.from + 2, 0, 1, 40), 0, ay, two),
    sweep([...outlet, new Vector3(G.from + 1, -28, 52.5)], 3.6, 20),
    ...[-1, 1].flatMap((s) => [
      moved(rod('y', 4.2, -90, -30, 0, 1, 24), legX, 0, s * legZ),
      moved(rod('y', 7.8, -140, -52, 0, 0, 28), legX, 0, s * legZ),
    ]),
    ...coverScrews.map(([z, y]) => moved(rod('x', 2.6, G.to - 18, G.to + 3, 0, 1, 20), 0, y, z)),
  ]
  return drill(weld(solids), ...tools)
}
export function buildPumpBolts(): BufferGeometry {
  const leg = bolt({ thread: 8, length: 36, head: 10.5, headHeight: 7, flange: 14 })
  return set([-1, 1].map((s) => moved(leg, legX, -52.05, s * legZ)))
}
export function buildPumpCoverBolts(): BufferGeometry {
  const small = bolt({ thread: 5, length: 22, head: 7, headHeight: 4.5, flange: 9.5 }).applyMatrix4(new Matrix4().makeRotationZ(Math.PI / 2))
  return set(coverScrews.map(([z, y]) => moved(small, G.to + 8.05, y, z)))
}
/** Cover with the safety valve for cold, thick oil. */
export function buildPumpCover(): BufferGeometry {
  const from = G.to + 0.03
  const plate = extrude(withHoles(trace(withScrews, pumpFace), [
    ...coverScrews.map(([z, y]) => circleLoop(z, y, 2.9, 24)), circleLoop(az, ay, 6.04, 40), circleLoop(two, ay, 6.04, 40), circleLoop(...pumpRooms.suction, 6.5, 40),
  ]), 'x', from, G.to + 8, { chamferEnd: 1, finish: (p, n) => (n.x < -0.8 && p.x < from + 1 ? 1 : 0) })
  const valve = moved(rod('z', 8, az + 6, two + 10, 1, 0, 36), G.to + 13, ay + 15, 0)
  const nut = moved(extrude([{ outer: circleLoop(0, 0, 8, 6), holes: [] }], 'z', two + 9.5, two + 15, { chamferEnd: 0.8, finish: 1 }), G.to + 13, ay + 15, 0)
  return combine([plate, valve, nut])
}
/** Suction pipe that reaches down into the oil. */
export function buildPickup(): BufferGeometry {
  const x = G.to + 8.05
  const [sz, sy] = pumpRooms.suction
  const foot = extrude(trace(cut(circle(sz, sy, 11), circle(sz, sy, 6.5)), pumpFace, 0.7), 'x', x, x + 4, { chamferEnd: 0.8 })
  const path = pickupPath.map(([a, b, c]) => new Vector3(x + a, sy + b, sz + c))
  const last = path[path.length - 1]!
  const pipe = drill(sweep(path, 8.5, 28), sweep([path[0]!.clone().setX(x - 5), ...path, last.clone().add(new Vector3(6, -6, 0))], 6.5, 28))
  const mouth = revolve([[6.6, 0], [9, 0], [25, -14], [25, -19], [23.4, -19], [23.4, -14.6], [6.6, -2.4]], 'y', { segments: 56 })
  const strainer = extrude(withHoles([{ outer: circleLoop(0, 0, 23.3, 56), holes: [] }], ring(8, 15, 3).concat(ring(4, 6, 2.6))), 'y', -18.5, -17, { finish: 1 })
  const at = (g: BufferGeometry) => moved(g, last.x + 2, last.y + 1, last.z)
  return combine([foot, pipe, at(mouth), at(strainer)])
}
/** Roller chain sprocket: round seats between the teeth. */
function rollerDisc(teeth: number, pitch: number, from: number, to: number, hole: number, more: Point[][] = []): BufferGeometry {
  const r = pitch / (2 * Math.sin(Math.PI / teeth))
  const seats = Array.from({ length: teeth }, (_, i) => {
    const a = ((i + 0.5) / teeth) * Math.PI * 2
    return bar([r * Math.sin(a), r * Math.cos(a)], [(r + 5) * Math.sin(a), (r + 5) * Math.cos(a)], 2.55)
  })
  return extrude(withHoles(trace(cut(circle(0, 0, r + pitch * 0.3), ...seats), [-50, 50, -50, 50], 0.5, 0.02), [circleLoop(0, 0, hole, 64), ...more]), 'x', from, to, { chamferStart: 0.4, chamferEnd: 0.4, finish: (_, n) => (Math.abs(n.x) > 0.8 ? 1 : 0.35) })
}
/** Sprocket pressed on the crankshaft. */
export const buildCrankSprocket = (): BufferGeometry => rollerDisc(dim('pump-drive-teeth'), P.pitch, P.x - 2.2, P.x + 2.2, 20.07)
export const buildPumpSprocket = (): BufferGeometry => rollerDisc(dim('pump-teeth'), P.pitch, P.x - 2.2, P.x + 2.2, 3.6, ring(5, 18, 4.5))
export const buildPumpSprocketBolt = (): BufferGeometry => moved(bolt({ thread: 7, length: 4, head: 11, headHeight: 4.5, flange: 17 }).applyMatrix4(toX), P.x - 2.25, 0, 0)
/** Blade that presses on the slack run of the chain. */
export function buildChainTensioner(): BufferGeometry {
  const [cz, cy] = P.shoeCentre
  const r = P.shoe - 3.4
  const shoe = overlap(circle(cz, cy, r), (z, y) => Math.max(-77 - y, y + 28, z - 30))
  const body = withHoles(trace(blend(4, shoe, bar([30, -34], chainPivot, 5), circle(chainPivot[0], chainPivot[1], 7.5)), [0, 80, -110, 0]), [circleLoop(chainPivot[0], chainPivot[1], 4.6, 28)])
  return extrude(body, 'x', P.x - 3, P.x + 3, { chamferStart: 0.6, chamferEnd: 0.6 })
}
export const buildChainTensionerBolt = (): BufferGeometry =>
  moved(combine([bolt({ thread: 6, length: 21, head: 8, headHeight: 4, flange: 12 }).applyMatrix4(toX), tube('x', 3.05, 4.5, 0.1, 9, 0.2, 1, 28)]), P.x - 3.1, chainPivot[1], chainPivot[0])
/** Roller chain links. */
const linkPlates = (at: readonly number[], r: number) => {
  const plate = trace(bar([-4, 0], [4, 0], r), [-10, 10, -7, 7], 0.3, 0.05)
  return at.map((w) => extrude(plate, 'x', w - 0.45, w + 0.45, { finish: 0.6 }))
}
export const buildChainInnerLink = (): BufferGeometry => combine([...linkPlates([-2.95, 2.95], 3.3), ...[-4, 4].map((z) => moved(rod('x', 2.5, -2.55, 2.55, 0, 1, 14), 0, 0, z))])
export const buildChainOuterLink = (): BufferGeometry => combine([...linkPlates([-3.95, 3.95], 3.2), ...[-4, 4].map((z) => moved(rod('x', 1.5, -4.7, 4.7, 0.2, 1, 12), 0, 0, z))])
