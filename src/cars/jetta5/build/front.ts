import type { BufferGeometry } from 'three'
import { aim, pipe, type Spot } from '../../../core/geometry/pipe'
import { bar, blend, box, circle, cut, join, overlap, polygon, trace, type Outline, type Point } from '../../../core/geometry/outline'
import { combine, drill, extrude, moved, revolve, rod, spring, tube, weld } from '../../../core/geometry/solid'
import { ahead as J, axles, drive, strut, wheel } from './layout'
import { along, arm, ball, between, bush, five, folds, long, pin, ring, through, turned } from './tools'

/**
 * Front axle, left side. x is the distance from the middle of the car, y the height above
 * the road and z the distance ahead of the axle. The right side is a mirror image.
 */
const hubH = J.hub[1]
/** The face that disc and wheel are bolted to */
const face = axles.front.half + wheel.offset
const length = long(J.strutFoot, J.strutTop)
const onStrut = (d: number) => along(J.strutFoot, J.strutTop, d)

/** Triangular arm, seen from above, sloping down towards the wheel */
export function buildLowerArm(): BufferGeometry {
  const [b, f, r] = [J.ball, J.armFront, J.armRear].map((p): Point => [p[0], p[2]]) as [Point, Point, Point]
  const knee: Point = [520, -66]
  const outline = cut(
    blend(46, bar([b[0] - 6, b[1]], [460, -8], 25), bar([460, -8], f, 21), bar([b[0] - 20, b[1] - 6], knee, 25), bar(knee, [424, -200], 25), bar([424, -200], r, 24), bar([440, -10], [450, -120], 20)),
    blend(6, bar([498, -36], [482, -72], 11)), circle(604, -18, 12), circle(440, -150, 9),
  )
  const slope = (x: number) => ((J.ball[0] - Math.min(x, J.ball[0])) / (J.ball[0] - J.armFront[0])) * (J.armFront[1] - J.ball[1])
  const plate = extrude(trace(outline, [330, 760, -340, 60], 3, 0.15), 'y', J.ball[1] - 2, J.ball[1] + 22, { chamferStart: 4, chamferEnd: 4, steps: 1 })
  const p = plate.getAttribute('position')
  for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + slope(p.getX(i)) - 10)
  return combine([plate, ring('z', J.armFront, 17, 25, 46), bush('z', J.armFront, 17, 48), ring('y', J.armRear, 28, 35, 38), bush('y', J.armRear, 28, 40)])
}

/** Ball joint between the arm and the wheel bearing housing */
export const buildBallJoint = (): BufferGeometry => combine([
  moved(revolve([[0, -16], [20, -16], [23, -12], [23, 8], [18, 12], [0, 12]], 'y', { segments: 36, finish: 0.4 }), ...J.ball),
  moved(revolve(folds(16, 17, 11, 2, 2), 'y', { segments: 32 }), J.ball[0], J.ball[1] + 12, J.ball[2]), moved(rod('y', 8.5, 20, 44, 1, 1, 24), ...J.ball),
  ...[[-26, 18], [-26, -18], [-50, 0]].map(([x, z]) => moved(rod('y', 8, -18, 18, 1, 1, 6), J.ball[0] + x!, J.ball[1], J.ball[2] + z!)),
])

