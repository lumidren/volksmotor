import { Vector3 } from 'three'
import type { Chamber } from '../../core/fire'
import { pinHeight } from '../../core/kinematics'
import { crankThrowOffset, layout as L, top } from './build/layout'
import { roofHeight, roofLines } from './build/chamber'

/** Places for fire, spray and smoke, taken from the same numbers as the metal around them. */
export const chambers: readonly Chamber[] = L.cylinders.map((c) => {
  const x = L.cylinderX(c)
  return {
    x,
    radius: L.boreRadius - 0.5,
    roof: top.headBottom + roofHeight(roofLines.ridge) + 1,
    spark: new Vector3(x, top.headBottom + roofHeight(roofLines.ridge) - 2.5, 0),
    injector: new Vector3(x, 217.4, -34.5),
    spray: new Vector3(0, -0.52, 0.854),
  }
})
/** Height of the crown's flat rim. */
export const crownAt = (cylinder: number, degrees: number): number => pinHeight(degrees + crankThrowOffset(cylinder), L.crankRadius, L.rodLength) + L.pinToCrown - 3
export const exhaustOutlet = { at: new Vector3(176, -20, 180), towards: new Vector3(1, -0.1, -0.05) }
