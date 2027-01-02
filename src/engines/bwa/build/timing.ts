import { BufferGeometry, Matrix4 } from 'three'
import { bolt } from '../../../core/geometry/bolt'
import { bar, blend, box, circle, circleLoop, cut, grow, halfPlane, join, overlap, polygon, trace, withHoles, type Outline, type Point } from '../../../core/geometry/outline'
import { combine, drill, extrude, moved, revolve, rod, set, spring, tube, weld } from '../../../core/geometry/solid'
import { pitchCircle, ringHoles, roller, toothedBeltPiece, toothedPulley } from '../../../core/parts/belts'
import { adjuster, rollerDisc, rollerLinks } from '../../../core/parts/chains'
import { belt as B, camChain as C } from './drives'
import { layout as L } from './layout'
import { camDrive, X } from './places'

const toPulley = new Matrix4().makeRotationZ(-Math.PI / 2)
const face = [-200, 200, -80, 480] as const
/** A screw whose head points to the pulley end, with the seat of its head at x. */
const screw = (x: number, [z, y]: Point, thread: number, length: number, flange = thread * 2) =>
  bolt({ thread, length, head: thread * 1.45, headHeight: thread * 0.85, flange }).applyMatrix4(toPulley).translate(x, y, z)

// ------------------------------------------------------------ timing belt
const [from, to] = [X.belt - X.beltHalf, X.belt + X.beltHalf]
export const beltPiece = () => toothedBeltPiece(B.pitch, X.beltHalf - 0.4)

/** Slightly oval, so that it evens out the swings of the camshaft. */
export function crankSprocket(): BufferGeometry {
  const body = extrude([{ outer: toothedPulley(B.teeth.crank, B.pitch, 0.35), holes: [circleLoop(0, 0, 16.03, 64), ...ringHoles(4, 20.7, 2.03, Math.PI / 4)] }], 'x', from - 0.5, to + 0.4, { finish: 0.6 })
  return combine([body, tube('x', 16.03, 24, to + 0.3, to + 1.4, 0.4, 1, 64)])
}
export const diamondWasher = () => tube('x', 16.1, 23.8, to + 1.43, -224.03, 0, 0.3, 64)
/** Long bolt in the nose of the crankshaft. */
export const crankBolt = () => screw(from - 0.55, [0, 0], 14, 46, 36.4)

export function camSprocket(): BufferGeometry {
  const r = pitchCircle(B.teeth.cam, B.pitch)
  const gaps = Array.from({ length: 5 }, (_, i) => {
    const a = ((i + 0.5) / 5) * Math.PI * 2
    return overlap(circle(0, 0, r - 11), (z, y) => 24 - Math.hypot(z, y), (z, y) => Math.abs(Math.atan2(z * Math.cos(a) - y * Math.sin(a), y * Math.cos(a) + z * Math.sin(a))) * Math.hypot(z, y) - 0.47 * Math.hypot(z, y))
  })
  const rim = extrude(withHoles([{ outer: toothedPulley(B.teeth.cam, B.pitch), holes: [] }], [circleLoop(0, 0, r - 9, 96)]), 'x', from - 0.3, to + 0.3, { finish: 0.6 })
  const web = extrude(trace(cut(circle(0, 0, r - 8.5), circle(0, 0, 11.03), ...gaps), [-70, 70, -70, 70]), 'x', X.belt - 4, X.belt + 4, { chamferStart: 0.8, chamferEnd: 0.8, finish: 0.5 })
  return combine([rim, web, tube('x', 11.03, 19, X.belt - 7.5, X.belt + 11.9, 0.8, 1, 56)])
}
export const camSprocketBolt = () => screw(X.belt - 8.05, [0, 0], 10, 38, 26)