/** Wheel bearing housing: it clamps the strut, holds the ball joint, the track rod and the brake */
export function buildKnuckle(): BufferGeometry {
  const c = (x: number, y: number, z: number): Spot => [x, y, z]
  const shape = weld([
    moved(rod('x', 55, 712, 752, 4, 0, 48), 0, hubH, 0),
    arm([c(732, 352, 0), c(716, 388, -2), c(684, 408, -4), c(640, 412, -6)], (t) => 27 - 5 * Math.sin(t * Math.PI), 24),
    turned([[0, -28], [37, -28], [40, -24], [40, 40], [37, 44], [0, 44]], J.strutFoot, J.strutTop),
    arm([c(734, 290, 2), c(728, 262, 3), c(714, 246, 4), c(704, 240, 4)], (t) => 25 - 4 * t, 24), moved(rod('y', 20, 226, 252, 3, 0, 32), J.ball[0], 0, J.ball[2]),
    arm([c(732, 306, -30), c(722, 276, -74), c(704, 256, -108), c(J.tieEnd[0], J.tieEnd[1] + 2, J.tieEnd[2])], (t) => 20 - 6 * t, 20), moved(rod('y', 17, -8, 20, 2, 0, 32), ...J.tieEnd),
    arm([c(732, 344, 30), c(738, 366, 64), c(742, 378, 86)], 15, 18), arm([c(732, 288, 30), c(738, 268, 66), c(742, 256, 88)], 15, 18),
    pin('x', c(742, 378, 88), 15, 26), pin('x', c(742, 256, 90), 15, 26),
  ])
  const clampSlot = aim(moved(extrude(trace(box(-3, 3, 20, 70), [-10, 10, 10, 80], 4), 'y', -60, 80)), J.strutFoot, J.strutTop)
  return combine([
    drill(shape, moved(rod('x', 41, 690, 770, 0, 1, 48), 0, hubH, 0), turned([[0, -60], [26, -60], [26, 80], [0, 80]], J.strutFoot, J.strutTop, 1), clampSlot, moved(rod('y', 7.5, -30, 40, 0, 1, 20), ...J.tieEnd)),
    through('z', onStrut(8).map((v, i) => (i === 0 ? v - 40 : v)) as unknown as Spot, 34, 6),
  ])
}

/** Third-generation wheel bearing: hub, bearing and carrier in one unit, with the bell of the outer joint */
export function buildHub(): BufferGeometry {
  const at = (g: BufferGeometry) => moved(g, 0, hubH, 0)
  return combine([
    at(drill(revolve([[0, 752], [40, 752], [40, face - 20], [66, face - 15], [69, face - 13], [69, face - 9], [67, face - 7], [33, face - 7], [33, face + 12], [30, face + 14], [0, face + 14]], 'x', { segments: 60, finish: 1 }), ...five(56).map(([y, z]) => moved(rod('x', 6.5, face - 40, face + 10, 0, 0, 16), 0, y, z)))),
    // Carrier with its four bolts from inside
    at(extrude(trace(join(circle(0, 0, 50), ...[0.78, 2.36, 3.93, 5.5].map((a) => circle(48 * Math.cos(a), 48 * Math.sin(a), 13))), [-70, 70, -70, 70], 2, 0.1), 'x', 752.5, 764, { chamferEnd: 2 })),
    ...[0.78, 2.36, 3.93, 5.5].map((a) => moved(rod('x', 8, 700, 711, 1, 1, 6), 0, hubH + 48 * Math.sin(a), 48 * Math.cos(a))),
    at(rod('x', 38, 706, 751, 1, 0.6, 40)),
    at(revolve([[0, 708], [40, 708], [42, 704], [42, 676], [39, 660], [34, 656], [28, 656], [28, 676], [0, 676]], 'x', { segments: 48, finish: 0.4 })),
    at(revolve([[0, face + 13], [17, face + 13], [17, face + 22], [0, face + 22]], 'x', { segments: 12, finish: 1 })),
  ])
}

/** Sector of a ring around the wheel axis, seen from the side. `middle` and `half` in radians from straight ahead */
export const sector = (inner: number, outer: number, middle: number, half: number, r = 10): Outline => {
  const a: Point[] = []
  for (let i = 0; i <= 14; i++) a.push([(outer - r) * Math.cos(middle - half + (i / 14) * 2 * half), (outer - r) * Math.sin(middle - half + (i / 14) * 2 * half)])
  for (let i = 14; i >= 0; i--) a.push([(inner + r) * Math.cos(middle - half + (i / 14) * 2 * half), (inner + r) * Math.sin(middle - half + (i / 14) * 2 * half)])
  return polygon(a, r)
}

