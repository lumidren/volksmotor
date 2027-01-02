import type { Run } from '../../core/flows'
import { back, openings, shift, type P3 } from '../fours/flows'
import { coolantBelt, pumpAt, pumpGears, shafts } from './build/drives'
import { layout as L, ports } from './build/layout'
import { cooler as K, filter as F, heaterWay, module as M, moduleWays as W, pumpCam } from './build/places'
import { hotWay, routes } from './build/routes'

const {
  airHose, airInlet, catalyst, chargeOut, compressorScroll, downPipe, exhaustRunner, feed, fuelLine, fuelPumpAt: Q, injectorSpot, plenum: N, pumpOut, rail, runner, throttle: T, turbineScroll, turbo: U,
  turboOilIn, turboOilOut, turboWaterIn, turboWaterOut,
} = routes
const bores = L.cylinders.map((c) => ({ c, x: L.cylinderX(c) }))
const port = (v: typeof L.intake, x: number, k: number): P3[] => ports.portPath(v, x, k, 2).map((p) => p.toArray() as P3)
const C = U.compressor

const air: Run[] = [
  { flow: 'air', gate: 'throttle', through: /^compressor-wheel$/, path: [...back(airHose).slice(0, -1), airHose[0]!, ...back(airInlet).slice(1), [C - 14, U.y - 14, U.z], [C + 2, U.y - 18, U.z], [C + 11.6, U.y - 24, U.z - 1], [C + 12.6, U.y - 33, U.z - 2], ...back(compressorScroll).slice(4), ...chargeOut.slice(1)] },
  // From the intercooler through the throttle into the manifold
  { flow: 'air', gate: 'throttle', through: /^throttle-plate$/, path: [[T.x - 10, T.top - 114, T.z + 32], [T.x - 4, T.top - 98, T.z + 10], [T.x, T.top - 74, T.z], [T.x, T.top - 28, T.z], [T.x, N.y - 14, N.z], [T.x - 16, N.y, N.z], [-145, N.y, N.z]] },
  { flow: 'air', gate: 'throttle', path: [[T.x, N.y - 16, N.z], [T.x + 16, N.y, N.z], [132, N.y, N.z]] },
  ...bores.flatMap(({ c, x }) => [-1, 1].map((k): Run => {
    const line = runner(x)
    const near = (i: number, by: number): P3 => [line[i]![0] + k * by, line[i]![1], line[i]![2]]
    const from = ports.onFace(1, x + k * 9.5, ports.ports.intake.up, 18)
    return { flow: 'air', gate: `intake-${c}`, through: /^intake-(valve|flaps)/, path: [near(5, 5), near(4, 5), near(3, 5), near(2, 5), near(1, 6), [from.x, from.y, from.z], ...back(port(L.intake, x, k))] }
  })),
]

const exhaust: Run[] = [
  ...bores.flatMap(({ c, x }) => [-1, 1].map((k): Run => ({ flow: 'exhaust', gate: `exhaust-${c}`, through: /^exhaust-(valve|manifold-gasket)/, path: [...port(L.exhaust, x, k), ...exhaustRunner[c]!.slice(1)] }))),
  {
    flow: 'exhaust', gate: 'exhaust', through: /^(turbine-wheel|catalyst-core)$/,
    path: [...turbineScroll.slice(1, 13), [U.turbine + 2, U.y - 25, U.z + 9], [U.turbine - 6, U.y - 19, U.z + 6], [U.turbine + 4, U.y - 15, U.z + 4], [U.turbine + 24, U.y - 8, U.z], [U.turbine + 46, U.y - 2, U.z], catalyst.from, catalyst.to, ...downPipe],
  },
]

const b = Q.base
const fuel: Run[] = [
  { flow: 'fuel', gate: 'pump-in', through: /^fuel-pump-(inlet-valve|plunger)$/, path: [[Q.x, b + 30, feed[1][2] - 20], feed[1], [Q.x, b + 34, Q.z - 12], [Q.x, b + 33, Q.z], [Q.x, b + 22, Q.z]] },
  { flow: 'fuel', gate: 'pump-out', through: /^fuel-pump-(outlet-valve|plunger)$/, path: [[Q.x, b + 22, Q.z + 2], ...pumpOut, ...fuelLine.slice(1), [rail.to - 6, rail.at[1], rail.at[2]], [rail.from + 8, rail.at[1], rail.at[2]]] },
  ...bores.map(({ c, x }): Run => ({ flow: 'fuel', gate: `inject-${c}`, through: /^injector/, path: [injectorSpot(x, 124), injectorSpot(x, 110), injectorSpot(x, 50), injectorSpot(x, 0)] })),
]

