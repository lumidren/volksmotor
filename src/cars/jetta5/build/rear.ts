import type { BufferGeometry } from 'three'
import { aim, pipe, type Spot } from '../../../core/geometry/pipe'
import { bar, blend, box, circle, cut, polygon, trace } from '../../../core/geometry/outline'
import { combine, drill, extrude, moved, revolve, rod, spring, weld } from '../../../core/geometry/solid'
import { rodBetween, sector } from './front'
import { axles, behind as J, wheel } from './layout'
import { arm, bush, five, long, pin, ring, through, turned } from './tools'

/** Rear axle with four links, left side. The same frame as the front axle, around the rear wheels. */
const hubH = J.hub[1]
const face = axles.rear.half + wheel.offset
const mirror = (points: readonly Spot[]): Spot[] => points.map(([x, y, z]): Spot => [-x, y, z]).reverse()

/** Welded steel subframe: a tube in front, a pressed beam behind and a bracket on each side */
export function buildRearFrame(): BufferGeometry {
  const front: Spot[] = [[120, 300, 140], [220, 304, 140], [300, 340, 134], [352, 388, 128], [410, 410, 124], [492, 414, 122]]
  const back: Spot[] = [[270, 296, -186], [322, 316, -194], [384, 380, -222], [440, 408, -260], [492, 416, -300]]
  const side = (k: number) => {
    const bracket = extrude(trace(cut(blend(20, polygon([[128, 272], [122, 356], [30, 446], [-36, 446], [-150, 312], [-190, 300], [-186, 264], [60, 262], [92, 232], [124, 234]], 8)), circle(40, 352, 30), circle(-62, 330, 24), box(-29, 17, 386, 480), box(88, 140, 200, 280)), [-220, 160, 180, 480], 3, 0.15), 'x', k * 300, k * 306, { chamferStart: 0 })
    const inner = moved(bracket, k * 44)
    return combine([
      bracket, inner, ...[[-40, 300], [70, 300]].map(([z, y]) => pin('x', [k * 325, y!, z!], 9, 46)),
      // Cheeks that hold the eyes of the upper link and of the tie link
      ...[-29, 17].map((w) => extrude(trace(polygon([[k * 298, 372], [k * 352, 372], [k * 352, 430], [k * 340, 440], [k * 318, 440], [k * 298, 430]], 5), [-360, 360, 360, 450], 3, 0.15), 'z', w - 2, w + 2)),
      ...[88, 128].map((w) => extrude(trace(polygon([[k * 298, 300], [k * 352, 300], [k * 374, 262], [k * 370, 234], [k * 334, 234], [k * 298, 276]], 5), [-390, 390, 220, 310], 3, 0.15), 'z', w - 2, w + 2)),
      extrude(trace(box(Math.min(k * 300, k * 350), Math.max(k * 300, k * 350), 87, 129, 2), [-360, 360, 80, 136], 3, 0.15), 'y', 284, 289),
      extrude(trace(box(Math.min(k * 176, k * 256), Math.max(k * 176, k * 256), -186, -130, 2), [-270, 270, -192, -124], 3, 0.15), 'y', 282, 289),
      // Hanger of the lower link, further in
      ...[-1, 1].map((s) => extrude(trace(polygon([[k * 190, 206], [k * 234, 206], [k * 262, 290], [k * 168, 290]], 6), [-290, 290, 190, 310], 3, 0.15), 'z', J.lowerIn[2] + s * 26 - 2, J.lowerIn[2] + s * 26 + 2)),
      ring('y', [k * 490, 414, 122], 8, 27, 42), ring('y', [k * 490, 416, -300], 8, 27, 42),
    ])
  }
  const beam = extrude(trace(cut(polygon([[-322, 274], [-200, 262], [200, 262], [322, 274], [330, 318], [190, 312], [-190, 312], [-330, 318]], 8), ...[-240, -120, 0, 120, 240].map((u) => circle(u, 288, 13))), [-350, 350, 240, 340], 3, 0.15), 'z', -204, -168, { chamferStart: 5, chamferEnd: 5 })
  return combine([arm([...mirror(front), ...front], 27, 24), beam, arm(back, 21, 20), arm(mirror(back), 21, 20), side(1), side(-1)])
}

