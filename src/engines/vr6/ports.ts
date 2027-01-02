import { CatmullRomCurve3, Matrix4, Vector3 } from 'three'
import type { Side, Vr, VrValve } from './layout'

/** Middle lines of the passages in the head. Builders cut along them and the flows run along them. */
export function vrPorts(L: Vr, half = 9) {
  const flange = { intake: { z: L.dim('intake-flange-z'), y: L.headBottom + 45, half, r: 12.5 }, exhaust: { z: -L.dim('exhaust-flange-z'), y: L.headBottom + 40, half: 8, r: 11.5 } }
  /** From a valve built upright around its face to its place */
  const along = (v: VrValve, x: number) => new Matrix4().makeTranslation(x, v.faceY, v.faceZ).multiply(new Matrix4().makeRotationX(v.tilt))
  const lifterAt = (v: VrValve, x: number) => new Matrix4().makeTranslation(x, v.drive.pivot[1], v.drive.pivot[0]).multiply(new Matrix4().makeRotationX(v.lean))
  const onValve = (v: VrValve, x: number, up: number) => new Vector3(0, up, 0).applyMatrix4(along(v, x))
  /** From the valve out to the flange. Long ports cross over to the other side of the head. */
  const portPath = (v: VrValve, bore: number, k: number, beyond: number): Vector3[] => {
    const f = flange[v.name]
    const s: Side = v.name === 'intake' ? 1 : -1
    const at = (z: number, y: number, x: number) => new Vector3(bore + k * x, y, z)
    const middle = v.long ? [at(v.faceZ + s * 34, f.y - 4, v.x - 1), at(v.faceZ + s * 78, f.y, f.half + 3)] : [at(v.faceZ + s * 30, f.y - 4, v.x - 4)]
    const curve = new CatmullRomCurve3([onValve(v, bore + k * v.x, 4), onValve(v, bore + k * v.x, 16), ...middle, at(f.z - s * 22, f.y, f.half), at(f.z, f.y, f.half)], false, 'centripetal').getSpacedPoints(v.long ? 30 : 18)
    return [...curve, at(f.z + s * beyond, f.y, f.half)]
  }
  /** Spark plug: it stands in the ridge of the chamber and leans towards the middle of the head. */
  const lean = (L.dim('plug-angle') * Math.PI) / 180
  const plugAt = (s: Side, bore: number, up: number) => new Matrix4().makeTranslation(bore, L.headBottom + L.roofHeight(1, L.ridge), s * L.ridge).multiply(new Matrix4().makeRotationX(-s * lean)).multiply(new Matrix4().makeTranslation(0, up, 0))
  return { flange, along, lifterAt, onValve, portPath, plugAt, lean }
}
export type VrPorts = ReturnType<typeof vrPorts>
