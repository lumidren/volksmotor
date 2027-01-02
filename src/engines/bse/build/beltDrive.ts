import { BufferGeometry, Matrix4 } from 'three'
import { bolt } from '../../../core/geometry/bolt'
import { bar, blend, box, circle, circleLoop, cut, grow, join, overlap, polygon, trace, withHoles, type Outline, type Point } from '../../../core/geometry/outline'
import { combine, drill, extrude, moved, revolve, rod, set, spring, tube, weld } from '../../../core/geometry/solid'
import { dim } from '../facts'
import { pumpScrews } from './block'
import { camNose } from './camshaft'
import { coolantPump as C, flangeFront, guardPosts, layout as L, mountSeat, ribbed as V, screws, toothed as T, top } from './layout'
import { guardLugs } from './lower'

const toX = new Matrix4().makeRotationZ(-Math.PI / 2)
const back = T.x + T.half + 0.5
const front = T.x - T.half - 0.5
const fourHoles = (r: number, hole: number) => [0, 1, 2, 3].map((i) => circleLoop(r * Math.sin((i * Math.PI) / 2), r * Math.cos((i * Math.PI) / 2), hole, 28))

// ------------------------------------------------------------ toothed belt and its wheels

/** One tooth of the belt with its piece of the back. z runs along the belt, y points outwards, 0 is the pitch line. */
export const buildBeltTooth = (): BufferGeometry =>
  extrude(trace(join(box(-4.25, 4.25, -0.65, 1.6), polygon([[-2.5, 0], [-1.9, -3.1], [-1.2, -3.6], [1.2, -3.6], [1.9, -3.1], [2.5, 0]], 0.1)), [-6, 6, -5, 3], 0.3, 0.02), 'x', -T.half, T.half)

/** Wheel rim with a gap for a belt tooth pointing up. */
function rim(teeth: number): Point[] {
  const r = (teeth * T.pitch) / (2 * Math.PI)
  return Array.from({ length: teeth }, (_, i) => i).flatMap((i): Point[] =>
    ([[-2.75, -0.75], [-2.15, -3.4], [-1.4, -4.1], [1.4, -4.1], [2.15, -3.4], [2.75, -0.75]] as const).map(([along, height]): Point => {
      const a = (i / teeth) * Math.PI * 2 + along / r
      return [(r + height) * Math.sin(a), (r + height) * Math.cos(a)]
    }),
  ).reverse()
}
const sides = (_: unknown, n: { x: number }) => (Math.abs(n.x) > 0.8 ? 1 : 0.4)

export function buildCamPulley(): BufferGeometry {
  const r = T.cam.radius
  const windows = Array.from({ length: 5 }, (_, i) => {
    const at = (a: number): Point => [37 * Math.sin(a), 37 * Math.cos(a)]
    const a = ((i + 0.5) * 2 * Math.PI) / 5
    return trace(blend(4, bar(at(a - 0.3), at(a), 9.5), bar(at(a), at(a + 0.3), 9.5)), [-60, 60, -60, 60], 0.7)[0]!.outer
  })
  return combine([
    extrude(withHoles([{ outer: rim(dim('cam-teeth')), holes: [] }], [circleLoop(0, 0, r - 11, 96)]), 'x', front, back, { finish: sides }),
    extrude(withHoles(trace(circle(0, 0, r - 10), [-70, 70, -70, 70]), [circleLoop(0, 0, 5.3, 32), ...windows]), 'x', T.x - 2, T.x + 5, { finish: 1, chamferStart: 0.6, chamferEnd: 0.6 }),
    tube('x', 5.3, 17, T.x - 3, camNose.from - 0.05, 0.6, 1, 56),
  ])
}
export const buildCamPulleyBolt = (): BufferGeometry => moved(bolt({ thread: 10, length: 24, head: 16, headHeight: 9, flange: 26 }).applyMatrix4(toX), T.x - 3.05, 0, 0)

const crankSeat = -209.95
export function buildCrankToothed(): BufferGeometry {
  const holes = fourHoles(23, 3.55)
  return combine([
    extrude(withHoles([{ outer: rim(dim('crank-teeth')), holes: [] }], [circleLoop(0, 0, 14.5, 56), ...holes]), 'x', -236, -225.5, { finish: sides }),
    extrude(withHoles([{ outer: rim(dim('crank-teeth')), holes: [] }], [circleLoop(0, 0, 7.2, 40)]), 'x', -226, -211, { finish: sides }),
    tube('x', 7.2, 36, -211.4, crankSeat, 0.3, 1, 72),
  ])
}
export const buildCrankBolt = (): BufferGeometry => moved(bolt({ thread: 13.6, length: 34, head: 19, headHeight: 9, flange: 27, points: 12 }).applyMatrix4(toX), -226.05, 0, 0)

