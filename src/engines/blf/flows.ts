import type { EngineView } from '../../core/engineView'
import type { Run } from '../../core/flows'
import { firingAngle } from '../../core/kinematics'
import { valveLift } from '../../core/valvetrain'
import { drainX, drainZ, layout as L, top, type ValveSide } from './build/layout'
import {
  catalyst, collector, coolerPipes, coverPipes, duct, egrIn, egrInlet, egrOut, elbow, exhaustEnd, exhaustRunner, feed, fuelLine, hoseRuns, injectorAxis, intakeRunner,
  portPath, pumpBase, pumpOut, pumpPipe, railAt, spigots, thermostats,
} from './build/routes'
import { intakeJoint, plenum, railDistance } from './build/outerLayout'
import { pumpCam } from './build/layout'

type P = readonly [number, number, number]
const back = (path: readonly P[]): P[] => [...path].reverse()
const bores = L.cylinders.map((c) => ({ c, x: L.cylinderX(c) }))
const port = (v: ValveSide, x: number, k: number): P[] => portPath(v, x, k, 2).map((p) => p.toArray() as P)
const along = (x: number, d: number): P => [x, injectorAxis.from.y + injectorAxis.direction.y * d, injectorAxis.from.z + injectorAxis.direction.z * d]
const shift = (path: readonly P[], x: number): P[] => path.map((p) => [p[0] + x, p[1], p[2]])

const air: Run[] = [
  {
    flow: 'air', gate: 'throttle', through: /^(air-filter|throttle-plate|sensor-g299)$/,
    path: [[-70, 466, 50], [-72, 466, 0], [-88, 463, -44], [-100, 462, -84], [-100, 462, -106], [-60, 460, -150], [20, 459, -168], [110, 459, -184], [149, 461, -197], [174, 461, -197], [194, 452, -196], [200, 420, -196], [200, 350, -196], ...back(elbow), [60, plenum.y, plenum.z], [-140, plenum.y, plenum.z]],
  },
  ...bores.flatMap(({ c, x }) => [-1, 1].map((k): Run => ({
    flow: 'air', gate: `intake-${c}`, through: /^intake-(valve|flaps)/,
    path: [...back(intakeRunner(x)).map((p): P => [p[0] + k * 5, p[1], p[2]]), [x + k * 8, intakeJoint.y - 4, intakeJoint.z + 8], ...back(port(top.intake, x, k))],
  }))),
]

const exhaust: Run[] = [
  ...bores.flatMap(({ c, x }, i) => [-1, 1].map((k): Run => ({
    flow: 'exhaust', gate: `exhaust-${c}`, through: /^exhaust-valve/,
    path: [...port(top.exhaust, x, k), ...exhaustRunner(x, i).slice(2)],
  }))),
  { flow: 'exhaust', gate: 'exhaust', through: /^catalyst-core$/, path: [[collector.x, collector.y - 4, collector.z], [collector.x, 140, collector.z], [collector.x, catalyst.core[0] - 10, collector.z], ...exhaustEnd] },
  { flow: 'exhaust', gate: 'egr', through: /^egr-valve/, path: [[130, 251, 62], [160, 251, 62], ...egrIn, ...egrOut, ...back(egrInlet).slice(1)] },
]

const px = pumpCam.x
const fuel: Run[] = [
  { flow: 'fuel', gate: 'pump-in', through: /^(fuel-pump-(inlet-valve|plunger)|sensor-g410)$/, path: [feed[1], feed[0], [px, pumpBase + 36, feed[0][2] + 14], [px, pumpBase + 33, -top.camZ], [px, pumpBase + 23.5, -top.camZ]] },
  { flow: 'fuel', gate: 'pump-out', through: /^fuel-pump-(outlet-valve|plunger)$/, path: [[px + 2, pumpBase + 23.5, -top.camZ], ...pumpOut, ...fuelLine.slice(1), [150, railAt.y, railAt.z], [-140, railAt.y, railAt.z]] },
  ...bores.map(({ c, x }): Run => ({ flow: 'fuel', gate: `inject-${c}`, through: /^injector/, path: [along(x, railDistance), along(x, 100), along(x, 50), along(x, 0)] })),
]

