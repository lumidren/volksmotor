import { CatmullRomCurve3, Matrix4, Vector3 } from 'three'
import type { Four, ValveSide } from './layout'

/**
 * Middle lines of the passages in the head, and the frame of its two slanted
 * faces. Builders cut along these lines and the flows run along them.
 */
export function fourPorts(L: Four) {
  /** The faces for the manifolds lean inwards */
  const lean = Math.atan2(31, 76)
  const foot = { y: L.headBottom + 8, z: 101 }
  /** From a flat drawing board (x, up, out) to the slanted face of a side. `out` is z times the side. */
  const frame = (s: 1 | -1) => new Matrix4().makeTranslation(0, foot.y, s * foot.z).multiply(new Matrix4().makeRotationX(-s * lean))
  const onFace = (s: 1 | -1, x: number, up: number, out = 0) => new Vector3(x, up, s * out).applyMatrix4(frame(s))
  const ports = { intake: { up: 58, half: 12.5, r: 12.6 }, exhaust: { up: 42, half: 12, r: 12 } }
  const along = (v: ValveSide, x: number) => new Matrix4().makeTranslation(x, v.faceY, v.faceZ).multiply(new Matrix4().makeRotationX(v.s * v.tilt))
  /** From a lifter built upright around its ball to its leaning place */
  const lifterAt = (v: ValveSide, x: number) => new Matrix4().makeTranslation(x, v.drive.pivot[1], v.drive.pivot[0]).multiply(new Matrix4().makeRotationX(v.s * v.lifterLean))
  const onValve = (v: ValveSide, x: number, up: number) => new Vector3(0, up, 0).applyMatrix4(along(v, x))
  const portPath = (v: ValveSide, bore: number, k: number, beyond: number): Vector3[] => {
    const p = ports[v.name]
    const x = bore + k * v.x
    const to = onFace(v.s, bore + k * p.half, p.up)
    const curve = new CatmullRomCurve3([onValve(v, x, 4), onValve(v, x, 16), onFace(v.s, bore + k * p.half, p.up + (v.name === 'intake' ? 3 : 1), -27), to], false, 'centripetal').getSpacedPoints(18)
    return [...curve, onFace(v.s, bore + k * p.half, p.up, beyond)]
  }
  /** Middle line of the injector: in from the intake side, below the port. */
  const injector = { from: new Vector3(0, L.headBottom + 4.4, 29.3), out: new Vector3(0, Math.sin(0.363), Math.cos(0.363)) }
  const injectorAt = (bore: number, d: number) => injector.from.clone().addScaledVector(injector.out, d).setX(bore)
  return { lean, foot, frame, onFace, ports, along, lifterAt, onValve, portPath, injector, injectorAt }
}
export type Ports = ReturnType<typeof fourPorts>
