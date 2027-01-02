import { Matrix4, type BufferGeometry } from 'three'
import { aim, bore, pipe, plug, solidPipe, type Spot } from '../../../core/geometry/pipe'
import { blend, circle, circleLoop, trace, type Point } from '../../../core/geometry/outline'
import { combine, drill, extrude, moved, revolve, rod, weld } from '../../../core/geometry/solid'
import { rollerDisc } from '../../../core/parts/chains'
import { fuelParts } from '../../fours/fuel'
import type { Four } from '../../fours/layout'
import type { Routes } from '../../fours/routes'
import { tappetHeight } from '../../fours/valvetrain'
import type { Side } from '../../vr6/layout'
import { X } from '../../vr6/places'
import { layout as L } from './layout'
import { chains, injectors, joinLine, pumpBase, pumpCam, pumpFeed, pumpLine, pumpOut, pumpPlace, pumpShaft, pumpX, rails } from './places'

// ------------------------------------------------------------ injectors, built at x = 0
const along = (i: typeof injectors.near) => new Matrix4().makeTranslation(i.tip.x, i.tip.y, i.tip.z).multiply(new Matrix4().makeRotationX(Math.atan2(i.out.z, i.out.y)))
const of = (s: Side) => (s > 0 ? injectors.near : injectors.far)
/** Where the wide part begins, outside the head */
const wideAt = (s: Side) => (s > 0 ? 40.5 : 172.5)
export const injectorInHead = (s: Side) => ({
  hole: revolve([[0, -5], [4.05, -5], [4.05, 16], [5.55, 17], [5.55, 200], [0, 200]], 'y', { segments: 36, finish: 1 }).applyMatrix4(along(of(s))),
  boss: rod('y', s > 0 ? 8 : 9, 18, s > 0 ? 38 : 150, 0.5, 0, 36).applyMatrix4(along(of(s))),
  ...(s < 0 ? { column: rod('y', 8, 17, 150, 0.5, 0, 36).applyMatrix4(along(of(s))) } : {}),
})
/** The two rows have injectors of different length */
export const injector = (s: Side) => {
  const w = wideAt(s)
  return combine([
    revolve([[0, -1.5], [2.6, -1.5], [3.9, 0], [3.9, 16.4], [5.45, 18], [5.45, w], [7.6, w + 0.5], [7.6, w + 10.5], [6, w + 11], [6, w + 20], [5, w + 21], [0, w + 21]], 'y', { segments: 40, finish: 0.5 }),
    aim(plug(11, 8, 14), [0, w + 5.5, s > 0 ? 6.5 : -6.5], [0, w + 4, s > 0 ? 40 : -40]),
  ]).applyMatrix4(along(of(s)))
}
const g247X = 97.5
export const g247Way: [Spot, Spot] = [[g247X, rails.near.at[1] - 4, rails.near.at[2] + 7], [g247X, rails.near.at[1] - 12, rails.near.at[2] + 21]]
const reliefX = -65
const rail = (s: Side, more: BufferGeometry[], cut: BufferGeometry[]) => {
  const R = s > 0 ? rails.near : rails.far
  const i = of(s)
  const xs = L.cylinders.filter((c) => L.rowOf(c) === s).map((c) => L.cylinderX(c))
  const sleeve = wideAt(s) + 12.5
  const body = (r: number, a: number, b: number, finish: number) => moved(rod('x', r, a, b, 0.8, finish, 36), 0, R.at[1], R.at[2])
  return drill(weld([body(R.r, R.from, R.to, 0.4), ...xs.map((x) => solidPipe([i.at(x, i.rail), i.at(x, sleeve)], 7.6, 32, 0.4)), ...more]), body(R.r - 2.8, R.from + 3, R.to - 3, 0), ...xs.map((x) => bore([i.at(x, i.rail - 2), i.at(x, sleeve)], 6.05, 3, 30)), ...cut)
}
/** Lower rail, for cylinders 2, 4 and 6, with the seat of the pressure sender */
export const railNear = () => rail(1, [solidPipe(g247Way, 8, 28, 0.5)], [bore(joinLine.slice(-2), 4.05, 1, 20), bore([rails.near.at.map((v, i) => (i === 0 ? g247X : v)) as unknown as Spot, g247Way[1]], 5.05, 4, 24)])
/** Upper rail, for cylinders 1, 3 and 5, with the seat of the relief valve */
export const railFar = () => rail(-1, [moved(rod('y', 8, rails.far.at[1] + 2, rails.far.at[1] + 15, 0.6, 0.8, 32), reliefX, 0, rails.far.at[2])], [bore(joinLine.slice(0, 2), 4.05, 1, 20), bore(pumpLine.slice(-2), 4.05, 1, 20), moved(rod('y', 5.05, rails.far.at[1], rails.far.at[1] + 30, 0, 1, 28), reliefX, 0, rails.far.at[2])])
const at = (y: number) => rails.far.at[1] + y
export const relief = () => moved(combine([revolve([[0, at(4)], [3, at(4)], [5, at(6)], [5, at(15.05)], [8, at(15.05)], [8, at(20)], [4, at(21)], [4, at(28)], [0, at(28)]], 'y', { segments: 32, finish: 1 })]), reliefX, 0, rails.far.at[2])
export const g247 = () => aim(combine([
  revolve([[0, -11], [5, -11], [5, 0.05], [10, 0.05], [10, 7], [0, 7]], 'y', { segments: 36, finish: 1 }), revolve([[0, 6.9], [9.5, 6.9], [10, 8], [10, 20], [8, 22], [0, 22]], 'y', { segments: 36 }), moved(plug(13, 9, 15), 0, 21.5, 0),
]), g247Way[1], [g247X, g247Way[1][1] - 8 * 2, g247Way[1][2] + 14 * 2])

