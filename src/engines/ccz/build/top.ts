import { BufferGeometry, Matrix4 } from 'three'
import { bolt } from '../../../core/geometry/bolt'
import { bar, blend, box, circle, circleLoop, cut, grow, trace, withHoles } from '../../../core/geometry/outline'
import { aim, plug, solidPipe } from '../../../core/geometry/pipe'
import { combine, drill, extrude, moved, revolve, rod, set } from '../../../core/geometry/solid'
import { letters } from '../../../core/geometry/letters'
import { curvedCover, flat } from '../../../core/parts/cover'
import { ignitionCoil, sparkPlug } from '../../../core/parts/plug'
import { layout as L, ports as P } from './layout'
import { coverStuds, fillerX, vacuumScrews, X } from './places'
import { flapAt } from './routes'

const plugLow = L.headBottom + 4
export const spark = () => sparkPlug(plugLow)
export const coil = () => ignitionCoil(plugLow + 31.05, L.camY + 27.1)
/** Hall sender G40 at the gearbox end of the inlet camshaft */
export const g40 = () => {
  const x = X.headRear + 0.05
  return combine([
    moved(revolve([[0, x - 5.5], [5.9, x - 5.5], [5.9, x], [10, x], [10, x + 12], [9, x + 14], [0, x + 14]], 'x', { segments: 36 }), 0, L.camY + 2, L.camZ),
    extrude(withHoles(trace(blend(5, circle(L.camZ, L.camY + 2, 11), circle(L.camZ + 17, L.camY - 6, 6)), [20, 110, 330, 400], 0.8), [circleLoop(L.camZ + 17, L.camY - 6, 2.8, 24)]), 'x', x, x + 4, { chamferEnd: 0.8 }),
    aim(plug(13, 9, 15), [x + 8, L.camY + 11, L.camZ], [x + 8, L.camY + 40, L.camZ]),
  ])
}
/** Vacuum pump with a swivelling vane, at the end of the exhaust camshaft */
const px = X.headRear + 0.05
export const vacuumBody = (): BufferGeometry => drill(combine([
  extrude(withHoles(trace(blend(7, circle(-L.camZ, L.camY - 4, 31), ...vacuumScrews.map(([z, y]) => circle(z, y, 8))), [-120, 10, 300, 430]), vacuumScrews.map(([z, y]) => circleLoop(z, y, 3.3, 24))), 'x', px, px + 24, { chamferEnd: 2 }),
]), moved(rod('x', 21, px - 5, px + 20, 0, 1, 56), 0, L.camY - 4, -L.camZ))
export const vacuumRotor = () => combine([rod('x', 14, px + 1, px + 19, 0.6, 1, 48), extrude(trace(box(-16.4, 16.4, -2, 2, 0.5), [-24, 24, -8, 8], 0.5), 'x', px + 2, px + 18, { finish: 1 }), rod('x', 8, 193, px + 2, 0.5, 1, 32)])
export const vacuumBolts = () => set(vacuumScrews.map(([z, y]) => bolt({ thread: 6, length: 35, head: 8, headHeight: 5.5, flange: 13 }).applyMatrix4(new Matrix4().makeRotationZ(Math.PI / 2)).translate(px + 24.05, y, z)))
export const fillerCap = () => moved(combine([
  revolve([[0, L.camY + 20], [12.9, L.camY + 20], [12.9, L.camY + 34.1], [18, L.camY + 34.1], [18, L.camY + 42], [16, L.camY + 44], [0, L.camY + 44]], 'y', { segments: 56 }),
  extrude(trace(box(-15, 15, -3.5, 3.5, 2), [-20, 20, -8, 8], 0.5), 'y', L.camY + 43.9, L.camY + 50, { chamferEnd: 1 }),
]), fillerX, 0, 0)