/** Spring-loaded tensioner: a roller that turns on an off-centre hub. */
export const tensionerRoller = () => roller(B.radius.tensioner - 1.55, 15.05, X.belt, X.beltHalf + 1)
export function tensionerHub(): BufferGeometry {
  const pin: Point = [5, 3]
  return combine([
    extrude(withHoles([{ outer: circleLoop(0, 0, 15, 64), holes: [] }], [circleLoop(pin[0], pin[1], 4.15, 32)]), 'x', X.belt - 11, X.belt + 11, { finish: 1 }),
    extrude(withHoles(trace(blend(5, circle(0, 0, 19), bar([0, 0], [-4, -20], 6)), [-40, 40, -40, 40]), [circleLoop(pin[0], pin[1], 4.15, 32)]), 'x', X.belt + 13, X.belt + 16.5, { chamferEnd: 0.6, finish: 0.6 }),
    extrude(withHoles([{ outer: circleLoop(0, 0, 17.5, 56), holes: [] }], [circleLoop(pin[0], pin[1], 4.15, 32)]), 'x', X.belt - 14.5, X.belt - 12.6, { finish: 1 }),
  ])
}
/** Stud in the head with the nut that holds the tensioner. */
export function tensionerNut(): BufferGeometry {
  const nut = extrude([{ outer: circleLoop(0, 0, 8, 6), holes: [circleLoop(0, 0, 4.02, 32)] }], 'x', X.belt - 19.7, X.belt - 14.55, { chamferStart: 0.8, finish: 1 })
  const stud = revolve([[0, X.belt - 20.2], [3.4, X.belt - 20.2], [4, X.belt - 19.6], [4, -180], [0, -180]], 'x', { segments: 32, finish: 1 })
  const spacer = tube('x', 4.05, 9, X.belt + 16.55, X.headFront - 0.05, 0.4, 1, 40)
  return moved(combine([nut, stud, spacer]), 0, 3, 5)
}
export const guideRoller = () => roller(B.radius.guide - 1.55, 4.1, X.belt, X.beltHalf + 1)
export const guideBolt = () => combine([screw(X.belt - 13.6, [0, 0], 8, 62, 17), tube('x', 4.05, 8, X.belt + 10.6, X.headFront - 0.05, 0.4, 1, 40)])

// ------------------------------------------------------------ guards
const room = join(polygon(B.path.loop(8, 6)), circle(...B.centre.tensioner, B.radius.tensioner + 5), circle(...B.centre.guide, B.radius.guide + 5))
const wall = (outline: Outline) => cut(grow(outline, 2.4), outline)
export const topPosts: Point[] = [[35, 322], [-64, 262]]
export const lowPosts: Point[] = [[-47, 62], [-24, 172]]
const splitAt = 204
function guard(region: Outline, posts: readonly Point[], back: number, open: Outline | null, foot: number, front: number): BufferGeometry {
  const lobes = posts.map(([z, y]) => circle(z, y, 7))
  const skin = overlap(blend(5, grow(room, 2.4), ...lobes), region)
  const plate = open ? cut(skin, open) : skin
  const holes = posts.map(([z, y]) => circleLoop(z, y, 3.3, 28))
  const post = posts.map(([z, y]) => moved(tube('x', 3.3, 6.4, front, foot - 0.05, 0.5, 0.3, 32), 0, y, z))
  const rim = overlap(wall(room), region)
  return drill(weld([
    extrude(withHoles(trace(plate, face), holes), 'x', front - 2.4, front, { chamferStart: 0.9 }),
    extrude(trace(rim, face), 'x', front - 0.2, back),
    extrude(trace(overlap(skin, cut(circle(B.centre.cam[0], B.centre.cam[1], 40), circle(B.centre.cam[0], B.centre.cam[1], 36.5))), face), 'x', front - 4.5, front - 2.2, { chamferStart: 0.8 }),
    ...post,
  ]), ...posts.map(([z, y]) => moved(rod('x', 3.3, front - 10, foot, 0, 0, 28), 0, y, z)))
}
const lowFoot = X.blockFront - 10
export const topGuard = () => guard(halfPlane(0, -1, -splitAt - 0.3), topPosts, -222.3, null, -222.3, X.belt - 20.5)
export const lowGuard = () => guard(overlap(halfPlane(0, 1, splitAt), halfPlane(0, -1, 46)), lowPosts, -225.9, circle(0, 0, 50), lowFoot, X.belt - 18)
export const topGuardScrews = () => set(topPosts.map((p) => screw(X.belt - 22.95, p, 6, 84)))
export const lowGuardScrews = () => set(lowPosts.map((p) => screw(X.belt - 20.45, p, 6, 69)))
/** Plate between the belt and the head. */
export function rearGuard(): BufferGeometry {
  const region = halfPlane(0, -1, -splitAt - 12)
  const shape = cut(overlap(blend(5, grow(room, 2), ...topPosts.map(([z, y]) => circle(z, y, 9))), region), circle(B.centre.cam[0], B.centre.cam[1], 23.5), circle(B.centre.tensioner[0] + 5, B.centre.tensioner[1] + 3, 11), circle(B.centre.guide[0], B.centre.guide[1], 10))
  const posts = topPosts.map(([z, y]) => moved(tube('x', 3.3, 7, -222.25, X.headFront - 0.05, 0.5, 0.3, 32), 0, y, z))
  const plate = extrude(withHoles(trace(shape, face), topPosts.map(([z, y]) => circleLoop(z, y, 4, 28))), 'x', -222.2, -220)
  return combine([plate, ...posts])
}