/** Floating caliper with one piston, ahead of the axle, and its two pads */
export function buildCaliper(): BufferGeometry {
  const disc = axles.front.disc
  const outside = face - 24
  const inside = outside - disc.thick
  const slab = (o: Outline, from: number, to: number, chamfer = 2) => moved(extrude(trace(o, [0, 200, -130, 170], 2.5, 0.15), 'x', from, to, { chamferStart: chamfer, chamferEnd: chamfer }), 0, hubH, 0)
  const body = weld([
    slab(sector(disc.radius + 5, disc.radius + 26, 0.1, 0.5, 8), 738, outside + 20),
    slab(sector(88, disc.radius + 22, 0.1, 0.5, 12), 738, inside - 11, 3),
    slab(cut(sector(98, disc.radius + 22, 0.1, 0.46, 12), ...[-0.13, 0.33].map((a) => circle(118 * Math.cos(a), 118 * Math.sin(a), 11))), outside + 10, outside + 20, 3),
    moved(rod('x', 37, 700, 745, 6, 0, 48), 0, hubH + 12, 118),
  ])
  const carrier = [-0.52, 0.72].map((a) => moved(extrude(trace(sector(96, disc.radius + 16, a, 0.11, 6), [0, 200, -130, 170], 2.5, 0.15), 'x', 744, outside + 8, { chamferStart: 2, chamferEnd: 2 }), 0, hubH, 0))
  const pads = [[inside - 11, inside - 0.6], [outside + 0.6, outside + 10]].map(([a, b]) => slab(sector(92, disc.radius - 1, 0.1, 0.38, 5), a!, b!, 1))
  return combine([body, ...carrier.map((g) => drill(g, moved(rod('x', disc.radius + 4, inside - 4, outside + 4, 0, 0, 72), 0, hubH, 0))), ...pads, ...[[86, 80], [-58, 88]].map(([h, w]) => moved(rod('x', 8, 704, 742, 1, 0.6, 20), 0, hubH + h!, w! + 24)), moved(rod('y', 5, 30, 52, 1, 1, 12), 716, hubH + 12, 118)])
}

/** Damper tube with the seat of the spring and the lug of the coupling rod */
export const buildStrut = (): BufferGeometry => combine([
  turned([[0, -32], [25, -32], [25.5, -30], [25.5, 258], [22, 262], [0, 262]], J.strutFoot, J.strutTop, 0.15, 48),
  turned([[25, strut.seat - 24], [30, strut.seat - 24], [40, strut.seat - 6], [64, strut.seat], [69, strut.seat + 6], [66, strut.seat + 8], [60, strut.seat + 4], [25, strut.seat + 4]], J.strutFoot, J.strutTop, 0, 56),
  arm([onStrut(138), between(onStrut(138), J.linkTop, 0.55), J.linkTop], 9, 14), ring('x', J.linkTop, 5, 13, 9),
])
/** Piston rod, top bearing and the additional spring of polyurethane. They stay with the body */
export const buildDamperRod = (): BufferGeometry => turned([[0, 180], [10.8, 180], [10.8, length - 6], [7, length - 4], [7, length + 20], [0, length + 20]], J.strutFoot, J.strutTop, 1)
export const buildBumpStop = (): BufferGeometry => turned([[11, 330], [18, 328], [24, 334], [20, 341], [26, 348], [22, 356], [28, 364], [28, 380], [11, 380]], J.strutFoot, J.strutTop)
export const buildTopMount = (): BufferGeometry => combine([
  turned([[11, 381], [66, 381], [70, 386], [68, 394], [46, 398], [42, 410], [14, 414], [11, 412]], J.strutFoot, J.strutTop, 0, 64),
  turned([[0, length + 2], [14, length + 2], [14, length + 13], [0, length + 13]], J.strutFoot, J.strutTop, 1, 6),
  ...[0.4, 2.5, 4.6].map((a) => aim(moved(rod('y', 4, 388, 418, 1, 1, 12), 56 * Math.cos(a), 0, 56 * Math.sin(a)), J.strutFoot, J.strutTop)),
])
export const buildFrontSpring = (): BufferGeometry => aim(moved(spring(54, 12.5, 4.6, strut.springEnd - strut.spring, 12), 0, strut.spring, 0), J.strutFoot, J.strutTop)

