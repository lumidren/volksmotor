import { BufferGeometry, Matrix4, Vector3 } from 'three'
import { bolt } from '../../../core/geometry/bolt'
import { box, circle, circleLoop, blend, trace, withHoles, type Point } from '../../../core/geometry/outline'
import { aim, bore, pipe, plug, solidPipe, type Spot } from '../../../core/geometry/pipe'
import { combine, set, drill, extrude, moved, revolve, rod, spring, tube } from '../../../core/geometry/solid'
import { injectorAxis } from './head'
import { railAt } from './intake'
import { layout as L, pumpCam, pumpFeet, top } from './layout'
import { railDistance } from './outerLayout'
import { places } from './places'

const bores = L.cylinders.map((c) => L.cylinderX(c))
const px = pumpCam.x
const pz = -top.camZ
/** Top of the seat on the camshaft housing. */
const seat = top.camY + 38
const base = seat + 0.05

// ------------------------------------------------------------ high-pressure pump

const chamber = { low: base + 20, high: base + 27 }
export const pumpScrews: Point[] = pumpFeet
/** Outlet to the rail, feed from the tank and the valve N276, all on the pump body. */
export const pumpOut: [Spot, Spot] = [[px + 20, base + 23.5, pz], [px + 40, base + 23.5, pz]]
const feed: [Spot, Spot] = [[px, base + 36, pz - 20], [px, base + 36, pz - 42]]
export function buildFuelPump(): BufferGeometry {
  const plan = [20, 150, -110, 0] as const
  const shape = blend(5, box(px - 22, px + 22, pz - 20, pz + 20, 7), ...pumpScrews.map(([x, z]) => circle(x, z, 8)))
  const solids = [
    extrude(withHoles(trace(shape, plan), pumpScrews.map(([x, z]) => circleLoop(x, z, 3.3, 28))), 'y', base, base + 12, { chamferEnd: 1, finish: (p, n) => (n.y < -0.8 && p.y < base + 1 ? 1 : 0) }),
    extrude(trace(box(px - 22, px + 22, pz - 20, pz + 20, 6), plan), 'y', base + 11, base + 42, { chamferEnd: 1.5 }),
    moved(rod('y', 13.6, base - 6, base + 2, 0.8, 1, 48), px, 0, pz),
    solidPipe(pumpOut, 8, 28, 1),
    solidPipe(feed, 6, 24, 1),
  ]
  const tools = [
    moved(rod('y', 5.03, base - 20, chamber.low + 0.5, 0, 2, 32), px, 0, pz),
    moved(rod('y', 6.5, chamber.low, chamber.high, 0, 1, 32), px, 0, pz),
    moved(rod('y', 4.55, chamber.high - 1, base + 34.5, 0, 1, 28), px, 0, pz),
    moved(rod('y', 16, base + 34, base + 60, 0, 1, 56), px, 0, pz),
    bore([[px + 5, base + 23.5, pz], [px + 22, base + 23.5, pz]], 2.4, 0.5, 18),
    bore([[px + 21, base + 23.5, pz], [px + 40, base + 23.5, pz]], 5.05, 1, 24),
    bore([[px, base + 36, pz - 12], feed[1]], 3.4, 2, 20),
    bore([[px - 5, base + 23.5, pz], [px - 14, base + 23.5, pz]], 2, 0.5, 18),
    moved(rod('x', 9.05, px - 40, px - 12.5, 0, 1, 36), 0, base + 23.5, pz),
  ]
  return combine(solids.map((g) => drill(g, ...tools)))
}
/** Lid with the pressure damper. */
export const buildPumpLid = (): BufferGeometry =>
  moved(combine([
    revolve([[0, base + 42.05], [19.6, base + 42.05], [19.6, base + 46], [17, base + 50], [0, base + 51]], 'y', { segments: 56, finish: 0.4 }),
    revolve([[0, base + 36.5], [14.5, base + 36.5], [15.8, base + 38], [15.8, base + 42.1], [0, base + 42.1]], 'y', { segments: 56, finish: 1 }),
  ]), px, 0, pz)
/** Height of the tappet's upper face when the double cam is at its lowest, and the plunger on it. */
const { tappetRest } = places
export const buildTappet = (): BufferGeometry =>
  revolve([[0, 0.02], [13, 0.02], [14, 1], [14, 14.5], [12, 14.5], [12, 3.5], [0, 3.5]], 'y', { segments: 56, finish: 2 })
