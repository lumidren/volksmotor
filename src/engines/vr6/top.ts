import { BufferGeometry, Matrix4, Vector3 } from 'three'
import { bolt } from '../../core/geometry/bolt'
import { box, cut, grow, overlap, polygon, trace, type Outline, type Point } from '../../core/geometry/outline'
import { aim, plug } from '../../core/geometry/pipe'
import { combine, drill, extrude, moved, revolve, rod, set, weld } from '../../core/geometry/solid'
import { ignitionCoil, sparkPlug } from '../../core/parts/plug'
import type { Vr } from './layout'
import { X } from './places'
import type { VrPorts } from './ports'

/** Distance along a spark plug at which its coil sits on the cover */
const coilSeat = 196
export const fillerX = 65
/** Screws of the cover in the head, as [x, z] */
export const coverScrewsOf = (L: Vr): Point[] => L.cylinders.map(L.cylinderX).flatMap((x): Point[] => [[x, -110], [x, 110]])

/** Cover of the head with its coils, plugs and small parts. It also closes the room for the chains at the top. */
export function vrTop(L: Vr, P: VrPorts, out: number) {
  const y = L.camY + 0.03
  const area = [-150, 150, y - 24, y + 90] as const
  const screws = coverScrewsOf(L)
  /** Outline of the cover from the end. It is wider over the chains. */
  const section = (by: number, w = 117): Outline => overlap(grow(polygon([[-w, y - 20], [-w, y + 14], [-98, y + 52], [98, y + 52], [w, y + 14], [w, y - 20]], 0), by), (_, v) => y - v)
  const wide = 129
  const spark = sparkPlug(0)
  const plugAt = (s: 1 | -1, g: BufferGeometry) => g.applyMatrix4(P.plugAt(s, 0, -12))
  const plugs = (s: 1 | -1) => ({ metal: plugAt(s, spark.metal.clone()), ceramic: plugAt(s, spark.ceramic.clone()) })
  const coil = (s: 1 | -1) => plugAt(s, ignitionCoil(31.05, coilSeat + 0.1).rotateY(s > 0 ? 0 : Math.PI))
  const wells = (r: number, from: number, to: number) => L.cylinders.map((c) => rod('y', r, from, to, 0, 1, 48).applyMatrix4(P.plugAt(L.rowOf(c), L.cylinderX(c), -12)))
  const cover = () => {
    const below = extrude(trace(box(-200, 200, y - 200, y), [-210, 210, y - 210, y + 10], 5), 'x', -400, 400)
    return drill(weld([
      extrude(trace(cut(section(0), section(-3.6)), area), 'x', X.front + 4, X.rear + 1, { finish: (p, n) => (n.y < -0.8 && p.y < y + 0.6 ? 1 : 0) }), extrude(trace(section(0), area), 'x', X.front, X.front + 4.5, { chamferStart: 1 }), extrude(trace(section(0, wide), area), 'x', X.rear - 4, out + 2.9, { chamferStart: 2, chamferEnd: 2 }),
      ...wells(15.4, coilSeat - 40, coilSeat), ...screws.map(([x, z]) => moved(rod('y', 7, y, y + 9, 0.8, (_, n) => (Math.abs(n.y) > 0.7 ? 1 : 0), 28), x, 0, z)), moved(rod('y', 21, y + 46, y + 59, 0.8, (_, n) => (n.y > 0.8 ? 1 : 0), 48), fillerX, 0, 60),
      ...[-180, -120, -60, 0, 120, 180].map((x) => moved(extrude(trace(overlap(cut(section(2.4), section(-1)), (_, v) => y + 6 - v), area), 'x', -1.4, 1.4, { chamferStart: 0.6, chamferEnd: 0.6 }), x)),
    ]), extrude(trace(section(-3.6), area), 'x', X.front + 4.5, X.rear + 1), extrude(trace(section(-3.6, wide), area), 'x', X.rear, out - 0.2), below, ...wells(12, coilSeat - 90, coilSeat + 60), moved(rod('y', 16, y + 20, y + 80, 0, 1, 44), fillerX, 0, 60),
    ...screws.map(([x, z]) => moved(revolve([[0, y - 3], [3.3, y - 3], [3.3, y + 9], [7.3, y + 9], [7.3, y + 60], [0, y + 60]], 'y', { segments: 32, finish: 1 }), x, 0, z)))
  }
  const coverScrews = () => set(screws.map(([x, z]) => moved(bolt({ thread: 6, length: 26, head: 8, headHeight: 5.5, flange: 12.5 }).applyMatrix4(new Matrix4().makeRotationX(Math.PI)), x, y + 9.05, z)))
  const fillerCap = () => moved(combine([revolve([[0, y + 40], [15.9, y + 40], [15.9, y + 59.1], [22, y + 59.1], [22, y + 67], [20, y + 69], [0, y + 69]], 'y', { segments: 56 }), extrude(trace(box(-18, 18, -3.5, 3.5, 2), [-24, 24, -8, 8], 0.5), 'y', y + 68.9, y + 73, { chamferEnd: 1 })]), fillerX, 0, 60)
  /** Hall sender that looks at the end of an adjuster, screwed into the upper chain cover */
  const hall = (s: 1 | -1, face: number) => {
    const at: [number, number] = [s * (L.camZ + 22), L.camY - 24]
    return combine([moved(revolve([[0, face - 9], [5.9, face - 9], [5.9, face], [11, face], [11, face + 10], [9, face + 12], [0, face + 12]], 'x', { segments: 36 }), 0, at[1], at[0]), aim(plug(13, 9, 15), [face + 9, at[1] - 9, at[0]], [face + 9, at[1] - 50, at[0]])])
  }
  const hallAt = (s: 1 | -1): Point => [s * (L.camZ + 22), L.camY - 24]
  /** Speed sender that looks at the toothed ring behind the last main bearing, from the front side */
  const g28 = (x: number) => combine([moved(rod('z', 3, 51.5, 70, 0.5, 0.6, 24), x, 0, 0), moved(rod('z', 5, 69.9, 104, 0.5, 0.6, 24), x, 0, 0), moved(revolve([[0, 103.95], [11, 103.95], [11, 118], [9, 120], [0, 120]], 'z', { segments: 32 }), x, 0, 0), aim(plug(12, 9, 15), [x, 8, 113.5], [x, 50, 113.5])])
  /** Knock sensor with its screw, standing on a boss of one side */
  const knock = (x: number, h: number, face: number, s: 1 | -1) => {
    const g = combine([revolve([[4.3, 0.05], [13.5, 0.05], [14, 1], [14, 13], [12, 14], [4.3, 14]], 'z', { segments: 44 }), aim(plug(16, 11, 20), [0, -12, 7], [0, -60, 9]), moved(bolt({ thread: 8, length: 30, head: 13, headHeight: 8, flange: 17 }).applyMatrix4(new Matrix4().makeRotationX(-Math.PI / 2)), 0, 0, 14.05)])
    if (s < 0) g.rotateY(Math.PI)
    return g.translate(x, h, s * face)
  }
  const sparkTip = (c: number) => new Vector3(0, 9, 0).applyMatrix4(P.plugAt(L.rowOf(c), L.cylinderX(c), -12))
  return { plugs, coil, cover, coverScrews, fillerCap, hall, hallAt, g28, knock, sparkTip }
}
