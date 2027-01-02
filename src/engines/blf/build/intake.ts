import { BufferGeometry, Matrix4 } from 'three'
import { bolt } from '../../../core/geometry/bolt'
import { bar, blend, box, circle, circleLoop, cut, grow, join, overlap, trace, withHoles, type Outline, type Point } from '../../../core/geometry/outline'
import { aim, bore, plug, solidPipe, type Spot } from '../../../core/geometry/pipe'
import { combine, set, drill, extrude, moved, revolve, rod, solidFromTriangles, tube } from '../../../core/geometry/solid'
import { letters } from '../../../core/geometry/letters'
import { curvedCover, flat } from '../../../core/parts/cover'
import { coverStuds, layout as L, screws, top } from './layout'
import { intakeJoint as J, plenum as N, throttle as T } from './outerLayout'
import { places } from './places'
import { egrInlet, elbow, injectorAxis, intakeRunner, ports } from './routes'

const bores = L.cylinders.map((c) => L.cylinderX(c))
const P = ports.intake
const near = P.z - 0.05
const slope = (J.y - P.y) / (J.z + 110)
const wide = [-230, 230, 190, 370] as const

/** Leans a part that was extruded along z, so that its ducts rise towards the joint. */
function lean(g: BufferGeometry): BufferGeometry {
  const p = (g.getAttribute('position').array as Float32Array).slice()
  for (let i = 0; i < p.length; i += 3) if (p[i + 2]! < -110) p[i + 1]! += (p[i + 2]! + 110) * slope
  return solidFromTriangles(p)
}
const portBar = (b: number, r: number, y = P.y) => bar([b - P.half, y], [b + P.half, y], r)

// ------------------------------------------------------------ lower part with the flaps

/** Shaft of the flaps, in the middle of the ducts. */
const { flapShaft } = places
const studs: Point[] = screws.intake
const upperScrews: Point[] = [-164, -82, 0, 82, 160].map((x): Point => [x, J.y + 17])