export const plungerLength = chamber.low - 1 - (tappetRest + 3.5) - pumpCam.lift + 4
export const buildPlunger = (): BufferGeometry =>
  combine([
    rod('y', 5, 3.55, 3.55 + plungerLength, 0.5, 2, 40),
    revolve([[5.02, 4.4], [9.8, 4.4], [10.4, 5], [10.4, 6], [6.5, 6.4], [5.02, 7.6]], 'y', { segments: 40, finish: 1 }),
  ])
export const buildPlungerSpring = (): BufferGeometry => spring(7.9, 1.9, 4.4, places.plungerSpringRoom - 0.1)
export const buildInletValve = (): BufferGeometry =>
  moved(revolve([[0, chamber.high - 2], [3.9, chamber.high - 2], [4.3, chamber.high - 1], [4.3, chamber.high + 1], [1.6, chamber.high + 2], [1.6, base + 33.5], [0, base + 33.5]], 'y', { segments: 32, finish: 1 }), px, 0, pz)
export const buildOutletValve = (): BufferGeometry =>
  combine([
    moved(revolve([[0, px + 23.5], [2, px + 23.5], [4.6, px + 25.5], [4.6, px + 27.5], [1.6, px + 28], [1.6, px + 34], [0, px + 34]], 'x', { segments: 32, finish: 1 }), 0, base + 23.5, pz),
    moved(spring(3.4, 0.9, 5, 9).applyMatrix4(new Matrix4().makeRotationZ(-Math.PI / 2)), px + 27.7, base + 23.5, pz),
  ])
/** Fuel pressure control valve N276. */
export const buildN276 = (): BufferGeometry =>
  combine([
    moved(revolve([[0, px - 13], [1.4, px - 13], [1.4, px - 16], [8.9, px - 17], [8.9, px - 22.05], [15, px - 22.05], [15, px - 25], [13, px - 26], [13, px - 46], [11, px - 48], [0, px - 48]], 'x', { segments: 48, finish: 0.4 }), 0, base + 23.5, pz),
    aim(plug(14, 10, 20), [px - 38, base + 35, pz], [px - 38, base + 60, pz]),
  ])
/** Low-pressure sender G410 on the feed. VW dropped it from model year 2006. */
export const buildG410 = (): BufferGeometry => {
  const z = pz - 42.05
  return combine([
    moved(tube('z', 3.4, 9, z - 16, z, 0.8, 1, 36), px, base + 36, 0),
    aim(combine([revolve([[0, 8], [8, 8], [8, 20], [0, 20]], 'y', { segments: 6, finish: 1 }), revolve([[0, 19.9], [9, 19.9], [10, 21], [10, 32], [0, 32]], 'y', { segments: 36 }), moved(plug(13, 10, 18), 0, 31.5, 0)]), [px, base + 36, z - 8], [px - 30, base + 36, z - 8]),
    moved(solidPipe([[px, base + 36, z - 15], [px, base + 36, z - 24]], 4.6, 20, 1), 0, 0, 0),
  ])
}
export const buildPumpScrews = (): BufferGeometry => {
  const one = bolt({ thread: 6, length: 30, head: 8, headHeight: 6, flange: 12.5 }).applyMatrix4(new Matrix4().makeRotationX(Math.PI))
  return set(pumpScrews.map(([x, z]) => moved(one, x, base + 12.05, z)))
}

// ------------------------------------------------------------ rail, line and injectors

