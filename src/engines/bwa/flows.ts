import type { Run } from '../../core/flows'
import { back, openings, shift, type P3 } from '../fours/flows'
import { unit } from './build/drives'
import { layout as L, ports } from './build/layout'
import { cooler, filter, pumpCam, thermostat as H, water } from './build/places'
import {
  airHose, airInlet, catalyst, chargeOut, compressorScroll, downPipe, exhaustRunner, feed, fuelLine, fuelPumpAt as Q, injectorSpot, plenum as N, pumpOut, rail, runner, throttle as T, turbineScroll, turbo as U,
  turboOilIn, turboOilOut, turboWaterIn, turboWaterOut,
} from './build/routes'

const bores = L.cylinders.map((c) => ({ c, x: L.cylinderX(c) }))
const port = (v: typeof L.intake, x: number, k: number): P3[] => ports.portPath(v, x, k, 2).map((p) => p.toArray() as P3)
const C = U.compressor

const air: Run[] = [
  // Through the filter under the engine cover and down to the compressor
  { flow: 'air', gate: 'throttle', through: /^air-filter$/, path: [[-10, 447, 16], [-14, 462, 14], [-40, 476, 4], [-90, 476, -40], [-118, 474, -80], [-119, 470, -104], [-118, 456, -116], ...back(airHose).slice(1, -1)] },
  { flow: 'air', gate: 'throttle', through: /^compressor-wheel$/, path: [airHose[0]!, ...back(airInlet).slice(1), [C - 14, U.y - 14, U.z], [C + 2, U.y - 18, U.z], [C + 11.6, U.y - 24, U.z - 1], [C + 12.6, U.y - 33, U.z - 2], ...back(compressorScroll).slice(4), ...chargeOut.slice(1)] },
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
  { flow: 'fuel', gate: 'pump-in', through: /^(fuel-pump-(inlet-valve|plunger)|sensor-g410)$/, path: [[Q.x, b + 30, feed[1][2] - 20], feed[1], [Q.x, b + 34, Q.z - 12], [Q.x, b + 33, Q.z], [Q.x, b + 22, Q.z]] },
  { flow: 'fuel', gate: 'pump-out', through: /^fuel-pump-(outlet-valve|plunger)$/, path: [[Q.x, b + 22, Q.z + 2], ...pumpOut, ...fuelLine.slice(1), [rail.to - 6, rail.at[1], rail.at[2]], [rail.from + 8, rail.at[1], rail.at[2]]] },
  ...bores.map(({ c, x }): Run => ({ flow: 'fuel', gate: `inject-${c}`, through: /^injector/, path: [injectorSpot(x, 124), injectorSpot(x, 110), injectorSpot(x, 50), injectorSpot(x, 0)] })),
]

/** Ways around the cylinders and through the head. Found by a search for open space in the model, which the tests check again. */
const jacketFront: P3[] = [[-179, 127, 56], [-179, 136, 50], [-173, 145, 41], [-164, 148, 38], [-155, 151, 44], [-146, 151, 47], [-137, 151, 50], [-128, 151, 50], [-119, 151, 50], [-110, 151, 44], [-101, 151, 41], [-92, 151, 32], [-83, 157, 32], [-74, 166, 41], [-65, 169, 47], [-56, 169, 50], [-47, 169, 50], [-38, 169, 50], [-29, 169, 47], [-20, 172, 44], [-11, 178, 38], [-2, 187, 29], [7, 187, 35], [16, 187, 41], [25, 193, 47], [34, 193, 50], [43, 193, 50], [52, 193, 50], [61, 196, 47], [70, 196, 44], [79, 199, 35], [88, 202, 29], [97, 202, 35], [106, 205, 44], [115, 205, 47], [124, 205, 50], [133, 205, 50], [142, 205, 50], [151, 205, 47], [160, 205, 41], [166, 211, 38], [166, 226, 37]]
const jacketBack: P3[] = [[-176, 145, 41], [-170, 154, 32], [-176, 160, 23], [-179, 163, 14], [-182, 166, 5], [-182, 166, -4], [-182, 169, -13], [-179, 172, -22], [-173, 178, -31], [-164, 187, -40], [-155, 193, -46], [-146, 196, -49], [-137, 196, -49], [-128, 196, -49], [-119, 196, -49], [-110, 199, -46], [-101, 205, -40], [-98, 214, -37], [-98, 226, -37]]
const headWater: P3[] = [[-98, 226, -37], [-98, 238, -37], [-98, 246, -37], [-90, 254, -29], [-82, 262, -21], [-74, 270, -17], [-58, 270, -17], [-34, 270, -17], [-10, 270, -17], [14, 270, -17], [38, 270, -17], [62, 270, -17], [86, 272, -17], [110, 270, -17], [134, 270, -17], [150, 270, -17], [166, 270, -13], [190, 270, -9], [214, 269, -7], [224, 264, -2], [240, 263, 0]]
const coolant: Run[] = [
  { flow: 'coolant', path: jacketFront, through: /^(coolant-pump-impeller|head-gasket)$/ },
  { flow: 'coolant', path: jacketBack, through: /^head-gasket$/ },
  { flow: 'coolant', path: headWater },
  // Round the thermostat while the engine is cold, and always a little
  { flow: 'coolant', path: [[240, 263, 0], ...water.toPipe.slice(1, 4), ...water.joints[0]!, ...water.long.slice(1), water.joints[1]![1], ...back(water.bypass).slice(1), [H.x, H.y, 110], [H.x, H.y, 88], [-180, 127, 62]], through: /^(coolant-pump-impeller|thermostat|thermostat-spring)$/ },
  // To the radiator and back, when the thermostat is open
  { flow: 'coolant', gate: 'thermostat-1', path: [[240, 263, 0], ...water.toRadiator], through: /^sensor-g62$/ },
  { flow: 'coolant', gate: 'thermostat-1', path: [...back(water.radiator), [H.x + 9, H.y, 124], [H.x + 10, H.y, 112], [H.x, H.y, 92], [-180, 127, 62]], through: /^(coolant-pump-impeller|thermostat|thermostat-spring|thermostat-housing)$/ },
  { flow: 'coolant', path: turboWaterIn },
  { flow: 'coolant', path: turboWaterOut },
  { flow: 'coolant', path: [...back(water.coolerSpigots[0]!), [60, 70, 150], [48, 54, 150], ...water.coolerSpigots[1]!], through: /^oil-cooler$/ },
]