export function buildLowerManifold(): BufferGeometry {
  const shape = blend(7, ...bores.map((b) => portBar(b, P.r + 7)), ...studs.map(([x, y]) => circle(x, y, 7.5)), bar([bores[0]! - 20, P.y], [bores[3]! + 20, P.y], 6))
  const flange = extrude(withHoles(trace(shape, wide), studs.map(([x, y]) => circleLoop(x, y, 3.5, 28))), 'z', near - 9, near, { chamferStart: 1, finish: (p, n) => (n.z > 0.8 && p.z > near - 1 ? 1 : 0) })
  const ducts = bores.map((b) => lean(extrude(trace(portBar(b, P.r + 3.6), wide), 'z', J.z, near - 2, { steps: 8 })))
  const webs = lean(extrude(trace(bar([bores[0]!, P.y + 6], [bores[3]!, P.y + 6], 2.6), wide), 'z', J.z + 1, near - 4, { steps: 6 }))
  const top = extrude(withHoles(trace(blend(7, ...bores.map((b) => portBar(b, P.r + 7.5, J.y)), ...upperScrews.map(([x, y]) => circle(x, y, 7)), bar([bores[0]!, J.y + 12], [bores[3]!, J.y + 12], 6)), wide), upperScrews.map(([x, y]) => circleLoop(x, y, 2.9, 28))), 'z', J.z, J.z + 8, { chamferEnd: 1 })
  const sleeves = moved(rod('x', 6.2, -176, 150, 0.6, 0, 32), 0, flapShaft.y, flapShaft.z)
  const inside = [
    ...bores.map((b) => lean(extrude(trace(portBar(b, P.r), wide), 'z', J.z - 10, near + 5, { steps: 8 }))),
    moved(rod('x', 3.05, -190, 162, 0, 1, 24), 0, flapShaft.y, flapShaft.z),
    ...studs.map(([x, y]) => moved(revolve([[0, near - 60], [7, near - 60], [7, near - 9], [3.5, near - 9], [3.5, near + 3], [0, near + 3]], 'z', { segments: 28, finish: 1 }), x, y, 0)),
    // Room for the injectors below the flange
    ...bores.map((b) => bore([[b, injectorAxis.from.y + injectorAxis.direction.y * 60, injectorAxis.from.z + injectorAxis.direction.z * 60], [b, injectorAxis.from.y + injectorAxis.direction.y * 97, injectorAxis.from.z + injectorAxis.direction.z * 97]], 9, 2)),
    ...upperScrews.map(([x, y]) => moved(rod('z', 2.9, J.z - 4, J.z + 30, 0, 1, 24), x, y, 0)),
  ]
  return combine([flange, ...ducts, webs, top, sleeves].map((g) => drill(g, ...inside)))
}
/** Four flaps on one shaft, drawn around the shaft in the open position. */
export function buildFlaps(): BufferGeometry {
  const angle = Math.atan(slope)
  const blades = bores.map((b) => extrude(trace(box(b - P.half - P.r + 6, b + P.half + P.r - 6, -9, 9, 4), [-200, 200, -20, 20], 0.8), 'y', -1, 1, { chamferStart: 0.4, chamferEnd: 0.4 }))
  const plates = combine(blades).applyMatrix4(new Matrix4().makeRotationX(-angle))
  const shaft = rod('x', 3, flapShaft.from, flapShaft.to, 0.5, 1, 24)
  const lever = extrude(withHoles(trace(blend(3, circle(0, 0, 6), bar([0, 0], [-16, 12], 4)), [-30, 20, -20, 30], 0.7), [circleLoop(-16, 12, 2.1, 20)]), 'x', flapShaft.from, flapShaft.from + 4, { chamferStart: 0.5, chamferEnd: 0.5, finish: 1 })
  return combine([plates, shaft, lever])
}
/** Vacuum unit on its bracket, with the rod to the lever. */
export const vacuumUnit = { x: flapShaft.from + 2, y: flapShaft.y + 58, z: flapShaft.z - 26 }
export function buildVacuumUnit(): BufferGeometry {
  const { x, y, z } = vacuumUnit
  const can = revolve([[0, -2], [8, -2], [22, 4], [24, 6], [24, 9], [22, 11], [10, 17], [5, 18], [5, 30], [0, 30]], 'y', { segments: 56 })
  const pivot: Spot = [x, flapShaft.y + 12, flapShaft.z - 16]
  return combine([
    moved(can, x + 7, y, z),
    solidPipe([[x + 7, y - 1, z], [x + 6, y - 20, z + 4], [x - 5, pivot[1], pivot[2]]], 1.6, 14, 1),
    moved(rod('x', 1.9, x - 6.5, x + 2.5, 0.3, 1, 16), 0, pivot[1], pivot[2]),
    // Bracket down to the upper flange of the lower part
    extrude(trace(blend(4, bar([x + 7, y + 2], [x + 18, y - 14], 4), bar([x + 18, y - 14], [-148, J.y + 32], 4), bar([-148, J.y + 32], [-146, J.y + 14], 4)), wide), 'z', J.z - 12.1, J.z - 9.1, { chamferStart: 0.6, chamferEnd: 0.6, finish: 0.5 }),
  ])
}
/** Position sensor G336 on the other end of the shaft. */
export const buildG336 = (): BufferGeometry =>
  combine([
    moved(revolve([[3.3, 150.1], [9.6, 150.1], [9.6, 153], [9, 155], [9, 164], [10, 166], [0, 166], [0, 160], [3.3, 160]], 'x', { segments: 48 }), 0, flapShaft.y, flapShaft.z),
    aim(plug(9, 9, 16), [158, flapShaft.y + 7, flapShaft.z + 1], [158, flapShaft.y + 40, flapShaft.z + 1]),
  ])

// ------------------------------------------------------------ upper part

/** Spigot where recirculated exhaust gas enters. */
const plenumFrom = -160
export const senderPort = { y: N.y + 4, z: N.z - 6 }