const pumpBack = -L.halfLength - 0.05
export function buildPumpWheel(): BufferGeometry {
  return combine([
    extrude(withHoles([{ outer: rim(dim('pump-wheel-teeth')), holes: [] }], [circleLoop(0, 0, 20, 56)]), 'x', front, back, { finish: sides }),
    revolve([[0, T.x - 4], [20.5, T.x - 4], [20.5, T.x + 4], [0, T.x + 4]], 'x', { segments: 48, finish: 1 }),
    revolve([[T.pump.radius - 2, back - 0.5], [T.pump.radius + 3, back - 0.5], [T.pump.radius + 3, back + 0.8], [T.pump.radius - 2, back + 0.8]], 'x', { segments: 64, finish: 1 }),
  ])
}
/** Shaft with the impeller that turns in the block. Drawn around its own axis. */
export function buildImpeller(): BufferGeometry {
  const blades = Array.from({ length: 6 }, (_, i) =>
    extrude(trace(bar([0, 9], [8, 26], 1.5), [-6, 16, 2, 32], 0.6), 'x', pumpBack + 5, pumpBack + 17, { chamferEnd: 0.5 }).applyMatrix4(new Matrix4().makeRotationX((i * Math.PI) / 3)))
  return combine([
    rod('x', 7, T.x + 4.05, pumpBack + 14, 0.5, 1, 40),
    revolve([[0, pumpBack + 4], [28, pumpBack + 4], [28, pumpBack + 6], [10, pumpBack + 6.5], [9, pumpBack + 17], [0, pumpBack + 17]], 'x', { segments: 56 }),
    ...blades,
  ])
}
export function buildCoolantPump(): BufferGeometry {
  const face = [0, 160, 60, 220] as const
  const shape = blend(7, circle(C.z, C.y, C.r + C.wall - 1), ...pumpScrews.map(([z, y]) => circle(z, y, 7.5)))
  const body = revolve([[7.05, -209.5], [15, -209.5], [16, -208], [18, pumpBack - 6], [18, pumpBack - 2], [32.9, pumpBack - 2], [32.9, pumpBack + 3], [7.05, pumpBack + 3]], 'x', { segments: 64 })
  return combine([
    extrude(withHoles(trace(shape, face), [...pumpScrews.map(([z, y]) => circleLoop(z, y, 3.4, 28)), circleLoop(C.z, C.y, 17, 56)]), 'x', pumpBack - 7, pumpBack, { chamferStart: 1, finish: (p, n) => (n.x > 0.8 && p.x > pumpBack - 1 ? 1 : 0) }),
    moved(body, 0, C.y, C.z),
  ])
}
export const buildCoolantPumpBolts = (): BufferGeometry => {
  const one = bolt({ thread: 6, length: 20, head: 8, headHeight: 5.5, flange: 13 }).applyMatrix4(toX)
  return set(pumpScrews.map(([z, y]) => moved(one, pumpBack - 7.05, y, z)))
}

/** Tensioner: smooth roller on an eccentric that a spring turns. The roller is drawn around its own axis. */
export function buildTensionerRoller(): BufferGeometry {
  const r = T.tensioner.radius - 1.65
  return revolve([[14.1, T.x - 7], [18, T.x - 7], [20, T.x - 4], [r - 4, T.x - 4], [r - 4, front], [r, front + 0.6], [r, back - 0.6], [r - 4, back], [r - 4, T.x + 2], [20, T.x + 2], [18, T.x + 5], [14.1, T.x + 5]], 'x', { segments: 72 })
}
export function buildTensioner(): BufferGeometry {
  const [z, y] = T.tensioner.centre
  const arm = extrude(trace(blend(3, circle(0, 0, 16), bar([0, 0], [-22, 4], 4)), [-32, 24, -24, 24], 0.7), 'x', -205, -202, { chamferStart: 0.5, finish: 0.6 })
  return moved(combine([
    drill(combine([rod('x', 14, T.x - 8, -207, 0.6, 1, 56)]), rod('x', 4.3, -240, -190, 0, 1, 28)),
    tube('x', 4.3, 12, -207.2, top.front - 0.05, 0.5, 0.6, 48),
    drill(arm, rod('x', 11, -210, -195, 0, 0, 48)),
    drill(extrude([{ outer: circleLoop(0, 0, 9.5, 6), holes: [] }], 'x', T.x - 11, T.x - 7.8, { chamferStart: 0.6, finish: 1 }), rod('x', 4.3, -240, -190, 0, 1, 28)),
    spring(13.5, 1.6, 2, 3.4).applyMatrix4(toX).translate(-201.4, 0, 0),
  ]), 0, y, z)
}
/** Stud in the head and the nut that holds the tensioner. */
export function buildTensionerNut(): BufferGeometry {
  const [z, y] = T.tensioner.centre
  const seat = T.x - 11.05
  return moved(combine([
    rod('x', 4, seat - 6.4, top.front + 18, 0.6, 1, 28),
    extrude([{ outer: circleLoop(0, 0, 7.5, 6), holes: [circleLoop(0, 0, 4.02, 24)] }], 'x', seat - 6, seat - 0.9, { chamferStart: 0.7, finish: 1 }),
    tube('x', 4.02, 8.6, seat - 1, seat, 0.2, 1, 32),
  ]), 0, y, z)
}

