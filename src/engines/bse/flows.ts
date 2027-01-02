import type { EngineView } from '../../core/engineView'
import type { Run } from '../../core/flows'
import { firingAngle } from '../../core/kinematics'
import { valveLift } from '../../core/valvetrain'
import { coolantPump as C, drainX, drainZ, gears as G, layout as L, oilWays, pickupPath, pumpOutlet, pumpRooms, top, valveX, type ValveSide } from './build/layout'
import {
  airDrop, airGallery, airHose, airPump, catalyst, collector, coolerHoses, exhaustRunner, exhaustX, flapShaft, frontPipe, fuelFeed, injectorAxis, intakeHose, intakeJoint, intakeX, longRunner,
  outletDuct, plenum, radiatorReturn, railAt, railDistance, shortWay, spigots, steelPipe,
} from './build/outerLayout'
import { portPath } from './build/routes'

type P = readonly [number, number, number]
const back = (path: readonly P[]): P[] => [...path].reverse()
const port = (v: ValveSide, x: number): P[] => portPath(v, x, 2).map((p) => p.toArray() as P)
const onInjector = (x: number, d: number): P => [x, injectorAxis.from.y + injectorAxis.direction.y * d, injectorAxis.from.z + injectorAxis.direction.z * d]

// ------------------------------------------------------------ air
const N = plenum
/** From the joint of the manifold down to the cylinder */
const intoCylinder = (x: number): P[] => [[x, intakeJoint.y, intakeJoint.z], ...back(port(top.intake, x))]
const air: Run[] = [
  { flow: 'air', gate: 'throttle', through: /^throttle-plate$/, path: [...back(intakeHose), [176, N.y, N.z], [140, N.y, N.z], [0, N.y, N.z], [-120, N.y, N.z]] },
  ...L.cylinders.flatMap((c, i): Run[] => {
    const x = intakeX[i]!
    const [inner, outer] = shortWay(x)
    const middle: P = [x, flapShaft.y, flapShaft.z]
    return [
      { flow: 'air', gate: `long-${c}`, through: /^intake-valve/, path: [...back(longRunner(x)), ...intoCylinder(x)] },
      { flow: 'air', gate: `short-${c}`, through: /^(intake-valve|change-over-flaps)/, path: [inner, middle, [x, outer[1] - 4, outer[2] - 2], ...intoCylinder(x)] },
    ]
  }),
  // Secondary air for the exhaust ports
  { flow: 'air', gate: 'secondary', through: /^air-(pump|valve)/, path: [[airPump.to, 176, 170], ...airHose.slice(1), [188, airGallery.y + 12, airGallery.z], ...[184, 172, 150, 60, -60, airGallery.from + 8].map((x): P => [x, airGallery.y, airGallery.z])] },
  ...exhaustX.map((x): Run => ({ flow: 'air', gate: 'secondary', path: airDrop(x) })),
]

// ------------------------------------------------------------ exhaust
const exhaust: Run[] = [
  ...L.cylinders.map((c, i): Run => ({ flow: 'exhaust', gate: `exhaust-${c}`, through: /^exhaust-valve/, path: [...port(top.exhaust, valveX(c, top.exhaust)), ...exhaustRunner(exhaustX[i]!, i).slice(2)] })),
  { flow: 'exhaust', gate: 'exhaust', through: /^catalyst-core$/, path: [[collector.x, collector.y - 4, collector.z], [collector.x, catalyst.core[1] + 10, collector.z], [collector.x, catalyst.core[0], collector.z], ...frontPipe] },
]

// ------------------------------------------------------------ fuel
const fuel: Run[] = [
  { flow: 'fuel', path: [...back(fuelFeed), [100, railAt.y, railAt.z], [intakeX[0]! + 4, railAt.y, railAt.z]] },
  ...L.cylinders.map((c, i): Run => ({ flow: 'fuel', gate: `inject-${c}`, through: /^injector/, path: [...[railDistance, 60, 30, 0, -18].map((d) => onInjector(intakeX[i]!, d)), ...back(port(top.intake, intakeX[i]!)).slice(4, 16)] })),
]