export function buildUpperManifold(): BufferGeometry {
  const r = { out: 17.6, in: 14.4 }
  const flange = extrude(withHoles(trace(blend(7, ...bores.map((b) => portBar(b, P.r + 7.5, J.y)), ...upperScrews.map(([x, y]) => circle(x, y, 7)), bar([bores[0]!, J.y + 12], [bores[3]!, J.y + 12], 6)), wide), upperScrews.map(([x, y]) => circleLoop(x, y, 3.3, 28))), 'z', J.z - 9, J.z - 0.05, { chamferStart: 1 })
  const ribs = bores.flatMap((b) => [-1, 1].map((k) => solidPipe(intakeRunner(b).slice(2, 6).map(([x, y, z]): Spot => [x + k * 8, y + 1.5 * (y > 300 ? 1 : 0), z]), 12.6, 20)))
  const solids = [
    flange,
    ...bores.map((b) => solidPipe(intakeRunner(b), (t) => (t < 0.12 ? 21 - t * 28 : r.out), 24)),
    ...ribs,
    moved(rod('x', N.r, plenumFrom, 150, 4, 0, 64), 0, N.y, N.z),
    solidPipe(elbow, (t) => 29 + t * 1.5, 40),
    moved(tube('y', T.r - 1, 45, T.y - 9, T.y, 0.8, (_, n) => (n.y > 0.8 ? 1 : 0), 64), T.x, 0, T.z),
    solidPipe(egrInlet, 11, 28),
    // Long ribs that stiffen the plenum
    ...[-60, -20, 20, 60].map((a) => moved(extrude(trace(box(plenumFrom + 8, 140, 0, N.r + 3.5, 1), [-200, 200, -10, 50]), 'z', -1.3, 1.3, { chamferStart: 0.5, chamferEnd: 0.5 }).applyMatrix4(new Matrix4().makeRotationX(((a - 120) * Math.PI) / 180)), 0, N.y, N.z)),
    moved(rod('x', 13, plenumFrom - 4, plenumFrom + 6, 0.8, 0, 40), 0, senderPort.y, senderPort.z),
  ]
  const tools = [
    ...bores.map((b) => bore(intakeRunner(b), r.in, 6, 24)),
    ...bores.map((b) => extrude(trace(portBar(b, P.r, J.y), wide), 'z', J.z - 12, J.z + 4)),
    moved(rod('x', N.r - 3.4, plenumFrom + 4, 146, 2, 0, 64), 0, N.y, N.z),
    bore(elbow, T.r - 0.5, 8, 40),
    bore(egrInlet, 8, 4, 28),
    moved(rod('x', 8.05, plenumFrom - 10, plenumFrom + 10, 0, 1, 32), 0, senderPort.y, senderPort.z),
    ...[-1, 1].flatMap((a) => [-1, 1].map((c) => moved(rod('y', 2.7, T.y - 14, T.y + 4, 0, 1, 20), T.x + a * 28, 0, T.z + c * 28))),
  ]
  return combine(solids.map((g) => drill(g, ...tools)))
}
/** Pressure sender G71 and temperature sender G42 in one housing. */
export const buildG71 = (): BufferGeometry => {
  const x = plenumFrom - 4.05
  return combine([
    moved(revolve([[0, x - 12], [9, x - 12], [11, x - 10], [11, x], [7.9, x], [7.9, x + 9], [4, x + 10], [4, x + 24], [0, x + 24]], 'x', { segments: 40 }), 0, senderPort.y, senderPort.z),
    extrude(trace(blend(5, circle(senderPort.z, senderPort.y, 13), circle(senderPort.z + 4, senderPort.y + 15, 5)), [-250, -160, 190, 270], 0.7), 'x', x - 5, x, { chamferStart: 1 }),
    aim(plug(10, 15, 20), [x - 7, senderPort.y, senderPort.z - 9], [x - 7, senderPort.y, senderPort.z - 40]),
  ])
}
/** Valve N316 that lets vacuum reach the flap unit. */
export const buildN316 = (): BufferGeometry => {
  const at: Spot = [-172, 330, -206]
  return combine([
    moved(extrude(trace(box(-11, 11, -13, 13, 4), [-20, 20, -20, 20], 0.7), 'y', -16, 16, { chamferStart: 1, chamferEnd: 1 }), ...at),
    aim(plug(13, 9, 18), [at[0], at[1] + 15, at[2]], [at[0], at[1] + 40, at[2]]),
    // Foot on the first runner
    solidPipe([[at[0] + 8, at[1] - 8, at[2]], [-150, 322, -204], [-139, 315, -204]], 5, 18),
    // Vacuum hoses to the unit and from the plenum
    solidPipe([[at[0], at[1] - 6, at[2] + 12], [-180, 334, -184], [-181, 380, -166], [vacuumUnit.x + 7, 384, vacuumUnit.z], [vacuumUnit.x + 7, vacuumUnit.y + 30.1, vacuumUnit.z]], 3, 14),
    solidPipe([[at[0], at[1] - 14, at[2] - 4], [-176, 290, -212], [-172, 262, -212], [-152, 250, -204]], 3, 14),
  ])
}
export const buildManifoldBolts = (): BufferGeometry => {
  const one = bolt({ thread: 6, length: 26, head: 8, headHeight: 5.5, flange: 13 }).applyMatrix4(new Matrix4().makeRotationX(Math.PI / 2))
  return set(studs.map(([x, y]) => moved(one, x, y, near - 9.05)))
}
/** Screws between the plastic and the metal part. */
export const buildUpperManifoldScrews = (): BufferGeometry => {
  const small = bolt({ thread: 5.6, length: 15, head: 8, headHeight: 5, flange: 12 }).applyMatrix4(new Matrix4().makeRotationX(Math.PI / 2))
  return set(upperScrews.map(([x, y]) => moved(small, x, y, J.z - 9.05)))
}