/** Long flexible arm that leads the wheel and takes the braking forces, with its mounting bracket */
export function buildTrailingArm(): BufferGeometry {
  const [a, b] = [J.trailingEnd, J.trailingBush]
  const lean = (b[0] - a[0]) / (b[2] - a[2])
  const plate = (o: Parameters<typeof trace>[0], from: number, to: number) => {
    const g = extrude(trace(o, [20, 470, 200, 380], 3, 0.15), 'x', a[0] + from, a[0] + to, { chamferStart: 2, chamferEnd: 2, steps: 1 })
    const p = g.getAttribute('position')
    for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) + Math.max(0, p.getZ(i) - a[2]) * lean)
    return g
  }
  const outline = blend(26, polygon([[50, 272], [50, 334], [200, 328], [330, 342], [400, 346], [404, 300], [300, 276], [180, 268]], 10), circle(b[2], b[1], 40))
  return combine([
    plate(cut(outline, circle(b[2], b[1], 34), blend(8, bar([120, 302], [200, 298], 13)), circle(272, 308, 13)), -8, 2), plate(cut(polygon([[50, 266], [180, 262], [300, 270], [404, 294], [404, 300], [300, 277], [180, 269], [50, 273]], 1)), -8, 24),
    bush('x', b, 34, 52),
  ])
}
/** It is bolted to the body, and the bush sits in it */
export const buildTrailingBracket = (): BufferGeometry => {
  const [x, y, z] = J.trailingBush
  const cheek = (at: number) => extrude(trace(cut(blend(20, circle(z, y, 30), box(z - 62, z + 62, y + 40, y + 58, 6)), circle(z, y, 7)), [z - 90, z + 90, y - 50, y + 80], 2.5, 0.15), 'x', at, at + 6)
  const top = extrude(trace(cut(box(x - 62, x + 62, z - 62, z + 62, 12), ...[[-46, 46], [46, 46], [-46, -46], [46, -46]].map(([u, w]) => circle(x + u!, z + w!, 7))), [x - 80, x + 80, z - 80, z + 80], 2.5, 0.15), 'y', y + 54, y + 62)
  return combine([cheek(x - 40), cheek(x + 34), top, through('x', J.trailingBush, 80, 7)])
}

/** Forged upper link, bent over the drive of other versions */
export const buildUpperLink = (): BufferGeometry => {
  const [a, b] = [J.upperIn, J.upperOut]
  return combine([weld([arm([a, [400, 440, -8], [500, 466, -12], [600, 456, -16], b], (t) => 14 - 4 * Math.sin(t * Math.PI), 20), ring('z', a, 19, 27, 40), ring('z', b, 19, 27, 36)]), bush('z', a, 19, 42), bush('z', b, 19, 38), through('z', a, 50), through('z', b, 46)])
}
/** Straight rod that sets the toe of the wheel */
export const buildTieLink = (): BufferGeometry => combine([arm([J.tieIn, J.tieOut], 9, 18), ring('z', J.tieIn, 16, 23, 32), ring('z', J.tieOut, 16, 23, 32), bush('z', J.tieIn, 16, 34), bush('z', J.tieOut, 16, 34), through('z', J.tieIn, 42), through('z', J.tieOut, 42)])

