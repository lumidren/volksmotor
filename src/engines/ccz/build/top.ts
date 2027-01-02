import { BufferGeometry, Matrix4 } from 'three'
import { bolt } from '../../../core/geometry/bolt'
import { bar, blend, box, circle, circleLoop, cut, grow, overlap, polygon, trace, withHoles, type Outline } from '../../../core/geometry/outline'
import { aim, plug, solidPipe } from '../../../core/geometry/pipe'
import { combine, drill, extrude, moved, revolve, rod, set } from '../../../core/geometry/solid'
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

// ------------------------------------------------------------ plain cover without any badge
const lid = { low: 452, high: 492 }
const area = [-260, 180, -170, 180] as const
const edge: Outline = blend(20, box(-184, 128, -104, 104, 26), box(-160, 96, -112, 122, 30))
export function cover(): BufferGeometry {
  const shell = (by: number, from: number, to: number, chamfer: number) => extrude(trace(grow(edge, by), area), 'y', from, to, { chamferEnd: chamfer })
  const fields = [[-166, -118], [-52, 108]].map(([a, b]) => overlap(polygon([[a!, -84], [b!, -84], [b!, 84], [a!, 84]], 14), grow(edge, -14)))
  const filler = circle(fillerX, 0, 24)
  return combine([
    drill(shell(0, lid.low - 8, lid.high, 16), shell(-3.2, lid.low - 30, lid.high - 3.2, 14.5), extrude(trace(filler, area), 'y', lid.low - 20, lid.high + 20), ...[-60, -36, -12, 12, 36, 60].map((z) => extrude(trace(box(-170, 104, z - 1.4, z + 1.4, 1.3), area), 'y', lid.high - 1.6, lid.high + 10))),
    extrude(trace(overlap(cut(fields[1]!, grow(fields[1]!, -5))), area), 'y', lid.high - 2, lid.high + 2, { chamferEnd: 1.2, finish: 0.4 }),
    extrude(trace(cut(grow(filler, 4), grow(filler, 0.05)), area), 'y', lid.high - 12, lid.high + 1.5, { chamferEnd: 1 }),
    ...coverStuds.map(([x, z]) => moved(drill(rod('y', 9, lid.low + 1, lid.high - 3, 0.5, 0, 28), rod('y', 5.2, lid.low - 5, lid.low + 14, 0, 0, 24)), x, 0, z)),
  ])
}
export const coverMounts = (from: number) => set(coverStuds.map(([x, z]) => moved(combine([
  revolve([[0, from], [6, from], [6, from + 7], [3.2, from + 8], [3.2, lid.low + 2], [5, lid.low + 5], [5, lid.low + 12], [4, lid.low + 13], [0, lid.low + 13]], 'y', { segments: 24, finish: 1 }),
]), x, 0, z)))
