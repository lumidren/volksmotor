import type { BufferGeometry } from 'three'
import { aim, pipe, solidPipe, type Spot } from '../../../core/geometry/pipe'
import { bar, blend, box, circle, cut, polygon, trace, type Outline } from '../../../core/geometry/outline'
import { combine, drill, extrude, moved, revolve, rod, weld } from '../../../core/geometry/solid'
import { breatherLine, charcoal, engineLine, filter as F, fillerNeck, pump as U, returnLine, supplyLine, tank as T, x, y, z } from './layout'
import { arm, pin, ring } from './tools'

const PIPE = 4.6
/** Seen from above: u runs to the left, s to the back */
const plan = (shape: Outline): Outline => (a, b) => shape(a - x(0), -(b - z(0)))
const bounds = (u0: number, u1: number, s0: number, s1: number) => [x(u0), x(u1), z(s1), z(s0)] as const

/** Plastic tank under the rear bench: two shells with their seam, hollows for the exhaust and for the pump */
export function buildTank(): BufferGeometry {
  const [[u0, u1], [h0, h1], [s0, s1]] = [T.u, T.h, T.s]
  const all = bounds(u0 - 20, u1 + 20, s0 - 20, s1 + 20)
  const outline = blend(50, box(u0, u1, s0 + 60, s1, 52), box(u0 + 20, -20, s0, s1 - 40, 48))
  const shell = weld([
    extrude(trace(plan(outline), all, 4, 0.2), 'y', y(h0), y(h1), { chamferStart: 34, chamferEnd: 26 }),
    extrude(trace(plan(blend(12, (u, v) => outline(u, v) - 8)), all, 4, 0.2), 'y', y(292), y(298)),
  ])
  const top = (u: number, s: number, r: number, depth: number) => moved(rod('y', r, y(h1) - depth, y(h1) + 20, 0, 0, 56), x(u), 0, z(s))
  // Grooves for the straps and a dent over the axle tube
  return drill(shell, top(U.u, U.s, 82, 10), moved(rod('x', 60, x(u0 - 40), x(u1 + 40), 0, 0, 48), 0, y(h1 + 26), z(s1 + 6)))
}
export const buildStraps = (): BufferGeometry => combine([-360, 20].flatMap((u) => {
  const low = T.h[0] - 1
  const path = polygon([[T.s[0] - 34, 330], [T.s[0] - 34, 326], [T.s[0] + 26, 320], [T.s[0] + 30, low + 2], [T.s[0] + 34, low - 2], [T.s[1] - 32, low - 2], [T.s[1] + 2, low + 34], [T.s[1] + 4, 372], [T.s[1] + 29, 376], [T.s[1] + 29, 380], [T.s[1] - 1, 376], [T.s[1] - 2, low + 36], [T.s[1] - 34, low + 2], [T.s[0] + 36, low + 2], [T.s[0] + 32, 324]], 0.4)
  return [extrude(trace((a, b) => path(-(a - z(0)), b - y(0)), [z(T.s[1] + 40), z(T.s[0] - 44), y(low - 10), y(390)], 2, 0.1), 'x', x(u), x(u + 34)), ...[[T.s[0] - 20, 322], [T.s[1] + 17, 370]].map(([s, h]) => moved(rod('y', 9, 0, 9, 1, 1, 6), x(u + 17), y(h!), z(s!)))]
}))

/** Delivery unit: flange with its connections, pump in its pot, strainer and gauge sender with float */
export function buildPump(): BufferGeometry {
  const put = (g: BufferGeometry) => moved(g, x(U.u), 0, z(U.s))
  const t = y(U.top)
  const pot = revolve([[0, y(192)], [54, y(192)], [54, y(330)], [51, y(330)], [51, y(197)], [0, y(197)]], 'y', { segments: 48 })
  return combine([
    put(revolve([[0, t - 12], [56, t - 12], [56, t - 2], [70, t - 2], [72, t], [72, t + 3], [60, t + 5], [0, t + 5]], 'y', { segments: 56 })),
    put(pot), put(rod('y', 22, y(204), y(322), 2, 0.8, 36)), put(rod('y', 12, y(322), y(346), 2, 0, 24)), put(moved(rod('y', 30, y(197), y(206), 2, 0, 30), 0)),
    ...[[44, 10], [-44, 10], [0, -46]].map(([a, b]) => put(moved(rod('y', 4, y(326), t - 10, 0.6, 1, 14), a, 0, b))),
    // Connections: supply, return and plug
    solidPipe([[x(U.u + 6), y(346), z(U.s)], [x(U.u + 12), y(380), z(U.s - 8)], [x(-222), t + 4, z(2992)], [x(-222), t + 16, z(2992)]], 5.4, 14), pin('y', [x(-222), t + 11, z(2992)], 7.4, 14), pin('y', [x(-250), t + 11, z(3000)], 7.4, 14),
    moved(extrude(trace(box(-15, 15, -9, 9, 3), [-20, 20, -14, 14], 2), 'y', 4, 24, { chamferEnd: 1.5 }), x(U.u - 14), t, z(U.s + 26)),
    // Gauge sender
    arm([[x(U.u - 54), y(300), z(U.s)], [x(U.u - 96), y(284), z(U.s + 20)], [x(U.u - 150), y(300), z(U.s + 40)]], 1.8, 10, 1), pin('x', [x(U.u - 158), y(300), z(U.s + 42)], 15, 36), moved(extrude(trace(box(-14, 14, -26, 26, 3), [-18, 18, -30, 30], 2), 'x', -62, -54), x(U.u), y(304), z(U.s)),
  ])
}
/** Locking ring that presses the flange onto the tank */
export const buildLockRing = (): BufferGeometry => moved(weld([
  revolve([[61, 5], [78, 1], [81, 1], [81, 5], [70, 9], [61, 9]], 'y', { segments: 64, finish: 0.5 }), ...Array.from({ length: 8 }, (_, i) => moved(extrude(trace(box(70, 88, -7, 7, 2), [60, 96, -12, 12], 2), 'y', 1.5, 8), 0, 0, 0).rotateY((i / 8) * Math.PI * 2)),
]), x(U.u), y(U.top), z(U.s))