/** Coupling rod between the anti-roll bar and the strut, ratio one to one */
export const rodBetween = (a: Spot, b: Spot, r: number): BufferGeometry => combine([arm([along(a, b, 10), between(a, b, 0.5), along(b, a, 10)], r, 14, 0.3), ring('x', a, 5, 13, 15), ring('x', b, 5, 13, 15), pin('x', a, 5, 30, 1), pin('x', b, 5, 30, 1)])
export const buildFrontLink = () => rodBetween(J.barEnd, J.linkTop, 5.5)

/** Tubular anti-roll bar for both sides, with its two bearings */
export function buildFrontBar(): BufferGeometry {
  const half: Spot[] = [[90, 272, -264], [190, 272, -264], J.barClamp, [380, 270, -266], [440, 263, -254], [488, 256, -214], [J.barEnd[0] - 4, J.barEnd[1], J.barEnd[2] - 16]]
  const other = half.map(([x, y, z]): Spot => [-x, y, z]).reverse()
  return combine([arm([...other, [0, 272, -264], ...half], 10.5, 20, 0.2), ...[1, -1].flatMap((k) => [ring('x', [k * J.barEnd[0], J.barEnd[1], J.barEnd[2]], 5, 14, 9), ring('x', [k * J.barClamp[0], J.barClamp[1], J.barClamp[2]], 10.5, 22, 32)])])
}

/** Steering gear with its electric motor and both folded boots */
export function buildRack(): BufferGeometry {
  const [x, y, z] = J.rackEnd
  const boot = (k: number): BufferGeometry => aim(revolve(folds(112, 25, 13, 7, 6), 'y', { segments: 36 }), [k * (x - 112), y, z], [k * x, y, z])
  return combine([
    moved(revolve([[0, -218], [25, -218], [25, -150], [21, -140], [21, 60], [27, 70], [27, 190], [25, 218], [0, 218]], 'x', { segments: 40 }), 0, y, z), boot(1), boot(-1),
    // Second pinion with the motor and its control unit
    weld([moved(rod('x', 37, -232, -110, 4, 0, 44), 0, y + 20, z - 66), arm([[-170, y, z], [-170, y + 12, z - 50]], 24, 24)]), moved(extrude(trace(box(-34, 34, -30, 30, 8), [-40, 40, -36, 36], 3), 'x', -290, -232, { chamferStart: 3 }), 0, y + 20, z - 66),
    // First pinion, where the steering column arrives
    weld([arm([[130, y, z], [134, y + 50, z - 22], [138, y + 96, z - 44]], 23, 28), arm([[138, y + 92, z - 42], [140, y + 130, z - 62]], 12, 20)]),
    ring('x', [141, y + 138, z - 66], 5, 17, 24),
    ...[-120, 240].map((u) => ring('y', [u > 0 ? 205 : u, y - 10, z + 36], 6, 14, 43)),
  ])
}
export const buildTrackRod = (): BufferGeometry => combine([
  arm([along(J.rackEnd, J.tieEnd, 2), between(J.rackEnd, J.tieEnd, 0.5), along(J.tieEnd, J.rackEnd, 70)], 7.5, 16, 0.4), arm([along(J.tieEnd, J.rackEnd, 90), along(J.tieEnd, J.rackEnd, 12)], 11, 16, 0.2),
  ball(J.tieEnd, 15), moved(rod('y', 7, 0, 32, 1, 1, 20), ...J.tieEnd), moved(rod('y', 11, 21, 30, 1, 1, 6), ...J.tieEnd),
])