/** Ways around the cylinders and through the head. Found by a search for open space in the model, which the tests check again. */
const [az, ay] = coolantBelt.pump
const intoBlock: P3[] = [[105, ay, az], [108, ay + 17, az + 4], [96, ay + 27, az], [76, 154, 124], [M.cold[0], M.cold[1], 104], [51, 155, 78], [45, 156, 50]]
const jacketRear: P3[] = [[45, 156, 50], [53, 156, 50], [62, 159, 47], [71, 162, 44], [80, 171, 35], [89, 177, 29], [98, 186, 38], [107, 192, 44], [116, 195, 47], [125, 195, 50], [134, 195, 50], [143, 195, 50], [152, 198, 47], [161, 204, 41], [167, 213, 38], [167, 234, 38]]
const jacketFront: P3[] = [[45, 156, 50], [43, 175, 50], [34, 193, 50], [25, 193, 47], [16, 187, 41], [7, 187, 35], [-2, 187, 29], [-11, 178, 38], [-20, 172, 44], [-29, 169, 47], [-38, 169, 50], [-47, 169, 50], [-56, 169, 50], [-65, 169, 47], [-74, 166, 41], [-83, 157, 32], [-92, 151, 32], [-101, 151, 41], [-110, 151, 44], [-119, 151, 50], [-128, 151, 50], [-137, 151, 50], [-146, 151, 47], [-155, 151, 44], [-164, 148, 38], [-170, 153, 33], [-176, 160, 23], [-179, 163, 14], [-182, 166, 5], [-182, 166, -4], [-182, 169, -13], [-179, 172, -22], [-173, 178, -31], [-164, 187, -40], [-155, 193, -46], [-146, 196, -49], [-137, 196, -49], [-128, 196, -49], [-119, 196, -49], [-110, 199, -46], [-101, 205, -40], [-98, 214, -37], [-98, 226, -37]]
const headFront: P3[] = [[-98, 226, -37], [-97, 234, -37], [-97, 243, -37], [-91, 252, -31], [-91, 255, -22], [-91, 255, -13], [-91, 255, -4], [-91, 255, 5], [-88, 255, 14], [-85, 255, 23], [-85, 255, 32], [-76, 249, 41], [-67, 249, 50], [-58, 252, 56], [-49, 255, 56], [-40, 255, 56], [-31, 255, 62], [-13, 255, 62], [0, 254, 63]]
const headRear: P3[] = [[167, 234, 38], [167, 243, 38], [161, 249, 44], [152, 249, 53], [143, 252, 56], [125, 255, 59], [107, 255, 62], [89, 255, 65], [71, 255, 62], [53, 255, 62], [44, 258, 62], [17, 255, 62], [0, 254, 63]]
const toHeater: P3[] = [[167, 234, 38], [167, 243, 38], [173, 252, 32], [176, 255, 23], [185, 261, 14], [194, 264, 5], ...heaterWay]
const down: P3[] = [[0, 254, 63], [0, 246, 66], [0, 222, 66], [0, 180, 66], ...hotWay.slice(0, 2), [0, 164, 104]]
const H = M.thermostat
const coolant: Run[] = [
  { flow: 'coolant', path: intoBlock, through: /^coolant-pump-wheel$/ },
  { flow: 'coolant', path: jacketRear, through: /^head-gasket$/ }, { flow: 'coolant', path: jacketFront, through: /^head-gasket$/ },
  { flow: 'coolant', path: headFront }, { flow: 'coolant', path: headRear }, { flow: 'coolant', path: toHeater },
  { flow: 'coolant', path: down, through: /^head-gasket$/ },
  // Round the thermostat while the engine is cold
  { flow: 'coolant', path: [[0, 164, 104], ...W.hot.slice(1, 3), W.short[1]!, [H.x, 138, H.z], [H.x + 9, 128, H.z - 3], [46, ay - 4, H.z - 4], [72, ay - 2, az + 6], [96, ay, az]], through: /^(coolant-pump-wheel|thermostat(-spring)?|sensor-g62)$/ },
  // To the radiator and back, when the thermostat is open
  { flow: 'coolant', gate: 'thermostat-1', path: W.hot.slice(2) },
  { flow: 'coolant', gate: 'thermostat-1', path: [...back(W.radiator), [H.x + 8, 110, H.z], [H.x + 9, 120, H.z - 3], [46, ay - 4, H.z - 4]], through: /^thermostat(-spring)?$/ },
  { flow: 'coolant', path: turboWaterIn }, { flow: 'coolant', path: turboWaterOut },
  { flow: 'coolant', path: [[K.x + 48, K.y + 19.6, K.z + 3], [K.x + 44, K.y + 14, K.z - 3], [K.x + 20, K.y + 10, K.z - 3], [K.x + 20, K.y - 10, K.z - 3], [K.x + 44, K.y - 14, K.z - 3], [K.x + 48, K.y - 19.6, K.z + 3]], through: /^oil-cooler$/ },
]