// ------------------------------------------------------------ ribbed belt pulley

/** Grooved rim for a ribbed belt. */
export function grooves(radius: number, from: number, to: number, count = 6): Point[] {
  const edgeWidth = 1.6
  const pitch = (to - from - 2 * edgeWidth) / count
  const out: Point[] = [[radius + 2, from], [radius + 2, from + edgeWidth * 0.6], [radius, from + edgeWidth]]
  for (let i = 0; i < count; i++) {
    const a = from + edgeWidth + i * pitch
    out.push([radius, a + pitch * 0.12], [radius - 2.4, a + pitch * 0.42], [radius - 2.4, a + pitch * 0.58], [radius, a + pitch * 0.88])
  }
  out.push([radius, to - edgeWidth], [radius + 2, to - edgeWidth * 0.6], [radius + 2, to])
  return out
}
const hubFace = -236.05
const hubFront = -247
export function buildCrankPulley(): BufferGeometry {
  const r = V.crank.radius
  const from = V.x - V.half
  const to = V.x + V.half
  const hub = revolve([[13, hubFront], [13, hubFace], [33.5, hubFace], [33.5, to - 0.5], [46, to - 2], [46, to - 9], [33.5, hubFront - 2], [32, hubFront]], 'x', { segments: 72, finish: (_, n) => (Math.abs(n.x) > 0.9 ? 1 : 0.2) })
  const outer = revolve([[50, to - 1], [r - 8, to - 1], [r - 7, to], ...grooves(r, from, to).reverse(), [r - 7, from], [50, from + 2]], 'x', { segments: 96, finish: (p) => (Math.hypot(p.y, p.z) > r - 4 ? 1 : 0.1) })
  // Rubber ring between the two halves, which damps the vibration of the crankshaft
  const rubber = revolve([[45.9, to - 8.9], [45.9, to - 2.5], [50.1, to - 2.5], [50.1, to - 8.9]], 'x', { segments: 72 })
  return combine([drill(hub, extrude(fourHoles(23, 3.8).map((outerLoop) => ({ outer: outerLoop, holes: [] })), 'x', -260, -230)), outer, rubber])
}
export const buildCrankPulleyBolts = (): BufferGeometry => {
  const one = bolt({ thread: 7, length: 20, head: 6.5, headHeight: 7, flange: 12.4, points: 12 }).applyMatrix4(toX)
  return set([0, 1, 2, 3].map((i) => moved(one, hubFront - 0.05, 23 * Math.cos((i * Math.PI) / 2), 23 * Math.sin((i * Math.PI) / 2))))
}

// ------------------------------------------------------------ belt guards

