import { CatmullRomCurve3, Vector3 } from 'three'
import type { Spot } from '../../../core/geometry/pipe'
import { hand, joint, plugAxis, top, type ValveSide } from './layout'

/**
 * Middle lines of every duct and pipe. The builders cut the passages along them
 * and the flows run along them, so a flow cannot leave its passage.
 */

/** Port of a valve at x, from just above the valve to the side of the head and a little beyond. */
export function portPath(v: ValveSide, x: number, beyond: number): Vector3[] {
  const f = v.faceY
  const z = top.valveZ
  const j = joint[v.name]
  const points = v.name === 'intake'
    ? [[f + 4, z], [f + 13, z + 1.5], [f + 23, z + 10], [f + 32, z + 29], [j.y - 11, j.z - 20], [j.y, j.z]]
    : [[f + 4, z], [f + 12, z - 1.5], [f + 20, z - 11], [f + 26, z - 30], [j.y - 2, j.z + 24], [j.y, j.z]]
  const path = new CatmullRomCurve3(points.map(([y, at]) => new Vector3(x, y, at)), false, 'centripetal').getSpacedPoints(20)
  const end = path[path.length - 1]!
  return [...path, end.clone().addScaledVector(end.clone().sub(path[path.length - 2]!).normalize(), beyond)]
}

/** A point on the axis of a spark plug, counted from its tip, for a cylinder in the given position. */
export const onPlug = (cylinder: number, x: number, distance: number): Spot =>
  [x + hand(cylinder) * plugAxis.x, plugAxis.y + plugAxis.dy * distance, plugAxis.z + plugAxis.dz * distance]
