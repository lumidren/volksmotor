import { Vector3 } from 'three'
import type { Chamber } from '../../core/fire'
import { pinHeight } from '../../core/kinematics'
import { roof } from './build/chamber'
import { crankThrowOffset, hand, layout as L, plugAxis, top, valveX } from './build/layout'
import { frontPipe } from './build/outerLayout'

/**
 * Places for fire, fuel mist and smoke, taken from the same numbers as the metal around them.
 * The injector sprays into the port, so the fuel comes into the cylinder past the open inlet valve.
 */
export const chambers: readonly Chamber[] = L.cylinders.map((c) => {
  const x = L.cylinderX(c)
  return {
    x,
    radius: L.boreRadius - 0.5,
    roof: top.headBottom + roof,
    spark: new Vector3(x + hand(c) * plugAxis.x, plugAxis.y - 1, plugAxis.z - 1),
    injector: new Vector3(valveX(c, top.intake), top.headBottom + roof - 1, top.valveZ + 14),
    spray: new Vector3(0, -0.94, -0.34),
  }
})
/** Height of the crown's flat rim. */
export const crownAt = (cylinder: number, degrees: number): number => pinHeight(degrees + crankThrowOffset(cylinder), L.crankRadius, L.rodLength) + L.pinToCrown
const end = frontPipe[frontPipe.length - 1]!
export const exhaustOutlet = { at: new Vector3(end[0], end[1], end[2] - 2), towards: new Vector3(0, -0.05, -1) }