const [pz, py] = pumpAt
const mid = (pz + pumpGears.driven[0]) / 2
const [sz, sy] = shafts.exhaust
const oil: Run[] = [
  { flow: 'oil', through: /^oil-pump-(pickup|gear-\d)$/, path: [[-118, -184, pz - 2], [-118, -168, pz - 2], [-126, py - 34, pz - 3], [-144, py - 22, pz - 8], [-160, py - 16, pz - 14], [-171, py - 15, mid], [-194, py - 15, mid]] },
  { flow: 'oil', through: /^oil-pump-gear-\d$/, path: [[-194, py - 15, mid], [-194, py - 14, pz], [-194, py, pz + 15], [-194, py + 14, pz], [-194, py + 15, mid], [-165, py + 15, mid]] },
  { flow: 'oil', through: /^oil-pump-gear-\d$/, path: [[-194, py - 15, mid], [-194, py - 14, pumpGears.driven[0]], [-194, py, pumpGears.driven[0] - 15], [-194, py + 14, pumpGears.driven[0]], [-194, py + 15, mid]] },
  { flow: 'oil', unseen: true, path: [[-165, py + 15, mid], [-160, -70, 60], [-150, 20, 92], [-128, 118, 98]] },
  // Up through the filter, then through the cooler back into the block
  { flow: 'oil', through: /^(oil-filter|subframe)$/, path: [[-128, 118, 98], [-128, 118, 122], [-128, 126, F.z - 27], [-126, F.low + 5, F.z - 27], [-128, F.low + 40, F.z - 24], [F.x, F.low + 46, F.z], [F.x, F.low - 10, F.z], [F.x, 118, F.z], [-124, 116, F.z - 2], [-106, K.y + 12, K.z + 4], [K.x + 2, K.y + 12, K.z + 2]] },
  { flow: 'oil', through: /^(oil-cooler|subframe)$/, path: [[K.x + 2, K.y + 12, K.z + 2], [K.x + 22, K.y + 8, K.z], [K.x + 22, K.y - 8, K.z - 4], [K.x + 2, K.y - 12, K.z - 6], [-98, K.y - 13, K.z - 8], [-106, 84, 128], [-106, 84, 102]] },
  { flow: 'oil', unseen: true, path: [[-106, 84, 102], [-90, 60, 92], [0, 50, 80], [-176, 50, 74]] },
  { flow: 'oil', unseen: true, path: [[0, 50, 80], [176, 50, 74]] },
  ...L.mainX.map((x): Run => ({ flow: 'oil', unseen: true, path: [[x, 50, 76], [x, 40, 40], [x, 30, 12]] })),
  ...bores.map(({ x }): Run => ({ flow: 'oil', unseen: true, path: [[x - 44, 27, 6], [x - 22, 20, 0], [x, 46, 0]] })),
  { flow: 'oil', unseen: true, path: [[176, 50, 74], [180, 160, 64], [180, 260, 74], [176, 340, 74], [170, 352, 60], [-178, 352, 60]] },
  { flow: 'oil', unseen: true, path: [[176, 340, 74], [176, 350, 0], [170, 352, -60], [-178, 352, -60]] },
  // Turbocharger
  { flow: 'oil', path: turboOilIn.slice(1, 8).reverse(), through: /^turbo-oil-feed$/ },
  { flow: 'oil', path: [[-2, U.y + 30, U.z], [-2, U.y + 10, U.z]], through: /^turbo-oil-feed$/ },
  { flow: 'oil', unseen: true, path: [[-2, U.y + 10, U.z], [-8, U.y + 7, U.z], [6, U.y - 7, U.z], [-2, U.y - 9, U.z]] },
  { flow: 'oil', path: [[-2, U.y - 9, U.z], ...turboOilOut.slice(0)] },
  // Back to the sump, past the tube around the balance shaft
  ...L.drainX.map((x): Run => ({ flow: 'oil', path: [...shift([[0, 296, 0], [0, 286, 0], [0, 226, 0], [0, 160, 0]], x, 0, L.drainZ), [x, sy + 15, sz + 15.6], [x, sy, sz + 21.8], [x, sy - 15, sz + 15.6], ...shift([[0, 90, 0], [0, 80, 0], [5, 66, 0], [15, 48, -5], [18, 20, -12], [18, -50, -14]], x, 0, L.drainZ)], through: /^head-gasket$/ })),
]

export const runs: readonly Run[] = [...air, ...fuel, ...oil, ...coolant, ...exhaust]
export const opening = openings(L, pumpCam.lobes)
