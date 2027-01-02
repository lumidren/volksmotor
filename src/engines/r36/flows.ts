import type { Run } from '../../core/flows'
import { tappetHeight } from '../fours/valvetrain'
import { back, type P3 } from '../fours/flows'
import { drainsOf } from '../vr6/block'
import { vrAir, vrCoolant, vrExhaust, vrOpenings } from '../vr6/flows'
import { layout as L, ports as P } from './build/layout'
import { airways as W, chains, filter as F, fromPump, injectorOf, joinLine, pickupAt, pumpBase as b, pumpCam, pumpFeed, pumpLine, pumpOut, pumpTurn, rails, rotors, shaftAt, suction } from './build/places'

const inPump = (points: readonly (readonly [number, number, number])[]) => points.map((p) => fromPump(...p)) as P3[]
const rail = (r: typeof rails.near): P3[] => [[r.from + 8, r.at[1], r.at[2]], [r.to - 8, r.at[1], r.at[2]]]
const fuel: Run[] = [
  { flow: 'fuel', gate: 'pump-in', through: /^(fuel-pump-(inlet-valve|plunger)|sensor-g410)$/, path: inPump([[0, b + 30, pumpFeed[1][2] - 20], pumpFeed[1], [0, b + 34, -12], [0, b + 33, 0], [0, b + 22, 0]]) },
  { flow: 'fuel', gate: 'pump-out', through: /^fuel-pump-(outlet-valve|plunger)$/, path: [...inPump([[0, b + 22, 2], ...pumpOut]), ...(pumpLine as P3[]).slice(1), ...back(rail(rails.far))] },
  { flow: 'fuel', gate: 'pump-out', path: [...(joinLine as P3[]), ...rail(rails.near)] },
  ...L.cylinders.map((c): Run => {
    const i = injectorOf(c)
    return { flow: 'fuel', gate: `inject-${c}`, through: /^injector/, path: [i.rail, i.rail / 2, 6, 0].map((d) => i.at(L.cylinderX(c), d)) as P3[] }
  }),
]

// ------------------------------------------------------------ oil
const [cx, cy] = F.cooler
const [sz, sy] = shaftAt
const inside = /^oil-pump-(inner|outer)-rotor$/
const middle = (rotors.from + rotors.to) / 2
const oil: Run[] = [
  { flow: 'oil', path: [[pickupAt[0], -178, pickupAt[2]], ...back(suction as P3[])], through: /^oil-pump-pickup$/ },
  { flow: 'oil', unseen: true, path: [suction[0]! as P3, [190, -20, -88], [194, 70, -104], [middle, sy - 18, sz + 14]] },
  // Between the rotors, from the side where the gaps grow to the side where they shrink
  { flow: 'oil', path: [[middle, sy - 18, sz + 14], [middle, sy, sz + 21], [middle, sy + 18, sz + 14]], through: inside },
  { flow: 'oil', path: [[middle, sy - 18, sz - 14], [middle, sy, sz - 21], [middle, sy + 18, sz - 14]], through: inside },
  { flow: 'oil', unseen: true, path: [[middle, sy + 18, sz + 14], [206, 130, -40], [150, 100, 60], [28, 90, 92], [28, 102, 106]] },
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
  { flow: 'oil', unseen: true, path: [[195, 50, 88], [200, 110, 0], [204, 153, -126]] },
  ...drainsOf(L).map(([x, z]): Run => ({ flow: 'oil', path: [[x, 308, z], [x, 290, z], [x, 242, z], [x, 200, z], [x, 130, z], [x, 76, z], [x + 9, 62, z], [x + 11, 46, z], [x + 11, 24, z + 4], [x + 11, -40, z + 10]], through: /^head-gasket$/ })),
]

/** Speed of the plunger, 1 at its fastest way up */
const speed = (degrees: number, turns: number) => {
  const height = (d: number) => tappetHeight(pumpCam, pumpTurn(d + turns * 720))
  return (height(degrees + 1) - height(degrees - 1)) / (2 * pumpCam.lift * 0.5 * pumpCam.lobes * ((chains.teeth.cam / chains.pump!.teeth) * 0.5) * (Math.PI / 180))
}
export const runs: readonly Run[] = [...vrAir(L, P, W, /^intake-flaps$/), ...fuel, ...oil, ...vrCoolant(L), ...vrExhaust(L, P, W)]
/** The injectors spray into the cylinders during the intake stroke */
export const opening = vrOpenings(L, [418, 462], (view) => speed(view.angle, view.turns))
