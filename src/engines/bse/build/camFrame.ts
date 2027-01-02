import { BufferGeometry, Matrix4 } from 'three'
import { bolt } from '../../../core/geometry/bolt'
import { blend, box, circle, circleLoop, cut, grow, join, overlap, polygon, trace, withHoles, type Point } from '../../../core/geometry/outline'
import { combine, drill, extrude, moved, revolve, rod, set, tube, weld, type Finish } from '../../../core/geometry/solid'
import { pipe, type Spot } from '../../../core/geometry/pipe'
import { frameStuds, hall, senderDisc, sides } from './head'
import { camBearings, camJournal, camStud, layout as L, top } from './layout'

const { headTop: joint, front, rear, camZ } = top
const plan = [-215, 215, -110, 100] as const
const face = [-110, 100, 310, 440] as const
/** Joint between the frame and the cover. */
export const coverJoint = joint + 27
const nutSeat = joint + 23
const edge = box(front, rear, sides.exhaust, sides.intake, 9)
/** Screws of the cover, as [x, z]. */
export const coverScrews: Point[] = [-132, -44, 44, 132].flatMap((x): Point[] => [[x, sides.exhaust + 8], [x, sides.intake - 8]])
const lugs = coverScrews.map(([x, z]) => circle(x, z, 7.5))
const rim = blend(4, cut(edge, grow(edge, -7)), ...lugs)

/** Frame that holds the camshaft down. It is one part with all five upper bearing halves. */
export function buildCamFrame(): BufferGeometry {
  const flat: Finish = (p, n) => (Math.abs(n.y) > 0.8 && (p.y < joint + 1 || p.y > coverJoint - 1) ? 1 : 0)
  const solids = [
    extrude(trace(overlap(rim, edge), plan), 'y', joint, coverJoint, { finish: flat }),
    ...camBearings.map(([x, half]) => extrude(trace(blend(6, polygon([[sides.exhaust + 3, joint], [sides.exhaust + 3, joint + 9], [sides.intake - 3, joint + 9], [sides.intake - 3, joint]]), box(camZ - camStud - 9, camZ + camStud + 9, joint, nutSeat, 3)), face), 'x', x - half, x + half, { chamferStart: 0.6, chamferEnd: 0.6, finish: (p, n) => (n.y > 0.8 && p.y > nutSeat - 0.5 ? 1 : 0) })),
    // Front and rear wall around the camshaft
    extrude(trace(blend(5, circle(camZ, joint, 26), box(camZ - 40, camZ + 40, joint, joint + 12)), face), 'x', front, front + 8, { chamferStart: 0.6, finish: (p, n) => (n.x < -0.8 && p.x < front + 1 ? 1 : 0) }),
  ]
  const tools = [
    extrude(trace(box(-230, 230, -130, 130), [-240, 240, -140, 140], 4), 'y', joint - 60, joint + 0.03, {}),
    moved(rod('x', camJournal + 0.03, front - 4, 180, 0, 1, 72), 0, joint, camZ),
    moved(rod('x', 20, front - 4, front + 8, 0, 1, 64), 0, joint, camZ),
    moved(rod('x', 20.5, -168.5, -163, 0, 1, 48), 0, joint, camZ),
    moved(rod('x', senderDisc.r + 2, 179.5, senderDisc.x + 4, 0, 0.5, 64), 0, joint, camZ),
    ...frameStuds.map(([x, z]) => moved(rod('y', 4.3, joint - 2, coverJoint + 2, 0, 1, 24), x, 0, z)),
    ...coverScrews.map(([x, z]) => moved(rod('y', 3.05, coverJoint - 18, coverJoint + 2, 0, 1, 20), x, 0, z)),
  ]
  return drill(weld(solids), ...tools)
}
/** Ten studs in the head with their nuts. */
export function buildFrameNuts(): BufferGeometry {
  const one = combine([
    revolve([[0, joint - 24], [3.4, joint - 24], [4, joint - 23.4], [4, nutSeat + 11], [3.2, nutSeat + 12], [0, nutSeat + 12]], 'y', { segments: 24, finish: 1 }),
    extrude([{ outer: circleLoop(0, 0, 7.5, 6), holes: [circleLoop(0, 0, 4.02, 24)] }], 'y', nutSeat + 1.5, nutSeat + 9, { chamferEnd: 0.7, finish: 1 }),
    tube('y', 4.02, 8.6, nutSeat + 0.02, nutSeat + 2, 0.3, 1, 32),
  ])
  return set(frameStuds.map(([x, z]) => moved(one, x, 0, z)))
}
/** Seal around the camshaft at the pulley end. */
export const buildCamSeal = (): BufferGeometry =>
  moved(revolve([[13.05, front + 2], [14.5, front + 0.2], [19.95, front + 0.2], [19.95, front + 7.6], [15.5, front + 7.6], [13.05, front + 5]], 'x', { segments: 64 }), 0, joint, camZ)