/** Filter in a steel can, with the pressure regulator in its rear end */
export function buildFilter(): BufferGeometry {
  const at: Spot = [x(F.u), y(F.h), z(F.to)]
  const to: Spot = [x(F.u), y(F.h), z(F.from)]
  const l = F.to - F.from
  const r = F.r
  const port = (u: number, s0: number, s1: number) => aim(revolve([[0, 0], [5.6, 0], [5.6, 8], [7, 9], [7, 11], [5.6, 12], [5.6, s1 - s0], [0, s1 - s0]], 'y', { segments: 20, finish: 0.5 }), [x(u), y(F.h), z(s1)], [x(u), y(F.h), z(s0)])
  return combine([
    aim(revolve([[0, 4], [r - 6, 4], [r - 3, 6], [r, 12], [r, 20], [r + 1.5, 21], [r + 1.5, 24], [r, 25], [r, l - 12], [r - 6, l - 5], [0, l - 5]], 'y', { segments: 48, finish: 0.6 }), at, to), port(-400, F.from - 8, F.from + 6),
    ...[-409, -388].map((u) => port(u, F.to - 6, F.to + 14)), aim(revolve([[0, -12], [9, -12], [12, -8], [12, 5], [0, 5]], 'y', { segments: 28 }), [at[0], at[1] - 13, at[2]], [to[0], to[1] - 13, to[2]]),
  ])
}
export const buildFilterClamp = (): BufferGeometry => {
  const s = (F.from + F.to) / 2 + 6
  const band = cut(blend(4, circle(x(F.u), y(F.h), F.r + 4), bar([x(F.u), y(F.h)], [x(F.u) + F.r + 16, y(F.h)], 5), box(x(F.u) - 14, x(F.u) + 14, y(F.h), y(F.h) + 66, 3)), circle(x(F.u), y(F.h), F.r + 0.6), box(x(F.u) + F.r - 2, x(F.u) + 70, y(F.h) - 1.4, y(F.h) + 1.4))
  const g = extrude(trace(band, [x(F.u) - 50, x(F.u) + 60, y(F.h) - 50, y(F.h) + 80], 1.5, 0.1), 'z', z(s) - 14, z(s) + 14)
  return combine([g, moved(rod('y', 3.4, -12, 12, 1, 1, 12), x(F.u) + F.r + 14, y(F.h), z(s))])
}

const line = (points: Spot[], r: number) => pipe(points, r, r - 1.4, 14)
/** Quick coupling at the end of a fuel line */
const coupling = (at: Spot, towards: Spot) => aim(revolve([[5, 0], [8.6, 0], [9.4, 3], [9.4, 12], [7, 17], [5, 17]], 'y', { segments: 20 }), at, towards)
const coupled = (points: Spot[]) => combine([line(points, PIPE), coupling(points[0]!, points[1]!), coupling(points[points.length - 1]!, points[points.length - 2]!)])
export const buildSupply = () => coupled(supplyLine)
export const buildReturn = () => coupled(returnLine)
export const buildEngineLine = (end: Spot) => coupled(engineLine(end))

/** Filler neck with its bowl behind the flap, and the thin ventilation pipe beside it */
export function buildFillerNeck(): BufferGeometry {
  const [a, b] = [fillerNeck[0]!, fillerNeck[1]!]
  return combine([
    pipe(fillerNeck, 25, 22.4, 32), aim(revolve([[27, -14], [54, -22], [58, -22], [58, -18], [30, 0], [27, 0]], 'y', { segments: 48 }), a, b),
    solidPipe(fillerNeck.slice(1).map(([p, q, s]): Spot => [p + 20, q + 24, s + 14]), 6, 14), ring('y', [fillerNeck[5]![0], fillerNeck[5]![1], fillerNeck[5]![2]], 25, 28, 12),
  ])
}
export const buildCap = (): BufferGeometry => aim(combine([revolve([[0, -26], [30, -26], [32, -24], [32, -12], [26, -8], [22, 18], [0, 18]], 'y', { segments: 40 }), extrude(trace(box(-28, 28, -5, 5, 4), [-34, 34, -10, 10], 2), 'y', -38, -25, { chamferStart: 2 })]), fillerNeck[0]!, fillerNeck[1]!)

/** Vapour line from the two valves on the tank to the charcoal filter */
export const buildBreather = (): BufferGeometry => combine([line(breatherLine, 4.4), pin('y', [x(-60), y(412), z(2900)], 17, 18), pin('y', [x(-200), y(412), z(2800)], 13, 14)])
export function buildCharcoal(): BufferGeometry {
  const { u, h, s, r, height } = charcoal
  return combine([
    moved(revolve([[0, -height / 2], [r - 6, -height / 2], [r, -height / 2 + 6], [r, height / 2 - 20], [r + 3, height / 2 - 18], [r + 3, height / 2 - 12], [r - 2, height / 2 - 8], [r - 14, height / 2], [0, height / 2]], 'y', { segments: 52 }), x(u), y(h), z(s)),
    ...[[12, -4], [-16, 14]].map(([a, b]) => pin('y', [x(u + a!), y(h + height / 2 + 6), z(s) + b!], 7, 22)), moved(extrude(trace(box(-22, 22, -9, 9, 3), [-28, 28, -14, 14], 2), 'y', -40, 30), x(u - r - 6), y(h), z(s)),
  ])
}
