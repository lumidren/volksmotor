import { Vector3 } from 'three'
import type { Run } from '../../core/flows'
import { back, type P3 } from '../fours/flows'
import { vrCooling } from '../vr6/cooling'
import { drainsOf } from '../vr6/block'
import { pumpBranch, pumpDuct, ribbed } from '../vr6/front'
import { port, vrExhaust, vrJacket, vrOpenings } from '../vr6/flows'
import { onInjector, rail, railFeed } from './build/fuel'
import { layout as L, ports as P } from './build/layout'
import { pickupAt, suction } from './build/oil'
import { airways as W, filter as F } from './build/places'
import { driveAt, gearGap } from './build/pumpPlaces'

const { plenum: N, power: Q, throttle: T } = W
const t0 = N.to + 8.05
const air: Run[] = [
  { flow: 'air', gate: 'throttle', through: /^throttle-plate$/, path: [[t0 + 108, T.y - 16, T.z + 36], [t0 + 96, T.y - 6, T.z + 12], [t0 + 74, T.y, T.z], [t0 + 28, T.y, T.z], [N.to - 20, N.y, N.z], [-160, N.y, N.z]] },
  ...L.cylinders.flatMap((c) => [-1, 1].map((k): Run => {
    const x = L.cylinderX(c)
    const near = (p: P3): P3 => [p[0] + k * 5, p[1], p[2]]
    const line = back(W.inlet(c) as P3[])
    return { flow: 'air', gate: `intake-${c}`, through: /^intake-valve/, path: [[x + k * 5, N.y, N.z], ...line.slice(0, -1).map(near), ...back(port(L, P, 'intake', c, k))] }
  })),
  // The short way, from the second chamber through the open barrel
  ...L.cylinders.map((c): Run => {
    const x = L.cylinderX(c)
    return { flow: 'air', gate: `short-${c}`, path: [[x, Q.y, Q.z], [x, Q.y, Q.z + 24], [x, Q.y - 6, Q.z + 44], [x, 352, 234], [x, P.flange.intake.y + 16, 208]] }
  }),
]
const fuel: Run[] = [
  { flow: 'fuel', path: [...back(railFeed as P3[]), [rail.from + 8, rail.at[1], rail.at[2]]] },
  ...L.cylinders.map((c): Run => ({ flow: 'fuel', gate: `inject-${c}`, through: /^injector/, path: [onInjector(L.cylinderX(c), 84), onInjector(L.cylinderX(c), 40), onInjector(L.cylinderX(c), 0), onInjector(L.cylinderX(c), -10)] })),
]

// ------------------------------------------------------------ coolant
const C = vrCooling(L)
/** Ways through the head, found by a search for open space in the model. The tests check them again. */
const near: P3[] = [[195, 265, 80], [203, 275, 73], [195, 285, 63], [185, 287, 58], [165, 287, 55], [145, 287, 53], [135, 280, 50], [125, 270, 58], [115, 267, 68], [95, 267, 68], [85, 267, 68], [78, 270, 68], [70, 275, 65], [60, 285, 58], [50, 290, 58], [30, 292, 58], [10, 290, 58], [0, 282, 65], [-5, 272, 72], [-20, 267, 75], [-50, 267, 75], [-60, 275, 65], [-70, 285, 58], [-80, 290, 58], [-100, 292, 58], [-120, 290, 58], [-130, 282, 65], [-135, 272, 72], [-150, 267, 65], [-160, 270, 63], [-170, 267, 53], [-180, 267, 50], [-190, 270, 43], [-200, 280, 33], [-210, 285, 25]]
const far: P3[] = [[65, 265, -80], [60, 275, -70], [65, 285, -60], [65, 292, -50], [65, 292, -30], [63, 295, -20], [53, 297, -10], [43, 297, -7], [13, 297, -7], [3, 295, -17], [-7, 292, -27], [-12, 292, -37], [-20, 292, -47], [-30, 292, -55], [-50, 290, -55], [-60, 287, -62], [-67, 277, -71], [-69, 275, -70], [-65, 285, -60], [-65, 292, -50], [-65, 292, -30], [-67, 295, -20], [-77, 297, -10], [-87, 297, -7], [-117, 297, -7], [-127, 295, -17], [-137, 292, -27], [-142, 292, -37], [-150, 292, -47], [-160, 292, -55], [-180, 290, -55], [-190, 287, -62], [-200, 280, -70], [-200, 270, -60], [-202, 272, -40], [-205, 275, -20], [-207, 280, 10], [-212, 284, 22]]
const { y: hy, z: hz } = C.at
const wheel: P3[] = [[-213, 177, 100], [-213, 176, 84], [-217, 176, ribbed.pump[0]]]
const coolant: Run[] = [
  ...vrJacket(L, [[-217, 176, ribbed.pump[0]], ...(pumpDuct as P3[])], [[-217, 176, ribbed.pump[0]], pumpDuct[0]! as P3, ...(pumpBranch as P3[])]),
  { flow: 'coolant', path: near }, { flow: 'coolant', path: far },
  { flow: 'coolant', path: [[-210, 285, 25], [-222, hy, hz], [-236, hy, hz + 4], ...(C.ways.down as P3[]).slice(1), ...wheel], through: /^(coolant-pump-impeller|thermostat(-spring)?|sensor-g62)$/ },
  // To the radiator and back, when the thermostat is open
  { flow: 'coolant', gate: 'thermostat-1', path: [[-236, hy, hz], ...(C.ways.out as P3[]).slice(2)], through: /^sensor-g62$/ },
  { flow: 'coolant', gate: 'thermostat-1', path: [...(C.ways.back as P3[]), [-238, hy + 2, hz + 8]], through: /^thermostat(-spring)?$/ },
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
  ...drainsOf(L).map(([x, z]): Run => ({ flow: 'oil', path: [[x, 308, z], [x, 290, z], [x, 242, z], [x, 200, z], [x, 130, z], [x, 76, z], [x + 9, 62, z], [x + 11, 46, z], [x + 11, 24, z + 2], [x + 11, -40, z + 6]], through: /^head-gasket$/ })),
]

export const runs: readonly Run[] = [...air, ...fuel, ...oil, ...coolant, ...vrExhaust(L, P, W)]
/** Injectors in the ports spray while the inlet valves are still shut */
export const opening = vrOpenings(L, [250, 320])