// ------------------------------------------------------------ cover

export const buildCoverGasket = (): BufferGeometry =>
  extrude(withHoles(trace(blend(3, cut(grow(edge, -1.2), grow(edge, -5.6)), ...coverScrews.map(([x, z]) => circle(x, z, 6))), plan), coverScrews.map(([x, z]) => circleLoop(x, z, 3.6, 24))), 'y', coverJoint + 0.03, coverJoint + 2.5)

const base = coverJoint + 2.55
const roofY = coverJoint + 40
export const filler = { x: -98, z: 14 }
export function buildCover(): BufferGeometry {
  const dome = (by: number, from: number, to: number, chamfer: number) => extrude(trace(grow(edge, by), plan), 'y', from, to, { chamferEnd: chamfer })
  const flange = extrude(trace(blend(4, edge, ...lugs), plan), 'y', base, base + 7, { chamferEnd: 1 })
  const room = dome(-6.5, base - 4, roofY - 3, 9)
  const neck = moved(rod('y', 24, roofY - 8, roofY + 9, 1, 0, 56), filler.x, 0, filler.z)
  const ribs = [-20, 20, 60].map((x) => extrude(trace(box(x - 2, x + 2, sides.exhaust + 14, sides.intake - 14, 1.5), plan), 'y', roofY - 2, roofY + 3, { chamferEnd: 1 }))
  // Chamber where the breather separates the oil
  const separator = extrude(trace(box(84, 172, -52, 22, 8), plan), 'y', roofY - 2, roofY + 21, { chamferEnd: 4 })
  const pockets = coverScrews.map(([x, z]) => moved(tube('y', 3.2, 7.5, base, base + 9, 0.5, 0, 32), x, 0, z))
  const tools = [
    room,
    moved(rod('y', 17, roofY - 20, roofY + 20, 0, 1, 48), filler.x, 0, filler.z),
    ...coverScrews.map(([x, z]) => moved(rod('y', 3.2, base - 5, base + 20, 0, 1, 24), x, 0, z)),
    ...coverScrews.map(([x, z]) => moved(rod('y', 7.4, base + 9.02, roofY + 10, 0, 0, 28), x, 0, z)),
  ]
  const spout = pipe([[168, breatherEnd[0][1], -15], [179, breatherEnd[0][1], -15], breatherEnd[1]], 7.4, 5, 28)
  return combine([drill(weld([flange, dome(-2.6, base, roofY, 10), neck, ...ribs, separator, ...pockets]), ...tools), spout])
}
/** End of the breather pipe on the cover. */
export const breatherEnd: [Spot, Spot] = [[174, roofY + 12, -15], [190, roofY + 12, -15]]
export const buildCoverBolts = (): BufferGeometry => {
  const one = bolt({ thread: 6, length: 24, head: 8, headHeight: 5.5, flange: 13 }).applyMatrix4(new Matrix4().makeRotationX(Math.PI))
  return set(coverScrews.map(([x, z]) => moved(one, x, base + 9.05, z)))
}
export const buildFillerCap = (): BufferGeometry =>
  moved(combine([
    revolve([[0, roofY - 6], [15, roofY - 6], [16.6, roofY - 4], [16.6, roofY + 9.05], [25, roofY + 9.05], [26, roofY + 10], [26, roofY + 18], [24, roofY + 20], [0, roofY + 20]], 'y', { segments: 52 }),
    extrude(trace(box(-20, 20, -4, 4, 2), [-25, 25, -10, 10], 0.6), 'y', roofY + 19, roofY + 27, { chamferEnd: 1 }),
  ]), filler.x, 0, filler.z)

export const frameTop = { nutSeat, roofY, lugs: join(...lugs), hall, length: L.halfLength }