// ------------------------------------------------------------ pump, built around its own cam and then put in its place
const none: Spot[] = []
const made = fuelParts({ cylinders: [], camY: 0, cylinderX: () => 0 } as unknown as Four, { feed: pumpFeed, pumpOut, fuelLine: none, injector: {}, injectorSpot: () => [0, 0, 0], fuelPumpAt: { x: 0, z: 0, base: pumpBase }, rail: { from: 0, to: 0, r: 1, at: [0, 0, 0] } } as unknown as Routes, pumpCam)
export const { pump, pumpLid, pumpScrews, tappet, plunger, plungerSpring, inletValve, outletValve, n276, g410 } = made
const put = (g: BufferGeometry) => g.applyMatrix4(pumpPlace)
/** What the head needs for the pump: room for the cam, the way of the tappet and a slanted seat */
export const headSolids = () => [
  moved(rod('x', 25, 192.4, 229, 0.8, 0.3, 56), 0, pumpShaft[1], pumpShaft[0]), put(rod('y', 17.5, 4, pumpBase - 2, 0, 0, 52)),
  put(extrude(trace(blend(6, circle(0, 0, 21), ...made.pumpFeet.map((p) => circle(...p, 8))), [-50, 50, -50, 60]), 'y', pumpBase - 24, pumpBase - 0.05, { chamferStart: 2, finish: (_, n) => (n.y > 0.8 ? 1 : 0) })),
]
export const headTools = () => [
  moved(rod('x', 20.6, 200, X.rear + 12, 0, 0, 64), 0, pumpShaft[1], pumpShaft[0]), moved(rod('x', 8.05, 194, 202, 0, 1, 36), 0, pumpShaft[1], pumpShaft[0]),
  put(rod('y', 14.05, 9, pumpBase + 6, 0, 1, 56)), ...made.pumpFeet.map(([x, z]) => put(moved(rod('y', 3.05, pumpBase - 16, pumpBase + 6, 0, 1, 20), x, 0, z))),
]
/** Wheel for the cam chain, its shaft and the cam with two lobes, all in one piece. Drawn around its axis. */
export const pumpWheel = () => {
  const loop = Array.from({ length: 200 }, (_, i): Point => {
    const a = (i / 200) * Math.PI * 2
    const h = tappetHeight(pumpCam, a)
    const slope = (tappetHeight(pumpCam, a + 1e-4) - tappetHeight(pumpCam, a - 1e-4)) / 2e-4
    return [h * Math.sin(a) + slope * Math.cos(a), h * Math.cos(a) - slope * Math.sin(a)]
  })
  return combine([rollerDisc(chains.pump!.teeth, chains.pitch, 3.15, X.cams - 2.4, X.cams + 2.4, 8.95), rod('x', 9, 216, X.cams + 4, 0.6, 1, 40), rod('x', 8, 194.5, 202, 0.6, 1, 36), rod('x', 20.5, X.rear + 1, 228.8, 0.4, 1, 64), extrude([{ outer: loop, holes: [] }], 'x', pumpX - pumpCam.half, pumpX + pumpCam.half, { finish: 1 }), rod('x', 8.5, 201, 218, 0, 1, 36)])
}
const nut = (a: Spot, b: Spot) => aim(extrude([{ outer: circleLoop(0, 0, 8, 6), holes: [circleLoop(0, 0, 4.02, 24)] }], 'y', 0, 9, { chamferStart: 0.8, chamferEnd: 0.8, finish: 1 }), a, b)
const beside = (x: number, r: { at: Spot }): Spot => [x, r.at[1], r.at[2]]
export const lineOut = () => combine([pipe(pumpLine, 4, 2.4, 18, 1), nut(pumpLine[0]!, pumpLine[1]!), nut(beside(rails.far.to + 0.05, rails.far), beside(rails.far.to + 30, rails.far))])
export const lineBetween = () => combine([pipe(joinLine, 4, 2.4, 18, 1), nut(beside(rails.far.from - 0.05, rails.far), beside(rails.far.from - 30, rails.far)), nut(beside(rails.near.from - 0.05, rails.near), beside(rails.near.from - 30, rails.near))])