/** Vacuum motor of the intake flaps, with the rod to their shaft */
export const flapMotor = () => moved(combine([
  drill(revolve([[0, 184], [8.5, 184], [8.5, 170.1], [0, 170.1]].reverse() as [number, number][], 'x', { segments: 40 }), rod('x', 3.1, 168, 186, 0, 1, 24)),
  extrude(trace(blend(3, circle(0, 0, 7), bar([0, 0], [16, -10], 4)), [-20, 40, -30, 20], 0.5), 'x', 186.1, 190, { chamferEnd: 0.6, finish: 0.5 }),
  solidPipe([[193, -10, 16], [193, 6, 34]], 2, 14, 1), rod('x', 3, 189, 195, 0.4, 1, 20).translate(0, -10, 16),
  aim(revolve([[0, 0], [9, 0], [20, 5], [23, 9], [24.5, 13], [24.5, 16], [22, 23], [14, 28], [0, 30]], 'y', { segments: 56 }), [193, 6, 34], [193, 26, 56.5]),
  aim(revolve([[0, 0], [3, 0], [3, 12], [3.6, 13], [3, 15], [0, 15]], 'y', { segments: 24 }), [193, 25.9, 56.4], [193, 45.9, 78.9]),
]), 0, flapAt.up, flapAt.out).applyMatrix4(P.frame(1))

// ------------------------------------------------------------ cover, with plain letters and no badge
const lid = { low: 452 }
const sq = (v: number) => Math.max(0, v) ** 2
const smooth = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
/** It reaches over the whole engine and bends down far at the front. Four pads lie over the coils. */
export function cover(): BufferGeometry {
  const edge = blend(34, box(-216, 190, -128, 130, 40), box(-180, 214, -112, 110, 44), box(-196, 180, -96, 176, 54))
  const C = curvedCover({
    edge, area: [-232, 230, -145, 190], wall: 3.2, round: 16,
    crown: (x, z) => 502 - 0.00016 * sq(Math.abs(x)) - 0.0042 * sq(z - 92) - 0.0018 * sq(-80 - z) - 0.0012 * sq(x - 150),
    rim: (x, z) => 446 + 14 * smooth(108, 128, x) * smooth(150, 120, z) - 26 * smooth(118, 160, z) + 14 * smooth(-178, -196, x),
  })
  const filler = circle(fillerX, 0, 24)
  const pads = [-132, -44, 44, 132].map((x) => box(x - 27, x + 27, -96, -44, 10))
  const middle = box(-46, 184, -22, 66, 14)
  return C.join(
    C.shell([...pads.map((p) => ({ shape: cut(grow(p, 2), grow(p, -0.6)), deep: 2 })), { shape: cut(grow(middle, 2), middle), deep: 2.2 }, ...[-176, -160, -144].map((x) => ({ shape: box(x - 1.7, x + 1.7, -20, 92, 1.6), deep: 2 }))], [filler]),
    ...pads.flatMap((p, i) => [C.skin(grow(p, -3), -1, 2.2), C.skin(box(-132 + i * 88 - 13, -132 + i * 88 + 13, -84, -74, 4), 1, 4.2)]),
    ...[-8, 8].map((z) => C.skin(box(-32, 170, z - 5, z + 5, 4), -1, 2)), C.skin(cut(grow(filler, 5), grow(filler, 0.05)), -14, 1.6),
    C.skin(flat(letters('2.0 TSI', 25, 4).shape, 69, 41), -1, 1.6, 1, 0.6),
    ...coverStuds.map(([x, z]) => moved(drill(rod('y', 9, lid.low + 1, C.top(x, z) - 3, 0.5, 0, 28), rod('y', 5.2, lid.low - 5, lid.low + 14, 0, 0, 24)), x, 0, z)),
  )
}
export const coverMounts = (from: number) => set(coverStuds.map(([x, z]) => moved(combine([
  revolve([[0, from], [6, from], [6, from + 7], [3.2, from + 8], [3.2, lid.low + 2], [5, lid.low + 5], [5, lid.low + 12], [4, lid.low + 13], [0, lid.low + 13]], 'y', { segments: 24, finish: 1 }),
]), x, 0, z)))