/** Ways through the water jackets. Found by a search for open space in the model, which the tests check again. */
const headWater: P[] = [[-97, 238, -50], [-88, 238, -59], [-79, 238, -59], [-70, 238, -59], [-61, 235, -56], [-52, 235, -56], [-43, 235, -53], [-34, 235, -53], [-25, 232, -50], [-16, 232, -44], [-10, 232, -35], [-1, 241, -26], [8, 250, -17], [17, 256, -14], [26, 256, -14], [35, 256, -17], [44, 256, -17], [53, 256, -14], [62, 256, -14], [71, 256, -14], [80, 256, -14], [89, 256, -14], [98, 256, -14], [107, 256, -14], [116, 256, -17], [125, 256, -17], [134, 256, -14], [143, 256, -14], [152, 256, -14], [161, 253, -17], [170, 250, -26], [188, 250, -26]]
const blockWater: P[] = [[-166, 169, -21], [-151, 172, -39], [-133, 181, -50], [-115, 181, -50], [-97, 181, -42], [-79, 181, -30], [-61, 181, -45], [-43, 181, -50], [-25, 181, -48], [-7, 181, -33], [2, 181, -30], [20, 181, -42], [38, 181, -50], [56, 181, -48], [74, 181, -36], [83, 181, -30], [101, 181, -42], [119, 181, -50], [137, 181, -48], [146, 187, -42], [155, 193, -36], [164, 199, -27], [169, 199, -16], [170, 206, -10], [170.5, 216, -10], [173, 226, -10], [180, 229, -10], [194, 229, -9]]
const { one, two } = thermostats
const coolant: Run[] = [
  { flow: 'coolant', path: [...pumpPipe, [-169, 123, -92]], through: /^coolant-pump-impeller$/ },
  { flow: 'coolant', path: [[-169, 123, -92], [-170, 131, -83], [-163, 139, -74], [-154, 146, -71], [-145, 155, -70], [-136, 163, -69], [-110, 168, -69], [-20, 170, -69], [60, 170, -69], [126, 170, -69]], through: /^coolant-pump-impeller$/ },
  ...[-123, -41, 41].map((x): Run => ({ flow: 'coolant', path: shift([[-123, 168, -69], [-123, 176, -56], [-122, 183, -46], [-110, 187, -45], [-97, 192, -41], [-96, 205, -40], [-96, 220, -40], [-96, 230, -42], [-96, 238, -49]], x + 123) })),
  { flow: 'coolant', path: headWater },
  { flow: 'coolant', path: [[188, 250, -26], ...duct.slice(1), [206, one.y, one.z], [194, one.y, one.z], [184, 205, -112]], through: /^(thermostat-1|sensor-g62)/ },
  { flow: 'coolant', path: [...spigots.oilFeed, ...back(hoseRuns[0]!.path).slice(1), ...back(coolerPipes[0]!).slice(1)], through: /^oil-cooler$/ },
  { flow: 'coolant', path: [...coolerPipes[1]!.slice(0, -1), ...hoseRuns[1]!.path, back(spigots.oilReturn)[1]!], through: /^oil-cooler$/ },
  { flow: 'coolant', path: [...spigots.egrFeed.slice(0, 1), ...hoseRuns[2]!.path], through: /^egr-valve/ },
  { flow: 'coolant', path: [...spigots.heaterFeed] },
  // To the radiator and back
  { flow: 'coolant', gate: 'thermostat-1', through: /^thermostat-/, path: [[209, 246, -44], [208, 240, -26], [205, 231, -8], [212, two.y, two.z], [226, two.y, two.z], ...coverPipes[1]!] },
  { flow: 'coolant', gate: 'thermostat-1', through: /^thermostat-/, path: [...back(coverPipes[0]!), [238, one.y, one.z], [222, one.y, one.z + 10], [204, one.y, one.z + 9], [194, one.y, one.z], [184, 205, -112]] },
  // Around the cylinders
  { flow: 'coolant', gate: 'thermostat-2', path: [[-123, 168, -69], [-123, 176, -56], [-126, 181, -50]] },
  { flow: 'coolant', gate: 'thermostat-2', through: /^thermostat-2/, path: [...blockWater, [206, two.y, two.z + 8]] },
]