// ------------------------------------------------------------ coolant
/** Middle of the water jacket beside the cylinders, on the front (1) or the rear (-1), at one height. */
const ring = L.boreRadius + 10
const jacket = (side: 1 | -1, y: number): P[] =>
  Array.from({ length: 42 }, (_, i): P => {
    const x = -152 + (i * 304) / 41
    const from = Math.min(...L.cylinders.map((c) => Math.abs(x - L.cylinderX(c))))
    return [x, y, side * Math.sqrt(ring * ring - from * from)]
  })
const room: P = [C.thermostatX - 10, C.y, C.z]
/** Through the head from the cylinder at the pulley end, found by a search for open space in the model. The test checks it again. */
const headWater: P[] = [
  [-104, 236, 42], [-96, 236, 34], [-88, 236, 30], [-80, 244, 26], [-72, 252, 26], [-64, 256, 22], [-56, 256, 14], [-48, 256, 4], [-40, 256, -6], [-32, 256, -14], [-24, 252, -18], [-8, 252, -18], [8, 252, -18], [24, 252, -18],
  [32, 252, -14], [40, 256, -6], [46, 256, 4], [56, 256, 14], [64, 256, 18], [72, 256, 18], [80, 256, 10], [88, 256, 2], [96, 256, -6], [104, 256, -10], [124, 256, -10], [132, 256, 0], [140, 256, 10], [148, 256, 18], [160, 256, 18], [168, 256, 10], [176, 248, 2], [184, 246, 0],
]
const coolant: Run[] = [
  // Back along the steel pipe, through the pump and into the block
  { flow: 'coolant', path: [[213, 246, 28], ...back(steelPipe), [-112, 146, 90], room, [-150, C.y, C.z], [-163, C.y, C.z], [-172, C.y - 4, C.z - 6], [-176, C.y - 7, C.z - 18], [-176, C.y - 7, 30]], through: /^(coolant-pump|thermostat)/ },
  ...([1, -1] as const).map((side): Run => ({ flow: 'coolant', path: jacket(side, 165) })),
  // Up through the gasket, beside every cylinder
  ...L.cylinders.flatMap((c) => ([1, -1] as const).map((side): Run => {
    const x = L.cylinderX(c) + 27
    return { flow: 'coolant', path: [[x, 180, side * 41], [x, 205, side * 40], [x, 222, side * 40], [x, 234, side * 40]] }
  })),
  { flow: 'coolant', path: headWater },
  { flow: 'coolant', path: [[184, 246, 0], ...outletDuct.slice(1)], through: /^sensor-g62$/ },
  { flow: 'coolant', path: coolerHoses[0]!.path, through: /^oil-cooler$/ },
  { flow: 'coolant', path: coolerHoses[1]!.path, through: /^oil-cooler$/ },
  { flow: 'coolant', path: spigots.heater, through: /^sensor-g62$/ },
  // To the radiator and back
  { flow: 'coolant', gate: 'thermostat-1', path: spigots.radiator },
  { flow: 'coolant', gate: 'thermostat-1', through: /^thermostat/, path: [...back(radiatorReturn), [C.thermostatX, C.y, C.thermostatFace], [C.thermostatX, C.y, 100], room] },
]