/** Aluminium subframe with its two consoles, for both sides */
export function buildFrontFrame(): BufferGeometry {
  const both = (points: Point[]) => [...points, ...points.map(([x, z]): Point => [-x, z]).reverse()]
  const plan = cut(
    polygon(both([[150, -66], [262, -78], [300, -120], [302, -250], [330, -318], [286, -338], [180, -318]]), 14),
    box(-96, -30, -235, -165, 12), circle(66, -200, 30), ...[1, -1].flatMap((k) => [circle(k * 200, -200, 22), circle(k * 250, -290, 9), circle(k * 150, -292, 12)]),
  )
  const plate = extrude(trace(plan, [-360, 360, -370, -40], 3, 0.15), 'y', 190, 214, { chamferStart: 5, chamferEnd: 5 })
  const walls = extrude(trace(cut(polygon(both([[150, -66], [262, -78], [300, -120], [302, -250], [330, -318], [286, -338], [180, -318]]), 14), polygon(both([[146, -86], [250, -96], [284, -126], [284, -250], [300, -306], [276, -316], [176, -298]]), 8), box(-340, 340, -150, -74)), [-360, 360, -370, -40], 3, 0.15), 'y', 206, 232, { chamferEnd: 3 })
  const console = weld([
    arm([[286, 206, -200], [314, 203, -120], [340, 216, -50], [362, 221, -12]], (t) => 26 - 4 * t, 20), arm([[326, 207, -92], [362, 246, -50], [402, 300, -24], [418, 352, -16]], 17, 18), moved(rod('y', 22, 346, 364, 3, 0.4, 32), 418, 0, -16),
    arm([[290, 206, -230], [330, 214, -270], [356, 222, -288]], 23, 20), moved(rod('y', 24, 186, 214, 3, 0.4, 32), 306, 0, -316),
    moved(extrude(trace(box(-36, 36, -24, 24, 8), [-44, 44, -32, 32], 3), 'y', 240, 262, { chamferEnd: 3 }), J.armRear[0], 0, J.armRear[2]), arm([[330, 222, -274], [356, 244, -286], [380, 250, -290]], 15, 16),
  ])
  const side = drill(console, moved(rod('z', 32, -28, 28, 0, 0, 36), ...J.armFront), moved(rod('y', 37, -40, 25, 0, 0, 36), ...J.armRear))
  const mirrored = side.clone().scale(-1, 1, 1)
  // Mirroring turns the faces inside out
  for (const a of Object.values(mirrored.attributes)) for (let i = 0; i < a.count; i += 3) for (let k = 0; k < a.itemSize; k++) {
    const t = a.getComponent(i, k)
    a.setComponent(i, k, a.getComponent(i + 1, k))
    a.setComponent(i + 1, k, t)
  }
  mirrored.userData = { ...side.userData }
  return combine([plate, walls, side, mirrored, ...[1, -1].flatMap((k) => [through('z', [k * J.armFront[0], J.armFront[1], J.armFront[2]], 60, 6), moved(extrude(trace(overlap(blend(6, circle(0, 0, 29), box(-29, 29, -66, 0, 3)), (_, v) => -v - 66), [-34, 34, -72, 34], 2.5), 'x', -12, 12), k * J.barClamp[0], J.barClamp[1], J.barClamp[2])])])
}

/** Drive shaft from the gearbox to the wheel. The left one is short and solid, the right one long and tubular */
function shaft(from: Spot, r: number): BufferGeometry {
  const to = J.shaft
  const l = long(from, to)
  return combine([
    turned([[0, -34], [30, -34], [44, -30], [44, 22], [38, 28], [0, 28]], from, to, 0.5, 44), turned(folds(74, 38, r + 3, 5, 6).map(([a, b]): Point => [a, b + 28]), from, to),
    turned([[0, 30], [r, 30], [r, l - 20], [0, l - 20]], from, to, 0.3, 32), turned(folds(66, r + 3, 33, 5, 6).map(([a, b]): Point => [a, b + l - 88]), from, to),
  ])
}
export const buildShaftLeft = () => shaft(drive.left, 12)
export const buildShaftRight = () => shaft(drive.right, 17)

/** Brake line and sensor cable from the body to the wheel */
export const buildFrontHose = (): BufferGeometry => combine([pipe([[540, 520, 60], [590, 470, 80], [640, 420, 100], [690, 385, 116], [716, 366, 118]], 5.5, 2, 14), moved(tube('y', 5, 8, 0, 14, 1, 1, 6), 716, 362, 118)])
