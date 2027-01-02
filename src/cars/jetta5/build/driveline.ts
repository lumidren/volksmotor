import type { BufferGeometry } from 'three'
import { pipe, type Spot } from '../../../core/geometry/pipe'
import { blend, box, circle, cut, join, trace, type Outline } from '../../../core/geometry/outline'
import { combine, drill, extrude, moved, revolve, rod, weld } from '../../../core/geometry/solid'
import { exhaust as E, x, y, z } from './layout'
import { arm, pin, ring } from './tools'

/** Five-speed gearbox on the flywheel end. The crankshaft runs through y = 0 and z = 0, the differential behind and below it. Shape estimated. */
const diff = [-145, -104] as const
const second = [-34, 92] as const
export function buildGearbox(): BufferGeometry {
  const b = [-280, 220, -220, 240] as const
  const layer = (o: Outline, from: number, to: number, chamfer = 4) => extrude(trace(o, b, 3, 0.2), 'x', from, to, { chamferStart: chamfer, chamferEnd: chamfer })
  const shafts = blend(60, circle(0, 0, 78), circle(...second, 66))
  const bell = blend(50, circle(0, 0, 158), circle(...diff, 92))
  const ribs = (from: number, to: number, grow: number) => Array.from({ length: Math.floor((to - from) / 22) }, (_, i) => layer((u, v) => shafts(u, v) - grow, from + i * 22, from + i * 22 + 5, 1))
  const shape = weld([
    layer(join(bell, ...Array.from({ length: 9 }, (_, i) => circle(163 * Math.cos(i * 0.6 + 0.2), 163 * Math.sin(i * 0.6 + 0.2), 13))), 252, 266, 2), layer((u, v) => bell(u, v) + 6, 264, 300, 8), layer((u, v) => bell(u, v) + 40, 298, 330, 10),
    // The housing of the differential ends early, to leave room for the arm of the wheel
    layer(blend(60, shafts, circle(...diff, 84)), 328, 378, 6), layer(shafts, 370, 470, 6), ...ribs(340, 462, 5), layer(blend(40, circle(0, 0, 70), circle(...second, 60)), 468, 548, 12), layer(blend(40, circle(0, 0, 80), circle(...second, 70)), 464, 474, 1),
    moved(rod('x', 46, 370, 384, 3, 0, 44), 0, diff[1], diff[0]), moved(rod('x', 46, 252, 272, 3, 0, 44), 0, diff[1], diff[0]),
    moved(rod('y', 34, 130, 196, 5, 0, 36), 398, 0, -26), moved(rod('y', 15, 190, 232, 2, 0.6, 24), 398, 0, -26),
  ])
  return combine([
    drill(shape, moved(rod('x', 36, 380, 400, 0, 1, 40), 0, diff[1], diff[0])),
    ...[[382, 400], [238, 254]].map(([a, c]) => moved(revolve([[0, a!], [40, a!], [42, a! + 2], [42, c! - 2], [40, c!], [0, c!]], 'x', { segments: 44, finish: 1 }), 0, diff[1], diff[0])),
    // Selector lever, two cables and the release cylinder of the clutch
    extrude(trace(blend(12, circle(398, -26, 20), box(398, 452, -34, -18, 6)), [360, 470, -60, 10], 2.5, 0.15), 'y', 226, 234), pin('y', [444, 240, -26], 7, 20, 1), moved(rod('z', 17, 70, 130, 3, 0, 28), 330, 120, 0),
    pin('y', [352, -192, diff[0]], 11, 12, 1), pin('x', [549, 20, 60], 11, 8, 1),
  ])
}

export function buildExhaustMiddle(): BufferGeometry {
  const { s, u, h } = E.middle
  const can = moved(extrude(trace(box(-96, 96, -56, 56, 50), [-110, 110, -70, 70], 3, 0.15), 'z', z(s[1]), z(s[0]), { chamferStart: 10, chamferEnd: 10, steps: 3 }), x(u), y(h), 0)
  return combine([pipe(E.start, 25, 23, 28, 0.2), can, pipe([[x(0), y(205), z(1672)], [x(0), y(205), z(1684)], [x(0), y(205), z(1700)]], 25.5, 23, 28), ring('z', [20, -46, -262], 25, 47, 10)])
}
export function buildExhaustRear(): BufferGeometry {
  const { s, u, h } = E.rear
  const can = moved(extrude(trace(cut(box(x(u[0]), x(u[1]), y(h - 78), y(h + 78), 70)), [x(u[0] - 14), x(u[1] + 14), y(h - 92), y(h + 92)], 3, 0.15), 'z', z(s[1]), z(s[0]), { chamferStart: 12, chamferEnd: 12, steps: 2 }), 0)
  const hook = (a: Spot, b: Spot) => arm([a, [b[0], (a[1] + b[1]) / 2, a[2]], b], 5, 12)
  return combine([pipe(E.over, 24, 22, 28, 0.2), can, pipe(E.tail, 22, 20, 28, 0.6), hook([x(300), y(350), z(3830)], [x(300), y(392), z(3800)]), hook([x(420), y(350), z(4040)], [x(420), y(392), z(4070)]), ring('z', [x(178), y(216), z(2800)], 24, 29, 54)])
}
