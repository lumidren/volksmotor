import { BufferGeometry } from 'three'
import { blend, box, circle, cut, grow, join, trace, type Outline, type Point } from '../../../core/geometry/outline'
import { aim, clip } from '../../../core/geometry/pipe'
import { combine, drill, extrude, moved, revolve, rod, set, weld } from '../../../core/geometry/solid'
import { letters } from '../../../core/geometry/letters'
import { curvedCover, flat } from '../../../core/parts/cover'
import { coverStuds } from './places'
import { airHose } from './routes'

const smooth = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
// ------------------------------------------------------------ engine cover, which is also the air filter housing
const lid = { low: 441 }
const area = [-260, 180, -170, 180] as const
const edge: Outline = blend(22, box(-206, 117, -118, 128, 34), box(-180, 100, -126, 136, 34))
const filterRoom = box(-150, 84, -60, 78, 10)
const [hx, , hz] = airHose[4]!
const outlet = circle(hx, hz, 31)
export function coverBase(): BufferGeometry {
  const y = lid.low
  return drill(weld([
    extrude(trace(grow(edge, -7), area), 'y', y, y + 3, { chamferStart: 0.6 }),
    extrude(trace(cut(grow(filterRoom, 3), filterRoom), area), 'y', y + 2, y + 26, { chamferEnd: 0.6 }),
    extrude(trace(cut(outlet, grow(outlet, -4)), area), 'y', y + 0.5, y + 24),
    extrude(trace(cut(grow(box(-148, -88, -108, -64, 8), 3), box(-148, -88, -108, -64, 8)), area), 'y', y + 2, y + 24),
    extrude(trace(join(...[-160, -110, -60, -10, 40, 90].map((x) => box(x - 1, x + 1, -96, 108)), ...[-70, -20, 30, 80].map((z) => box(-184, 98, z - 1, z + 1))), area), 'y', y - 5, y + 0.5),
    // Cold air comes in at the front
    extrude(trace(cut(box(90, 109, -40, 60, 8), box(94, 116, -36, 56, 6)), area), 'y', y + 2, y + 26),
  ]),
  moved(rod('y', 27, y - 20, y + 60, 0, 0, 56), hx, 0, hz),
  extrude(trace(box(-140, -96, -80, -40, 4), area), 'y', y + 6, y + 30),
  extrude(trace(box(70, 112, -20, 40, 4), area), 'y', y + 8, y + 30),
  ...coverStuds.map(([x, z]) => moved(rod('y', 5.2, y - 10, y + 10, 0, 0, 24), x, 0, z)))
}
const sq = (v: number) => Math.max(0, v) ** 2
/** Upper shell. It reaches over the whole engine, and bends down at the front. Plain letters, no badge. */
export function cover(): BufferGeometry {
  const whole = blend(30, box(-214, 196, -132, 140, 36), box(-176, 214, -118, 118, 40), box(-196, 176, -100, 172, 46))
  const C = curvedCover({
    edge: whole, area: [-230, 230, -150, 185], wall: 3.2, round: 15,
    crown: (x, z) => 496 - 0.00014 * sq(Math.abs(x)) - 0.0034 * sq(z - 100) - 0.0016 * sq(-90 - z),
    rim: (x, z) => 432 + 26 * smooth(108, 128, x) - 0.0016 * sq(z - 120),
  })
  const middle = box(-94, 112, -96, 104, 12)
  const ribs = [-78, -52, -26, 0, 26].map((z) => box(-82, 100, z - 9.5, z + 9.5, 4))
  return C.join(
    drill(C.shell([{ shape: cut(grow(middle, 2.4), middle), deep: 2.2 }, ...[-196, 196].flatMap((e) => [-36, 0, 36].map((z) => ({ shape: box(e < 0 ? -180 : 128, e < 0 ? -112 : 180, z - 1.8, z + 1.8, 1.7), deep: 2 })))]), moved(rod('y', 38, lid.low - 60, lid.low + 38, 0, 0, 64), hx, 0, hz)),
    ...ribs.map((r) => C.skin(r, -1, 2.6)), C.skin(box(-82, 100, 44, 92, 5), -1, 1.4, 1),
    C.skin(flat(letters('2.0 TFSI', 24, 4).shape, 9, 68), 1, 3),
  )
}
export function airFilter(): BufferGeometry {
  const [x0, x1] = [-146, 80]
  const count = 50
  const loop: Point[] = Array.from({ length: count + 1 }, (_, i): Point => [x0 + 7 + ((x1 - x0 - 14) * i) / count, i % 2 ? 19 : 2])
  return moved(combine([
    extrude([{ outer: [...loop, ...loop.map(([x, y]): Point => [x, y + 1.2]).reverse()], holes: [] }], 'z', -51, 69),
    extrude(trace(cut(box(x0 + 0.4, x1 - 0.4, -56, 74, 6), box(x0 + 6, x1 - 6, -51.5, 69.5, 3)), area), 'y', 0, 21, { chamferEnd: 1, chamferStart: 1 }),
  ]), 0, lid.low + 3.1, 0)
}
/** Studs with rubber mounts that carry the cover. */
export const coverMounts = (from: number) => set(coverStuds.map(([x, z]) => moved(combine([
  revolve([[0, from], [6, from], [6, from + 7], [3.2, from + 8], [3.2, lid.low - 14], [5, lid.low - 11], [5, lid.low + 7], [4, lid.low + 8], [0, lid.low + 8]], 'y', { segments: 24, finish: 1 }),
  revolve([[5.05, lid.low - 13], [11, lid.low - 13], [12, lid.low - 11], [12, lid.low - 5.2], [5.05, lid.low - 5.2]], 'y', { segments: 32 }),
]), x, 0, z)))
export const airHoseClip = () => aim(clip(30.5), airHose[3]!, airHose[4]!)