const [pz, py] = unit.pump
const oil: Run[] = [
  { flow: 'oil', through: /^oil-pump-(pickup|(inner|outer)-rotor)$/, path: [[-136, py - 34, pz + 10], [-136, py - 24, pz + 11], [-138, py - 18, pz + 12], [-142, py - 10, pz + 14], [-149, py - 2, pz + 15], [-157, py, pz + 15], [-166, py, pz + 15], [-176, py + 2, pz + 16], [-178, py + 14, pz + 6], [-166, py + 14, pz], [-153, py + 14, pz]] },
  { flow: 'oil', unseen: true, path: [[-153, py + 14, pz], [-150, -90, 70], [-140, -30, 84], [-60, 40, 90], [50, 70, 92], [98, 78, 96]] },
  // Through the filter, and through the cooler back into the block
  { flow: 'oil', through: /^(oil-filter|oil-filter-holder)$/, path: [[98, 78, 96], [98, 78, 118], [104, 76, 130], [112, 72, 142], [filter.x, 56, filter.z]] },
  { flow: 'oil', through: /^(oil-filter|oil-filter-holder|oil-cooler)$/, path: [[filter.x, 56, filter.z], [filter.x - 22, 62, filter.z - 20], [90, 50, 126], [cooler.x + 8, 48, 120], [cooler.x, 48, 134], [cooler.x, 64, 140], [cooler.x, 78, 130], [cooler.x, 78, 100]] },
  { flow: 'oil', unseen: true, path: [[cooler.x, 78, 100], [50, 56, 84], [0, 50, 74], [-176, 50, 74]] },
  { flow: 'oil', unseen: true, path: [[50, 56, 84], [176, 50, 74]] },
  ...L.mainX.map((x): Run => ({ flow: 'oil', unseen: true, path: [[x, 50, 74], [x, 40, 40], [x, 30, 12]] })),
  ...bores.map(({ x }): Run => ({ flow: 'oil', unseen: true, path: [[x - 44, 27, 6], [x - 22, 20, 0], [x, 46, 0]] })),
  { flow: 'oil', unseen: true, path: [[176, 50, 74], [180, 160, 64], [180, 260, 74], [176, 340, 74], [170, 352, 60], [-178, 352, 60]] },
  { flow: 'oil', unseen: true, path: [[176, 340, 74], [176, 350, 0], [170, 352, -60], [-178, 352, -60]] },
  // Turbocharger
  { flow: 'oil', path: turboOilIn.slice(1, 8).reverse(), through: /^turbo-oil-feed$/ },
  { flow: 'oil', path: [[-2, U.y + 30, U.z], [-2, U.y + 10, U.z]], through: /^turbo-oil-feed$/ },
  { flow: 'oil', unseen: true, path: [[-2, U.y + 10, U.z], [-8, U.y + 7, U.z], [6, U.y - 7, U.z], [-2, U.y - 9, U.z]] },
  { flow: 'oil', path: [[-2, U.y - 9, U.z], ...turboOilOut.slice(0)] },
  // Back to the sump
  ...L.drainX.map((x): Run => ({ flow: 'oil', path: shift([[0, 296, 0], [0, 286, 0], [0, 226, 0], [0, 180, 0], [0, 110, 0], [0, 80, 0], [5, 66, 0], [15, 48, -5], [18, 20, -12], [18, -50, -14]], x, 0, L.drainZ), through: /^head-gasket$/ })),
]

export const runs: readonly Run[] = [...air, ...fuel, ...oil, ...coolant, ...exhaust]
export const opening = openings(L, pumpCam.lobes)