// ------------------------------------------------------------ throttle

const throttleTop = T.y + 54
export function buildThrottleBody(): BufferGeometry {
  const plan = [130, 290, -270, -130] as const
  const square = blend(4, box(T.x - 34, T.x + 34, T.z - 34, T.z + 34, 6))
  const corners: Point[][] = [-1, 1].flatMap((a) => [-1, 1].map((c) => circleLoop(T.x + a * 28, T.z + c * 28, 2.9, 24)))
  const motor = blend(5, box(T.x + 24, T.x + 62, T.z - 24, T.z + 24, 9), circle(T.x, T.z, T.r + 4))
  const solids = [
    extrude(withHoles(trace(square, plan), corners), 'y', T.y + 0.05, T.y + 9, { chamferEnd: 1 }),
    moved(rod('y', T.r + 4.5, T.y + 0.05, throttleTop, 1, (_, n) => (n.y > 0.8 ? 1 : 0), 64), T.x, 0, T.z),
    extrude(trace(motor, plan), 'y', T.y + 16, T.y + 44, { chamferStart: 1.5, chamferEnd: 1.5 }),
    moved(rod('z', 8, T.z - 38, T.z + 34, 1, 0, 36), T.x, T.y + 27, 0),
  ]
  const tools = [
    moved(rod('y', T.r, T.y - 10, throttleTop + 10, 0, 2, 72), T.x, 0, T.z),
    moved(rod('z', 4.05, T.z - 33, T.z + 40, 0, 1, 24), T.x, T.y + 27, 0),
  ]
  return combine(solids.map((g) => drill(g, ...tools)))
}
/** Cover of the drive motor with the plug. */
export const buildThrottleLid = (): BufferGeometry => {
  const plan = [130, 290, -270, -130] as const
  return combine([
    extrude(trace(box(T.x + 27, T.x + 60, T.z - 22, T.z + 22, 8), plan), 'y', T.y + 44.05, T.y + 52, { chamferEnd: 2 }),
    aim(plug(20, 11, 18), [T.x + 61, T.y + 30, T.z], [T.x + 90, T.y + 30, T.z]),
  ])
}
/** Plate on its shaft, drawn around the shaft in the closed position. */
export const buildThrottlePlate = (): BufferGeometry =>
  combine([revolve([[0, -1], [T.r - 0.35, -1], [T.r - 0.2, 0], [T.r - 0.35, 1], [0, 1]], 'y', { segments: 72, finish: 1 }), rod('z', 4, -31, 33, 0.4, 1, 24)])
