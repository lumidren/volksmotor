import { Vector3 } from 'three'
import type { Run } from '../../core/flows'
import { back, type P3 } from '../fours/flows'
import { drainsOf } from '../vr6/block'
import { vrAir, vrCoolant, vrExhaust, vrOpenings } from '../vr6/flows'
import { onInjector, rail, railFeed } from './build/fuel'
import { layout as L, ports as P } from './build/layout'
import { pickupAt, suction } from './build/oil'
import { airways as W, filter as F } from './build/places'
import { driveAt, gearGap } from './build/pumpPlaces'

const fuel: Run[] = [
  { flow: 'fuel', path: [...back(railFeed as P3[]), [rail.from + 8, rail.at[1], rail.at[2]]] },
  ...L.cylinders.map((c): Run => ({ flow: 'fuel', gate: `inject-${c}`, through: /^injector/, path: [onInjector(L.cylinderX(c), 84), onInjector(L.cylinderX(c), 40), onInjector(L.cylinderX(c), 0), onInjector(L.cylinderX(c), -10)] })),
]

// ------------------------------------------------------------ oil
const middle = -234
/** A place in the pump, which stands upright around its slanted shaft */
const inPump = (x: number, z: number): P3 => new Vector3(x, middle, z).applyMatrix4(driveAt).toArray() as P3
const half = gearGap / 2
const gears = /^oil-pump-gear-\d$/
const out = inPump(26, half)
const [cx, cy] = F.cooler
const oil: Run[] = [
  { flow: 'oil', path: [[pickupAt[0], -178, pickupAt[2]], ...back(suction as P3[]), inPump(-12, half)], through: /^oil-pump-(gear-\d|pickup)$/ },
  { flow: 'oil', path: [inPump(-12, half), inPump(-15, 0), inPump(0, -15), inPump(15, 0), inPump(12, half), out], through: gears },
  { flow: 'oil', path: [inPump(-12, half), inPump(-15, gearGap), inPump(0, gearGap + 15), inPump(15, gearGap), inPump(12, half)], through: gears },
  { flow: 'oil', unseen: true, path: [out, [214, -30, 60], [120, 40, 92], [28, 90, 92], [28, 102, 106]] },
  // Through the paper of the filter from outside to inside, then through the cooler back into the block
  { flow: 'oil', path: [[28, 102, 106], [28, 102, F.pad + 15], [40, 101, F.pad + 24], [50, 100, F.z - 25], [F.x - 8, 84, F.z - 8], [F.x, 74, F.z]], through: /^oil-filter$/ },
  { flow: 'oil', path: [[F.x, 74, F.z], [50, 74, F.z - 22], [32, 72, F.pad + 20], [12, 73, F.pad + 8], [cx, cy - 14, F.pad + 8], [cx, cy - 14, F.pad + 32], [cx, cy, F.pad + 44], [cx, cy + 16, F.pad + 32], [cx, cy + 16, 104]], through: /^oil-(filter|cooler)$/ },
  { flow: 'oil', unseen: true, path: [[cx, cy + 16, 104], [-14, 60, 92], [-195, 50, 88]] },
  { flow: 'oil', unseen: true, path: [[-14, 60, 92], [195, 50, 88]] },
  ...L.mainX.map((x): Run => ({ flow: 'oil', unseen: true, path: [[x, 50, 88], [x, 42, 50], [x, 31, 14]] })),
  ...L.cylinders.map((c): Run => {
    const [z, y] = L.motion(c, 0).crankpin
    return { flow: 'oil', unseen: true, path: [[L.cylinderX(c) - 32, 0, 0], [L.cylinderX(c), y, z]] }
  }),
  { flow: 'oil', unseen: true, path: [[195, 50, 88], [214, 160, 92], [214, 250, 96], [214, 330, 60], [214, 350, 20], [-190, 352, 20]] },
  { flow: 'oil', unseen: true, path: [[214, 350, 20], [214, 350, -22], [-190, 352, -22]] },
  { flow: 'oil', unseen: true, path: [[195, 50, 88], [200, 110, 0], [190, 153, -126]] },
  ...drainsOf(L).map(([x, z]): Run => ({ flow: 'oil', path: [[x, 308, z], [x, 290, z], [x, 242, z], [x, 200, z], [x, 130, z], [x, 76, z], [x + 9, 62, z], [x + 11, 46, z], [x + 11, 24, z + 4], [x + 11, -40, z + 10]], through: /^head-gasket$/ })),
]

export const runs: readonly Run[] = [...vrAir(L, P, W, /^intake-barrel$/), ...fuel, ...oil, ...vrCoolant(L), ...vrExhaust(L, P, W)]
/** Injectors in the ports spray while the inlet valves are still shut */
export const opening = vrOpenings(L, [250, 320])