/** Seal of the exhaust camshaft at the pulley end. */
export const camSeal = () => combine([tube('x', 17.5, 20.95, -195, -186.5, 0.5, 0.3, 72), revolve([[12.52, -192], [17.6, -194.5], [17.6, -190], [14, -189.5], [13.4, -191]], 'x', { segments: 72 })])

// ------------------------------------------------------------ chain between the camshafts
const links = rollerLinks(C.pitch, 3.1, 3)
export const camLinkInner = links.inner
export const camLinkOuter = links.outer
const half = 2.3
export function exhaustChainSprocket(): BufferGeometry {
  return combine([rollerDisc(C.teeth, C.pitch, 3.15, X.camChain - half, X.camChain + half, 11.05, ringHoles(5, 19, 3.6)), tube('x', 11.05, 15.5, X.camChain - 6, X.camChain + 6, 0.5, 1, 56)])
}
/** The adjuster sits at the end of the inlet camshaft and faces the gearbox. It is drawn the other way round and turned. */
const vane = adjuster({
  teeth: C.teeth, radius: C.radius, chainX: 0, rear: -5.3, front: -20, cover: -23, hub: 16, vane: 27.5, outer: camDrive.outer, face: 6, travel: -22,
  sprocket: (holes) => rollerDisc(C.teeth, C.pitch, 3.15, -half, half, 13.55, holes.slice(1)),
})
const turned = (g: BufferGeometry) => g.applyMatrix4(new Matrix4().makeRotationY(Math.PI)).translate(X.camChain, 0, 0)
export const adjusterHousing = () => turned(vane.housing())
export const adjusterCover = () => turned(vane.cover())
export const adjusterRotor = () => turned(vane.rotor())
export const adjusterBolt = () => turned(moved(bolt({ thread: 10, length: 52, head: 14, headHeight: 8, flange: 22 }).applyMatrix4(toPulley), -19.95, 0, 0))

const [, shoeY] = C.shoeCentre
const under = C.shoe - 3.9
/** Posts in the head on both sides of the chain, where the tensioner is screwed down */
export const tensionerPosts = [X.camChain - 14, X.camChain + 14] as const
/** Tensioner between the two runs: oil pressure pushes the shoe against the lower run. */
export function camTensioner(): BufferGeometry {
  const y = L.camY
  const body = weld([
    extrude(trace(blend(3, box(-12, 12, y - 14, y + 16, 3), box(-22, 22, y + 4, y + 16, 3)), face), 'x', X.camChain - 8.5, X.camChain + 8.5, { chamferStart: 0.8, chamferEnd: 0.8 }),
    ...tensionerPosts.map((x) => moved(rod('y', 6.5, y - 14, y - 5, 0.6, (_, n) => (Math.abs(n.y) > 0.8 ? 1 : 0), 32), x, 0, 0)),
    extrude(trace(box(tensionerPosts[0], tensionerPosts[1], -6, 6), [150, 230, -20, 20]), 'y', y - 14, y - 5),
    extrude(trace(box(-22, 22, y + 15, y + C.radius - 4.2, 2), face), 'x', X.camChain - 6, X.camChain + 6, { chamferStart: 0.8, chamferEnd: 0.8 }),
  ])
  return drill(body, moved(rod('y', 7.05, y - 30, y + 2, 0, 1, 40), X.camChain, 0, 0), ...tensionerPosts.map((x) => moved(rod('y', 3.3, y - 20, y + 40, 0, 1, 28), x, 0, 0)))
}
export function camTensionerShoe(): BufferGeometry {
  const y = L.camY
  const shape = overlap(circle(0, shoeY, under), (z) => Math.abs(z) - 26, (z, v) => v - (shoeY - Math.sqrt(under ** 2 - z ** 2) + 6))
  return combine([extrude(trace(shape, face, 0.5, 0.01), 'x', X.camChain - 5, X.camChain + 5, { chamferStart: 0.6, chamferEnd: 0.6 }), moved(rod('y', 7, shoeY - under + 5, y - 1, 0.6, 1, 40), X.camChain, 0, 0)])
}
export const camTensionerSpring = () => moved(spring(4.5, 1.2, 1.9, 3), X.camChain, L.camY - 1, 0)
export const camTensionerBolts = () => set(tensionerPosts.map((x) => moved(bolt({ thread: 6, length: 30, head: 8, headHeight: 5, flange: 11 }).applyMatrix4(new Matrix4().makeRotationX(Math.PI)), x, L.camY - 4.95, 0)))