const pumpY = -122
const oil: Run[] = [
  // Pickup, pump and filter
  { flow: 'oil', through: /^oil-pump/, path: [[-99, -165, 30], [-99, -152, 30], [-102, -147, 29], [-113, -138, 26], [-126, -128, 20], [-140, pumpY, 12], [-153, pumpY, 12], [-166, pumpY + 4, 14], [-172, pumpY - 14, 6], [-172, pumpY - 12, -12], [-172, pumpY + 8, -16]] },
  { flow: 'oil', unseen: true, path: [[-172, pumpY + 8, -16], [-172, -80, -30], [-172, -36, 40], [-178, 30, 78], [-190, 100, 90], [-206, 150, 100], [-222, 196, 118], [-228, 214, 150]] },
  { flow: 'oil', path: [[-228, 214, 150], [-228, 240, 162], [-228, 270, 174]], through: /^oil-filter$|^timing-cover$/ },
  { flow: 'oil', unseen: true, path: [[-228, 260, 146], [-228, 210, 125], [-214, 160, 106], [-196, 110, 92], [-182, 56, 70], [-120, 52, 66], [0, 52, 66], [164, 52, 66]] },
  ...L.mainX.map((x): Run => ({ flow: 'oil', unseen: true, path: [[x, 52, 66], [x, 40, 40], [x, 27, 14]] })),
  ...bores.map(({ x }): Run => ({ flow: 'oil', unseen: true, path: [[x - 41, 27, 8], [x - 20, 20, 0], [x, 43, 0]] })),
  { flow: 'oil', unseen: true, path: [[164, 52, 66], [170, 160, 62], [172, 300, 50], [150, 336, 50], [0, 340, 50], [-180, 344, 50], [-214, 344, 20], [-214, 344, -40]] },
  { flow: 'oil', unseen: true, path: [[-180, 344, 50], [-150, 340, 0], [-100, 344, -50], [0, 344, -50], [160, 344, -50]] },
  // Back to the sump
  ...drainX.map((x): Run => ({ flow: 'oil', path: [[x, 277, drainZ - 2], [x, 268, drainZ], [x, 180, drainZ], [x, 110, drainZ], [x + 12, 84, drainZ], [x + 13.5, 62, drainZ], [x + 15, 40, 71], [x + 18, 10, 75], [x + 18, -60, 74], [x + 12, x > 0 ? -104 : -150, 56]] })),
]

export const runs: readonly Run[] = [...air, ...fuel, ...oil, ...coolant, ...exhaust]

/** How far something is open right now. */
export function opening(gate: string, view: EngineView): number {
  const [kind, number] = gate.split(/-(?=\d$)/)
  const lift = (v: ValveSide, c: number, early: number) => valveLift(view.angle + early - firingAngle(c, L.firingOrder) - 360 - v.peak, v.drive) / v.drive.maxLift
  const own = (c: number) => (((view.angle - firingAngle(c, L.firingOrder)) % 720) + 720) % 720
  if (kind === 'intake') return lift(top.intake, Number(number), view.state.advance * 2)
  if (gate === 'exhaust') return Math.max(...L.cylinders.map((c) => lift(top.exhaust, c, 0)))
  if (kind === 'exhaust') return lift(top.exhaust, Number(number), 0)
  if (gate === 'throttle') return view.drive.turning ? Math.max(0.12, view.drive.load) : 0
  if (gate === 'egr') return view.drive.firing && view.drive.rpm < 3200 ? lift(top.exhaust, 4, 0) * 0.5 : 0
  if (kind === 'inject') return own(Number(number)) > 418 && own(Number(number)) < 462 ? 1 : 0
  if (kind === 'thermostat') return view.state.thermostats[Number(number) - 1] ?? 0
  // Two strokes of the fuel pump for each turn of the camshaft
  const stroke = Math.sin(((view.angle + view.state.advance * 2) / 360) * Math.PI * 2 * 1)
  return gate === 'pump-out' ? Math.max(0, stroke) : Math.max(0, -stroke)
}