const railEnds = { from: -150, to: 158 }
const along = (b: number, d: number): Spot => {
  const p = injectorAxis.from.clone().addScaledVector(injectorAxis.direction, d)
  return [b, p.y, p.z]
}
export const senderG247: [Spot, Spot] = [[0, railAt.y, railAt.z], [0, railAt.y - 30, railAt.z - 4]]
export function buildRail(): BufferGeometry {
  const r = 10.4
  const solids = [
    moved(rod('x', r, railEnds.from, railEnds.to, 1, 0, 40), 0, railAt.y, railAt.z),
    ...bores.map((b) => solidPipe([along(b, railDistance), along(b, 99)], 10.2, 32)),
    moved(rod('x', 8, railEnds.to - 1, railEnds.to + 12, 0.6, 1, 32), 0, railAt.y, railAt.z),
    moved(rod('x', 11.5, railEnds.from - 8, railEnds.from + 8, 0.8, 0.5, 40), 0, railAt.y, railAt.z),
    solidPipe([senderG247[0], [0, railAt.y - 14.9, railAt.z - 2]], 9.5, 30),
  ]
  const tools = [
    moved(rod('x', 6.4, railEnds.from + 4, railEnds.to - 4, 1, 0, 36), 0, railAt.y, railAt.z),
    moved(rod('x', 2.6, railEnds.to - 8, railEnds.to + 20, 0, 1, 20), 0, railAt.y, railAt.z),
    moved(rod('x', 6.05, railEnds.from - 14, railEnds.from + 8, 0, 1, 32), 0, railAt.y, railAt.z),
    ...bores.map((b) => bore([along(b, 113), along(b, 99)], 8.05, 4, 32)),
    bore([senderG247[0], [0, railAt.y - 14.9, railAt.z - 2]], 5.05, 4, 26),
  ]
  return combine(solids.map((g) => drill(g, ...tools)))
}
/** Opens at 120 bar and lets fuel return to the low-pressure side. */
export const buildRelief = (): BufferGeometry => {
  const x = railEnds.from
  return moved(combine([
    revolve([[0, x + 7], [3, x + 7], [6, x + 4], [6, x - 8.05], [9, x - 8.05], [9, x - 14], [4.4, x - 15], [4.4, x - 22], [0, x - 22]], 'x', { segments: 32, finish: 1 }),
  ]), 0, railAt.y, railAt.z)
}
export const fuelLine: Spot[] = [pumpOut[1], [px + 54, base + 23.5, pz - 2], [146, base + 14, -74], [158, base - 20, -112], [175, 318, -139], [177, 284, railAt.z], [176, railAt.y + 2, railAt.z], [170.1, railAt.y, railAt.z]]
export const buildFuelLine = (): BufferGeometry => {
  const nut = (at: Spot, to: Spot) => aim(extrude([{ outer: circleLoop(0, 0, 9, 6), holes: [circleLoop(0, 0, 4, 24)] }], 'y', 0, 11, { chamferStart: 0.8, chamferEnd: 0.8, finish: 1 }), at, to)
  return combine([
    pipe([...fuelLine.slice(0, -2), [183, railAt.y + 8, railAt.z], [180, railAt.y, railAt.z], [175, railAt.y, railAt.z], [170.2, railAt.y, railAt.z]], 4, 2.4, 18, 1),
    nut([pumpOut[1][0] + 0.1, pumpOut[1][1], pumpOut[1][2]], [pumpOut[1][0] + 30, pumpOut[1][1], pumpOut[1][2]]),
  ])
}
/** Injector along its own axis, 0 at the tip. */
export function buildInjector(): BufferGeometry {
  const d = injectorAxis.direction
  const g = combine([
    revolve([[0, -2], [2.6, -2], [3.2, -1], [3.9, 0.5], [3.9, 15.9], [6.5, 16.6], [7.9, 18.2], [7.9, 47], [11, 51], [11, 64], [10, 66], [7, 68], [7, 97], [7.9, 98], [7.9, 110], [5, 112], [0, 112]], 'y', { segments: 48, finish: (p) => (p.y < 46 || p.y > 96 ? 1 : 0.2) }),
    // Teflon seal at the tip
    revolve([[3.92, 4], [4.05, 4.2], [4.05, 7.8], [3.92, 8]], 'y', { segments: 40, finish: 0 }),
  ])
  const socket = aim(plug(12, 9, 18), [0, 84, -5], [0, 96, -30])
  return combine([g, socket]).applyMatrix4(new Matrix4().makeRotationX(-Math.acos(d.y))).translate(0, injectorAxis.from.y, injectorAxis.from.z)
}
/** High-pressure sender G247. */
export const buildG247 = (): BufferGeometry => {
  const [from, to] = senderG247
  const start = new Vector3(...to).sub(new Vector3(...from)).normalize().multiplyScalar(15.1).add(new Vector3(...from))
  return aim(combine([
    revolve([[0, -12], [5, -12], [5, 0], [11, 0], [11, 8], [0, 8]], 'y', { segments: 36, finish: 1 }),
    extrude([{ outer: circleLoop(0, 0, 12, 6), holes: [] }], 'y', 1, 8, { chamferEnd: 0.8, finish: 1 }),
    revolve([[0, 7.9], [10.5, 7.9], [11, 9], [11, 24], [9, 26], [0, 26]], 'y', { segments: 36 }),
    moved(plug(14, 10, 18), 0, 25.5, 0),
  ]), [start.x, start.y, start.z], to)
}
