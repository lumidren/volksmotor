import type { Spot } from '../../core/geometry/pipe'
import type { Vr } from './layout'
import { X } from './places'

/** Ways of the coolant around the thermostat housing, which stands on the front face of the head */
const x = X.front - 0.05
export const housingAt = (L: Vr) => ({ z: 24, y: L.headBottom + 43, r: 21 })
export const thermostatWay = (L: Vr): Spot[] => {
  const { y, z } = housingAt(L)
  return [[x - 52, y + 42, z + 6], [x - 44, y + 26, z + 6], [x - 34, y + 6, z + 6]]
}
export const thermostatPlace = (L: Vr) => ({ x: x - 44, y: housingAt(L).y + 26, z: 30 })