export const buildThrottleBolts = (): BufferGeometry => {
  const one = bolt({ thread: 5, length: 20, head: 8, headHeight: 5, flange: 11 }).applyMatrix4(new Matrix4().makeRotationX(Math.PI))
  return set([-1, 1].flatMap((a) => [-1, 1].map((c) => moved(one, T.x + a * 28, T.y + 9.05, T.z + c * 28))))
}

// ------------------------------------------------------------ engine cover with air filter

const lid = { low: 446, high: 492 }
const plan = [-260, 280, -270, 150] as const
const coverEdge: Outline = blend(20, box(-186, 243, -238, 92, 30), box(-150, 200, -244, 100, 30))
const filterBox = box(-120, 150, -222, -112, 8)
const outlet = circle(T.x, T.z, T.r + 5.5)
const coilWindow: Outline = box(-60, 20, 30, 62, 12)

/** Lower shell: carries the filter box and the outlet to the throttle. */
export function buildCoverBase(): BufferGeometry {
  const floor = cut(grow(coverEdge, -7), grow(outlet, -4), grow(coilWindow, 3))
  const solids = [
    extrude(trace(floor, plan), 'y', lid.low, lid.low + 3, { chamferStart: 0.6 }),
    extrude(trace(cut(grow(filterBox, 3), filterBox), plan), 'y', lid.low + 2, lid.low + 24, { chamferEnd: 0.6 }),
    extrude(trace(cut(outlet, grow(outlet, -4.5)), plan), 'y', throttleTop + 0.2, lid.low + 24, { chamferStart: 1 }),
    // Air path from the filter box to the outlet, and the cold air inlet
    extrude(trace(cut(grow(box(148, T.x, -218, -176, 8), 3), box(140, T.x + 10, -218, -176, 8), outlet), plan), 'y', lid.low + 2, lid.low + 24),
    extrude(trace(cut(grow(box(-150, -60, -60, 60, 24), 3), box(-150, -60, -60, 60, 24), box(-120, -90, -90, -40)), plan), 'y', lid.low + 2, lid.low + 24),
    extrude(trace(join(...[-100, -50, 0, 50, 100, 150].map((x) => box(x - 1, x + 1, -100, 84)), ...[-90, -30, 30, 70].map((z) => box(-170, 210, z - 1, z + 1))), plan), 'y', lid.low - 5, lid.low + 0.5),
  ]
  const holes = [
    moved(rod('y', T.r + 1, 300, 520, 0, 0, 64), T.x, 0, T.z),
    extrude(trace(box(138, 160, -214, -180, 4), plan), 'y', lid.low + 6, lid.low + 28),
    extrude(trace(box(T.x - 36, T.x - 20, -214, -180, 4), plan), 'y', lid.low + 6, lid.low + 28),
    extrude(trace(box(-112, -88, -118, -50, 4), plan), 'y', lid.low + 6, lid.low + 28),
    extrude(trace(grow(coilWindow, 3), plan), 'y', lid.low - 20, lid.low + 5),
  ]
  return combine(solids.map((g, i) => drill(g, ...(i === 5 ? holes.slice(-1) : holes))))
}
const sq = (v: number) => Math.max(0, v) ** 2
const capAt: Point = [-229, -52]
/** Upper shell: it reaches over the whole engine and bends down at the intake side and over the flywheel. A silver band runs across it. */
export function buildCover(): BufferGeometry {
  const edge = blend(34, box(-262, 232, -262, 88, 44), box(-215, 266, -270, 60, 54), box(-190, 190, -250, 112, 40), box(0, 250, -200, 100, 26))
  const C = curvedCover({
    edge, area: [-275, 280, -285, 125], wall: 3.2, round: 17,
    crown: (x, z) => 501 - 0.00016 * sq(Math.abs(x - 10)) - 0.0022 * sq(-150 - z) - 0.0028 * sq(x - 170) - 0.0011 * sq(z - 10),
    rim: (x, z) => 434 - 0.004 * sq(x - 150) - 0.002 * sq(-130 - z) + 0.0012 * sq(-120 - x),
  })
  const way: Point[] = [[26, 74], [32, 20], [44, -60], [62, -140], [84, -215], [104, -290]]
  const band = blend(1, ...way.slice(1).map((p, i) => bar(way[i]!, p, 41)))
  const inside = (shape: Outline, by: number) => overlap(shape, grow(edge, -by))
  const cap = circle(...capAt, 29)
  const hollow = circle(-60, 52, 21)
  return C.join(
    C.shell([{ shape: inside(grow(band, 2.2), 0.5), deep: 2 }, { shape: hollow, deep: 2.4 }], [cap]),
    C.skin(inside(band, 3), -2.6, 1.6, 1), C.skin(cut(grow(cap, 5), grow(cap, 0.02)), -14, 1.5),
    C.skin(cut(grow(hollow, 3), hollow), -2, 1.4), C.skin(flat(letters('1.6 FSI', 23, 3.6).shape, -112, -138), -1, 1.3, 1, 0.6),
    // Mouth of the cold air inlet at the corner over the gearbox
    drill(moved(rod('z', 25, 95.5, 114, 2, 0, 48), 206, 446, 0), moved(rod('z', 21, 99, 120, 0, 0, 44), 206, 446, 0)),
  )
}
export function buildAirFilter(): BufferGeometry {
  const x0 = -116
  const x1 = 146
  const count = 54
  const loop: Point[] = []
  for (let i = 0; i <= count; i++) loop.push([x0 + 6 + ((x1 - x0 - 12) * i) / count, i % 2 ? 17.5 : 2])
  const back = loop.map(([x, y]): Point => [x, y + 1.2]).reverse()
  const pleats = extrude([{ outer: [...loop, ...back], holes: [] }], 'z', -213, -121)
  const frame = extrude(trace(cut(box(x0 + 0.4, x1 - 0.4, -218, -116, 6), box(x0 + 6, x1 - 6, -213.5, -120.5, 3)), plan), 'y', 0, 19.5, { chamferEnd: 1, chamferStart: 1 })
  return moved(combine([pleats, frame]), 0, lid.low + 3.1, 0)
}
/** Flap with its wax element that mixes warm air into the cold air. */
export function buildHotAirRegulator(): BufferGeometry {
  return combine([
    moved(extrude(trace(box(-132, -78, -3, 3, 2), [-160, -50, -10, 10], 0.7), 'y', 0, 19, { chamferEnd: 0.6 }), 0, lid.low + 3.1, 20),
    moved(rod('y', 3, lid.low + 3.1, lid.low + 26, 0.4, 1, 20), -105, 0, 27),
    moved(revolve([[0, -126], [6, -126], [7, -125], [7, -108], [4, -106], [4, -92], [0, -92]], 'x', { segments: 32, finish: 1 }), 0, lid.low + 14, 42),
    extrude(trace(box(-128, -120, 24, 54, 2), plan, 0.8), 'y', lid.low + 3.05, lid.low + 9),
  ])
}
export const buildG299 = (): BufferGeometry =>
  combine([
    moved(revolve([[0, 148], [4, 148], [4, 162], [8, 163], [8, 176], [0, 176]], 'x', { segments: 32 }), 0, lid.low + 14, -197),
    extrude(trace(box(160, 178, -205, -189, 3), plan, 0.7), 'y', lid.low + 3.3, lid.low + 22, { chamferEnd: 1 }),
  ])

/** Where the fuel rail crosses the injector axis. */

/** Studs with rubber mounts under the engine cover. */
export const buildCoverMounts = (): BufferGeometry =>
  set(coverStuds.map(([x, z]) => {
    const from = top.camY + 33.05
    return moved(combine([
      revolve([[0, from - 9], [3, from - 9], [3, from], [5.5, from], [5.5, from + 7], [3.2, from + 8], [3.2, lid.low - 16], [5, lid.low - 13], [0, lid.low - 9]], 'y', { segments: 24, finish: 1 }),
      revolve([[5.1, lid.low - 17], [11, lid.low - 17], [12, lid.low - 15], [12, lid.low - 6.5], [11, lid.low - 5.1], [0, lid.low - 5.1], [0, lid.low - 8.9], [5.1, lid.low - 12.9]], 'y', { segments: 32 }),
    ]), x, 0, z)
  }))