/** Pressed lower link: it carries the spring */
export function buildLowerLink(): BufferGeometry {
  const [a, b, s] = [J.lowerIn, J.lowerOut, J.springFoot]
  const plan = blend(40, bar([a[0], a[2]], [b[0], b[2]], 22), circle(s[0], s[2], 68))
  const bounds = [150, 740, -260, -40] as const
  const floor = extrude(trace(cut(plan, circle(s[0], s[2], 16), circle(310, -152, 9), circle(600, -133, 9)), bounds, 3, 0.15), 'y', 206, 211)
  const wall = extrude(trace(cut(plan, (u, v) => plan(u, v) + 5), bounds, 2.5, 0.15), 'y', 208, 238, { chamferEnd: 1.5 })
  return combine([
    drill(wall, moved(rod('z', 20, -60, 60, 0, 0, 32), ...a), moved(rod('z', 20, -60, 60, 0, 0, 32), ...b)), floor, ring('z', a, 18, 22, 44), ring('z', b, 18, 22, 44), bush('z', a, 18, 46), bush('z', b, 18, 46), through('z', a, 58), through('z', b, 58),
    moved(revolve([[17, 210], [42, 210], [44, 226], [40, 228], [17, 228]], 'y', { segments: 40 }), s[0], 0, s[2]),
  ])
}
export const buildRearSpring = (): BufferGeometry => moved(spring(51, 12, 5.6, J.springTop[1] - J.springFoot[1], 12), J.springFoot[0], J.springFoot[1], J.springFoot[2])
export const buildSpringSeat = (): BufferGeometry => moved(revolve([[0, 0], [42, -16], [45, -2], [64, 0], [64, 8], [0, 8]], 'y', { segments: 44 }), ...J.springTop)

/** Separate damper: the tube below, the rod and the top bearing above */
const damper = long(J.damperFoot, J.damperTop)
export const buildRearDamper = (): BufferGeometry => combine([turned([[0, 18], [23, 18], [23, 304], [19, 308], [0, 308]], J.damperFoot, J.damperTop, 0.15, 40), ring('z', J.damperFoot, 15, 22, 34), bush('z', J.damperFoot, 15, 36), through('z', J.damperFoot, 46)])
export const buildRearRod = (): BufferGeometry => turned([[0, 190], [6, 190], [6, damper + 8], [0, damper + 8]], J.damperFoot, J.damperTop, 1, 24)
export const buildRearTop = (): BufferGeometry => combine([
  turned([[7, damper - 138], [27, damper - 138], [28, damper - 40], [33, damper - 24], [44, damper - 10], [44, damper], [7, damper]], J.damperFoot, J.damperTop, 0, 40),
  aim(moved(extrude(trace(cut(blend(14, circle(0, 0, 40), bar([-62, 0], [62, 0], 15)), circle(0, 0, 8), circle(62, 0, 6), circle(-62, 0, 6)), [-90, 90, -60, 60], 2.5, 0.15), 'y', damper, damper + 7)), J.damperFoot, J.damperTop),
])