const plan = [-110, 150, -70, 440] as const
const loop = T.path.loop(1.6, 9)
const course: Outline = blend(14, grow(polygon(loop), 7), circle(...T.tensioner.centre, T.tensioner.radius + 6))
const wallThick = 2.4
const guardFront = -243.6
const guardBack = -210
/** Borders between the three front parts. */
export const guardJoints = { low: 62, high: 274 }
const between = (from: number, to: number): Outline => (_, y) => Math.max(from - y, y - to)
/** Open box over a stretch of the belt: front wall and rim. */
function guard(shape: Outline, range: Outline, holes: Point[][] = [], opening?: Outline, to = guardBack): BufferGeometry {
  const outside = grow(shape, wallThick)
  const plate = overlap(opening ? cut(outside, opening) : outside, range)
  return weld([
    extrude(withHoles(trace(plate, plan), holes), 'x', guardFront, guardFront + wallThick, { chamferStart: 0.8 }),
    extrude(trace(overlap(cut(outside, shape), range), plan), 'x', guardFront + 1, to),
  ])
}
export function buildGuardUpper(): BufferGeometry {
  const ribs = [300, 330, 360, 390].map((y) => extrude(trace(overlap(box(-60, 40, y - 1.2, y + 1.2, 1), course), plan), 'x', guardFront - 1.6, guardFront + 0.5, { chamferStart: 0.5 }))
  return combine([guard(course, between(guardJoints.high + 0.3, 500)), ...ribs])
}
const postHead = guardFront - 0.05
export function buildGuardMiddle(): BufferGeometry {
  const posts = guardPosts.map(([z, y]) => moved(tube('x', 3.4, 7, guardFront + 1, -L.halfLength - 0.05, 0.5, 0, 32), 0, y, z))
  return combine([guard(course, between(guardJoints.low + 0.3, guardJoints.high - 0.3), guardPosts.map(([z, y]) => circleLoop(z, y, 3.4, 28))), ...posts])
}
export function buildGuardLower(): BufferGeometry {
  const shape = blend(8, course, ...guardLugs.map(([z, y]) => circle(z, y, 8)))
  const lugs = guardLugs.map(([z, y]) => moved(tube('x', 2.9, 6, guardFront + 1, flangeFront - 8.05, 0.5, 0, 32), 0, y, z))
  return combine([guard(shape, between(-200, guardJoints.low - 0.3), guardLugs.map(([z, y]) => circleLoop(z, y, 2.9, 28)), circle(0, 0, 38), -214.2), ...lugs])
}
/** Plate behind the camshaft pulley. */
export function buildGuardRear(): BufferGeometry {
  const shape = cut(overlap(blend(8, course, ...screws.guard.map(([z, y]) => circle(z, y, 9))), between(guardJoints.high + 6, 500)), circle(top.camZ, top.camY, 21))
  const posts = screws.guard.map(([z, y]) => moved(tube('x', 3.4, 7, -207, top.front - 0.05, 0.5, 0, 32), 0, y, z))
  return combine([extrude(withHoles(trace(shape, plan), screws.guard.map(([z, y]) => circleLoop(z, y, 3.4, 28))), 'x', -208.5, -206.2, { chamferStart: 0.6 }), ...posts])
}
export function buildGuardBolts(): BufferGeometry {
  const at = (length: number, x: number, list: readonly (readonly [number, number])[], thread = 6) => {
    const one = bolt({ thread, length, head: 8, headHeight: 5, flange: 12 }).applyMatrix4(toX)
    return list.map(([z, y]) => moved(one, x, y, z))
  }
  return set([...at(postHead * -1 - L.halfLength + 7, postHead, guardPosts), ...at(38, postHead, guardLugs, 5)])
}
export const buildGuardRearBolts = (): BufferGeometry => {
  const one = bolt({ thread: 6, length: 28, head: 8, headHeight: 5, flange: 12 }).applyMatrix4(toX)
  return set(screws.guard.map(([z, y]) => moved(one, -208.55, y, z)))
}

// ------------------------------------------------------------ engine bracket

const padFace = -L.halfLength - 14.05
export function buildEngineBracket(): BufferGeometry {
  const spots = screws.bracket
  const shape = blend(10, ...spots.map(([z, y]) => circle(z, y, 13)), bar(spots[0]!, spots[1]!, 9), bar(spots[1]!, spots[2]!, 7), bar(spots[0]!, [mountSeat.z + 4, 240], 12), bar(spots[2]!, [-84, 200], 7), bar([-84, 200], [mountSeat.z, 240], 9))
  const face = [-120, -20, 20, 290] as const
  const solids = [
    extrude(trace(overlap(shape, (_, y) => y - 252), face), 'x', padFace - 14, padFace, { chamferStart: 2, finish: (p, n) => (n.x > 0.8 && p.x > padFace - 1 ? 1 : 0) }),
    extrude(trace(blend(10, box(-292, padFace - 1, mountSeat.z - 24, mountSeat.z + 24, 12), circle(mountSeat.x, mountSeat.z, 28)), [-300, -190, -120, -40]), 'y', 236, mountSeat.y, { chamferStart: 2, chamferEnd: 1.5, finish: (p, n) => (n.y > 0.8 && p.y > mountSeat.y - 1 ? 1 : 0) }),
    // Two ribs under the arm
    ...[-16, 16].map((dz) => extrude(trace(polygon([[padFace - 4, 130], [padFace - 4, 240], [-282, 240]], 3), [-300, -190, 110, 260]), 'z', mountSeat.z + dz - 3.5, mountSeat.z + dz + 3.5, { chamferStart: 1, chamferEnd: 1 })),
  ]
  const tools = [
    ...spots.map(([z, y]) => moved(rod('x', 5.3, padFace - 30, padFace + 2, 0, 1, 28), 0, y, z)),
    ...spots.map(([z, y]) => moved(rod('x', 10.5, padFace - 90, padFace - 13.5, 0, 0, 36), 0, y, z)),
    ...[-16, 16].map((dx) => moved(rod('y', 5.1, 220, 270, 0, 1, 28), mountSeat.x + dx, 0, mountSeat.z)),
  ]
  return drill(weld(solids), ...tools)
}
export const buildEngineBracketBolts = (): BufferGeometry => {
  const one = bolt({ thread: 8.3, length: 35, head: 14, headHeight: 8, flange: 19 }).applyMatrix4(toX)
  return set(screws.bracket.map(([z, y]) => moved(one, padFace - 13.55, y, z)))
}