// ------------------------------------------------------------ oil
const suction: P = [G.to + 4, pumpRooms.suction[1], pumpRooms.suction[0]]
const middle = (G.from + G.to) / 2
const pressure: P = [middle, pumpRooms.pressure[1], pumpRooms.pressure[0]]
const pickup = pickupPath.map(([a, b, c]): P => [G.to + 8.05 + a, pumpRooms.suction[1] + b, pumpRooms.suction[0] + c])
const mouth = pickup[pickup.length - 1]!
const out = pumpOutlet.map(([z, y]): P => [G.from + 1, Math.min(y, -37), z])
const [way, gallery] = [oilWays[0]!, oilWays[1]!]
const main = { y: 58, z: 70 }
const rail = { y: top.headTop - 14, z: 34 }
const oil: Run[] = [
  // Pickup, pump and filter
  { flow: 'oil', through: /^oil-pump/, path: [[mouth[0], mouth[1] - 24, mouth[2]], ...back(pickup), suction, [middle, suction[1], suction[2]], pressure, ...out.slice(1)] },
  { flow: 'oil', unseen: true, path: [out[out.length - 1]!, [-172, 20, 62], [-120, 64, 76], [0, 72, 84], [way[0], way[1], 92]] },
  { flow: 'oil', through: /^oil-(cooler|filter)/, path: [[way[0], way[1], 96], [46, 74, 114], [44, 69, 124], [43, 54, 126], [38, 40, 130], [30, 16, 134], [28, -12, 136], [44, -24, 142], [60, -18, 148], [60, 10, 148], [60, 50, 148], [60, 70, 147], [66, 76, 134], [74, 74, 116], [gallery[0], gallery[1], 96]] },
  // Along the block to the bearings
  { flow: 'oil', unseen: true, path: [[gallery[0], gallery[1], 92], [74, 62, 78], [60, main.y, main.z], [-60, main.y, main.z], [L.mainX[0]!, main.y, main.z]] },
  { flow: 'oil', unseen: true, path: [[74, 62, 78], [90, main.y, main.z], [L.mainX[4]!, main.y, main.z]] },
  ...L.mainX.map((x): Run => ({ flow: 'oil', unseen: true, path: [[x, main.y, main.z], [x, 42, 42], [x, 25, 12]] })),
  ...L.cylinders.map((c): Run => ({ flow: 'oil', unseen: true, path: [[L.cylinderX(c) - 42, 24, 8], [L.cylinderX(c) - 20, 20, 0], [L.cylinderX(c), 38, 0]] })),
  // Up to the supports of the valve gear and the camshaft
  { flow: 'oil', unseen: true, path: [[L.mainX[4]!, main.y, main.z], [180, 150, 66], [180, 260, 50], [176, rail.y, rail.z], [0, rail.y, rail.z], [-170, rail.y, rail.z]] },
  ...[-178, 0, 174].map((x): Run => ({ flow: 'oil', unseen: true, path: [[x, rail.y, rail.z], [x, top.camY - 12, 14], [x, top.camY - 8, top.camZ]] })),
  // Back to the sump
  ...drainX.map((x): Run => {
    // Out of the drain beside the bearing wall, and down the inside of the block
    const s = Math.sign(x) || 1
    return { flow: 'oil', path: [[x, 262, drainZ], [x, 240, drainZ], [x, 200, drainZ], [x, 120, drainZ], [x, 84, drainZ], [x + s * 5, 62, drainZ], [x + s * 16, 40, -70], [x + s * 20, 10, -72], [x + s * 20, -50, -72]] }
  }),
]

export const runs: readonly Run[] = [...air, ...fuel, ...oil, ...coolant, ...exhaust]

/** How far something is open right now. */
export function opening(gate: string, view: EngineView): number {
  const [kind, number] = gate.split(/-(?=\d$)/)
  const c = Number(number)
  const lift = (v: ValveSide, cylinder: number) => valveLift(view.angle - firingAngle(cylinder, L.firingOrder) - 360 - v.peak, v.drive) / v.drive.maxLift
  const { flaps, thermostats } = view.state
  if (kind === 'long') return lift(top.intake, c) * flaps
  if (kind === 'short') return lift(top.intake, c) * (1 - flaps)
  if (gate === 'exhaust') return Math.max(...L.cylinders.map((n) => lift(top.exhaust, n)))
  if (kind === 'exhaust') return lift(top.exhaust, c)
  if (gate === 'throttle') return view.drive.turning ? Math.max(0.12, view.drive.load) : 0
  // The pump only helps a cold engine
  if (gate === 'secondary') return view.drive.firing && (thermostats[0] ?? 0) < 0.5 ? 0.6 : 0
  if (kind === 'thermostat') return thermostats[0] ?? 0
  // The fuel waits in the port until the inlet valve opens
  const own = (((view.angle - firingAngle(c, L.firingOrder)) % 720) + 720) % 720
  return own > 290 && own < 360 ? 1 : 0
}