/** Forged rear wheel bearing housing with its stub axle */
export function buildRearKnuckle(): BufferGeometry {
  const hub: Spot = [716, hubH, 0]
  const to = (p: Spot, r: number, via?: Spot) => arm(via ? [hub, via, p] : [hub, p], r, 18)
  const eye = (p: Spot, width: number, r = 22) => pin('z', p, r, width)
  const shape = weld([
    moved(rod('x', 46, 690, 742, 4, 0, 44), 0, hubH, 0), to(J.upperOut, 17, [700, 380, -14]), to(J.tieOut, 15, [704, 276, 50]), to(J.lowerOut, 18, [704, 262, -70]), to([672, 303, 62], 18, [702, 308, 24]), to([J.damperFoot[0] + 12, J.damperFoot[1], J.damperFoot[2]], 15, [690, 282, -40]),
    eye(J.upperOut, 56, 20), eye(J.tieOut, 52, 18), eye(J.lowerOut, 70, 20),
    arm([[724, 350, 26], [738, 372, 58], [744, 378, 76]], 13, 16), arm([[724, 284, 26], [738, 262, 58], [744, 254, 76]], 13, 16), pin('x', [744, 378, 78], 13, 20), pin('x', [744, 254, 78], 13, 20),
  ])
  const gap = (p: Spot, width: number, r = 30) => moved(rod('z', r, -width / 2, width / 2, 0, 0, 28), ...p)
  return combine([drill(shape, gap(J.upperOut, 40), gap(J.tieOut, 36), gap(J.lowerOut, 48)), moved(rod('x', 15, 738, face - 12, 1, 1, 32), 0, hubH, 0), ...[[650, 318], [650, 288]].map(([, y]) => moved(rod('x', 7, 645, 664, 1, 1, 6), 0, y!, 58))])
}
/** Hub and bearing in one piece, held by one bolt */
export const buildRearHub = (): BufferGeometry => combine([
  moved(drill(revolve([[15.5, 744], [37, 744], [39, face - 22], [66, face - 16], [68, face - 14], [68, face - 9], [66, face - 7], [33, face - 7], [33, face + 10], [15.5, face + 10]], 'x', { segments: 56, finish: 1 }), ...five(56).map(([y, z]) => moved(rod('x', 6.5, face - 40, face + 10, 0, 0, 16), 0, y, z))), 0, hubH, 0),
  moved(revolve([[0, face + 1], [17, face + 1], [17, face + 9], [0, face + 9]], 'x', { segments: 12, finish: 1 }), 0, hubH, 0),
])

/** Rear caliper ahead of the axle, with the lever that the handbrake cable pulls */
export function buildRearCaliper(): BufferGeometry {
  const disc = axles.rear.disc
  const outside = face - 24
  const inside = outside - disc.thick
  const slab = (o: ReturnType<typeof sector>, from: number, to: number, chamfer = 2) => moved(extrude(trace(o, [0, 190, -120, 150], 2.5, 0.15), 'x', from, to, { chamferStart: chamfer, chamferEnd: chamfer }), 0, hubH, 0)
  return combine([
    weld([slab(sector(disc.radius + 4, disc.radius + 21, 0.06, 0.4, 7), 742, outside + 18), slab(sector(84, disc.radius + 18, 0.06, 0.4, 10), 742, inside - 11, 3), slab(sector(92, disc.radius + 18, 0.06, 0.36, 10), outside + 10, outside + 18, 2.5), moved(rod('x', 27, 690, 748, 5, 0, 40), 0, hubH + 6, 108)]),
    ...[[inside - 11, inside - 0.6], [outside + 0.6, outside + 10]].map(([a, b]) => slab(sector(84, disc.radius - 1, 0.06, 0.3, 5), a!, b!, 1)),
    ...[-0.46, 0.58].map((a) => drill(slab(sector(88, disc.radius + 12, a, 0.1, 5), 748, outside + 6), moved(rod('x', disc.radius + 4, inside - 4, outside + 4, 0, 0, 64), 0, hubH, 0))),
    extrude(trace(blend(6, bar([108, hubH + 6], [70, hubH + 44], 7), circle(108, hubH + 6, 13)), [40, 140, hubH - 20, hubH + 70], 2, 0.1), 'x', 680, 690),
    pipe([[684, hubH + 46, 68], [660, 372, 110], [620, 360, 200], [560, 350, 330]], 4.5, 1.6, 12),
  ])
}

export function buildRearBar(): BufferGeometry {
  const half: Spot[] = [[150, 330, 172], J.barClamp, [420, 328, 166], [520, 322, 160], [580, 319, 132], [J.barEnd[0] - 2, J.barEnd[1], J.barEnd[2] + 10]]
  return combine([arm([...mirror(half), [0, 330, 172], ...half], 9, 18, 0.2), ...[1, -1].flatMap((k) => [ring('x', [k * J.barEnd[0], J.barEnd[1], J.barEnd[2]], 5, 13, 9), ring('x', [k * J.barClamp[0], J.barClamp[1], J.barClamp[2]], 9, 19, 28)])])
}
export const buildRearLink = () => rodBetween(J.barEnd, J.linkFoot, 5)
