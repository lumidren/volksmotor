import { bolt } from '../../../core/geometry/bolt'
import { circleLoop, type Point } from '../../../core/geometry/outline'
import { Matrix4 } from 'three'
import { pipe } from '../../../core/geometry/pipe'
import { combine, drill, extrude, moved, revolve, rod, set, spring } from '../../../core/geometry/solid'
import { innerRotor, outerRotor } from '../../../core/parts/rotors'
import { X } from '../../vr6/places'
import { pickupAt, pressureValve as V, rotors as R, shaftAt, suction } from './places'

const [sz, sy] = shaftAt
const along = (r: number, a: number, b: number, [z, y]: Point = shaftAt, finish = 1, segments = 96) => moved(rod('x', r, a, b, 0, finish, segments), 0, y, z)
const screws: Point[] = [0.785, 2.356, 3.927, 5.498].map((a) => [34 * Math.sin(a), 34 * Math.cos(a)])

/** Rotor on the shaft that also carries both chain wheels. Drawn around its axis. */
export const inner = () => combine([innerRotor(R, R.from - 11), drill(rod('x', 9, R.to + 2, X.cams + 3.8, 0.5, 1, 48), rod('x', 4.05, R.to + 7, 300, 0, 1, 28))])
export const outer = () => outerRotor(R)
/** Plate that closes the pump towards the chains */
export const cover = () => moved(extrude([{ outer: circleLoop(0, 0, 39.9, 96), holes: [circleLoop(0, 0, 9.05, 48), ...screws.map((p) => circleLoop(...p, 3.3, 24))] }], 'x', R.to + 0.05, X.caseBack - 0.1, { chamferEnd: 0.8, finish: 1 }), 0, sy, sz)
export const coverScrews = () => set(screws.map(([z, y]) => bolt({ thread: 6, length: 22, head: 8, headHeight: 4.5, flange: 11.5 }).applyMatrix4(new Matrix4().makeRotationZ(Math.PI / 2)).translate(X.caseBack - 0.05, sy + y, sz + z)))
/** Boss of the pump in the block, and the one for the pressure valve below it */
export const solids = () => [along(46, 156, X.rear, shaftAt, 0), moved(rod('z', 11.5, V.to, -106, 0.8, (_, n) => (n.z < -0.8 ? 1 : 0), 44), V.x, V.y, 0), moved(rod('y', 11, -63.9, -46, 0.6, (_, n) => (n.y < -0.8 ? 1 : 0), 40), suction[0]![0], 0, suction[0]![2])]
export const tools = () => [
  along(40, R.to, X.rear + 10), along(R.outer + 0.05, R.from, R.to + 1, [sz, sy + R.offset]), along(7.05, R.from - 12, R.from + 1), along(27, 162, R.from - 7, shaftAt, 0), ...screws.map(([z, y]) => along(3.05, R.to - 17, R.to + 1, [sz + z, sy + y], 1, 24)),
  moved(rod('z', 6.06, V.to - 4, V.from, 0, 1, 36), V.x, V.y, 0), moved(rod('z', 8.05, V.to - 4, V.to + 10, 0, 1, 36), V.x, V.y, 0), moved(revolve([[0, -70], [9.4, -70], [9.4, -60], [8.05, -58.6], [8.05, -42], [0, -42]], 'y', { segments: 36, finish: 1 }), suction[0]![0], 0, suction[0]![2]),
]
export const valvePiston = () => drill(moved(revolve([[0, V.from - 12], [6, V.from - 12], [6, V.from - 2], [5, V.from - 0.3], [0, V.from - 0.3]], 'z', { segments: 36, finish: 1 }), V.x, V.y, 0), moved(rod('z', 4, V.from - 20, V.from - 4, 0, 1, 28), V.x, V.y, 0))
export const valveSpring = () => spring(3.2, 1, 9, V.from - 4.1 - (V.to + 6.1)).applyMatrix4(new Matrix4().makeRotationX(Math.PI / 2)).translate(V.x, V.y, V.to + 6.1)
/** Screw in the service opening. The piston can be taken out behind it while the chains stay on. */
export const valvePlug = () => moved(combine([revolve([[0, V.to - 5], [11, V.to - 5], [11, V.to - 0.05], [8, V.to - 0.05], [8, V.to + 6], [0, V.to + 6]], 'z', { segments: 44, finish: 1 }), extrude([{ outer: circleLoop(0, 0, 7.5, 6), holes: [] }], 'z', V.to - 11, V.to - 4.9, { chamferStart: 0.8, finish: 1 })]), V.x, V.y, 0)
/** Suction pipe with its sieve. Its upper end is pushed into the block. */
export const pickup = () => combine([
  pipe(suction, 8, 6.2, 28), revolve([[5, 0], [8, 0], [22, -6], [22, -10], [20.6, -10], [20.6, -6.8], [5, -1.4]], 'y', { segments: 48 }).translate(...pickupAt),
  extrude([{ outer: circleLoop(0, 0, 20.5, 48), holes: Array.from({ length: 12 }, (_, i) => circleLoop(13 * Math.sin(i * 0.5236), 13 * Math.cos(i * 0.5236), 2.4, 12)) }], 'y', -9.8, -8.6, { finish: 1 }).translate(...pickupAt),
])
