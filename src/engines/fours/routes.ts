import type { Spot } from '../../core/geometry/pipe'
import type { Four } from './layout'
import type { Ports } from './ports'

/** Where the lines of the turbocharger meet the block, which differs between the engines. */
export interface TurboLines { oilFeed: readonly Spot[]; water: readonly Spot[]; airHose?: readonly Spot[] }
/** Middle lines of every duct and pipe around the head. The builders cut along them and the flows run along them. */
export function outerRoutes(L: Four, P: Ports, lines: TurboLines) {
  const spot = (s: 1 | -1, x: number, up: number, out: number): Spot => {
    const v = P.onFace(s, x, up, out)
    return [v.x, v.y, v.z]
  }
  const { intake, exhaust } = P.ports

  // ------------------------------------------------------------ air
  const plenum = { y: 268, z: 207, r: 34, from: -168, to: 152 }
  const runner = (b: number): Spot[] => [spot(1, b, intake.up, 26), spot(1, b, intake.up + 2, 44), [b, 311, 146], [b, 316, 172], [b, 303, 197], [b, 284, 204]]
  const flapAt = { out: 15, up: intake.up }
  /** Throttle under the plenum: it opens upwards */
  const throttle = { x: -22, z: 207, top: 229, r: 28 }
  /** Turbocharger: middle of the shaft, and the places of its wheels along it */
  const turbo = { y: 232, z: -178, turbine: 36, compressor: -42 }
  const T = turbo
  const airInlet: Spot[] = [[T.compressor - 26, T.y, T.z], [T.compressor - 40, T.y, T.z], [T.compressor - 54, T.y + 14, T.z - 3], [T.compressor - 58, T.y + 40, T.z - 11], [T.compressor - 58, T.y + 84, T.z - 24]]
  /** Hose from the air filter under the engine cover down to the compressor */
  const airHose: Spot[] = lines.airHose ? [...lines.airHose] : [[-100, T.y + 78, T.z - 22], [-102, 346, -211], [-112, 396, -198], [-118, 428, -158], [-118, 441, -116]]
  const chargeOut: Spot[] = [[T.compressor - 3.5, T.y, T.z - 36], [T.compressor - 3.5, T.y - 26, T.z - 37], [T.compressor - 4, T.y - 60, T.z - 36], [T.compressor - 14, T.y - 92, T.z - 32]]

  // ------------------------------------------------------------ exhaust gas
  /** Cylinders 1 and 4 share one channel into the turbine, 2 and 3 the other. They fire half a turn apart. */
  const exhaustRunner: Record<number, Spot[]> = {
    1: [spot(-1, -132, exhaust.up, 22), [-124, 285, -124], [-72, 303, -147], [0, 307, -159], [30, 291, -158], [42, 262, -156], [42, 240, -156]],
    2: [spot(-1, -44, exhaust.up, 22), [-36, 283, -116], [-2, 288, -129], [28, 276, -138], [42, 254, -138], [42, 240, -138]],
    3: [spot(-1, 44, exhaust.up, 22), [44, 281, -118], [42, 276, -132], [42, 254, -138], [42, 240, -138]],
    4: [spot(-1, 132, exhaust.up, 22), [126, 285, -124], [92, 302, -146], [56, 303, -158], [40, 286, -158], [42, 262, -156], [42, 240, -156]],
  }
  /** Scroll around a wheel, from where the channel enters to where it ends. */
  const scroll = (x: number | ((t: number) => number), radius: number, start: number, turn: number, steps = 30): Spot[] =>
    Array.from({ length: steps + 1 }, (_, i) => {
      const a = start + (turn * i) / steps
      return [typeof x === 'number' ? x : x(i / steps), T.y + radius * Math.sin(a), T.z + radius * Math.cos(a)]
    })
  /** Diverter valve N249 on the compressor housing */
  const n249At: [Spot, Spot] = [[T.compressor - 6, T.y - 34, T.z + 26], [T.compressor - 34, T.y - 66, T.z + 44]]
  const turbineScroll = scroll(T.turbine + 6, 31, 0.1, -5.6)
  const compressorScroll = scroll((t) => T.compressor - 3.5 + 10 * t, 36, -3.14, -5.5)
  const catalyst = { from: [102, 228, -179] as Spot, to: [176, 206, -182] as Spot, r: 50 }
  const downPipe: Spot[] = [[184, 203, -182.5], [202, 190, -184], [214, 160, -190], [218, 110, -200], [218, 30, -208]]
  const exhaustEnd = downPipe[4]!

  // ------------------------------------------------------------ oil and coolant of the turbocharger
  const turboOilIn: Spot[] = [[-2, T.y + 27, T.z], [-2, T.y + 36, T.z - 4], [6, T.y + 33, T.z - 30], [11, T.y + 8, T.z - 46], [10, T.y - 40, T.z - 40], ...lines.oilFeed]
  const turboOilOut: Spot[] = [[-2, T.y - 27, T.z], [-2, T.y - 60, T.z + 4], [-1, 120, -150], [0, 50, -129], [0, 20, -117]]
  const turboWaterIn: Spot[] = [...lines.water, [-2, 214, -134], [-2, T.y - 5, T.z + 39], [-2, T.y - 3, T.z + 28.5]]
  const turboWaterOut: Spot[] = [[-2, T.y - 3, T.z - 28.5], [-2, T.y - 2, T.z - 40], [-6, T.y + 8, T.z - 50], [-26, T.y + 46, T.z - 74], [-58, T.y + 74, T.z - 78]]

  // ------------------------------------------------------------ fuel
  const fuelPumpAt = { x: 170.5, z: L.camZ, base: L.camY + 40.05 }
  const injector = { tip: P.injectorAt(0, 0), out: P.injector.out, length: 112 }
  const alongInjector = (b: number, d: number): Spot => [b, injector.tip.y + injector.out.y * d, injector.tip.z + injector.out.z * d]
  const rail = { at: alongInjector(0, 125), from: -150, to: 152, r: 10.5 }
  const injectorSpot = alongInjector
  const pumpOut: [Spot, Spot] = [[fuelPumpAt.x, fuelPumpAt.base + 22, fuelPumpAt.z + 16], [fuelPumpAt.x, fuelPumpAt.base + 22, fuelPumpAt.z + 34]]
  const feed: [Spot, Spot] = [[fuelPumpAt.x, fuelPumpAt.base + 30, fuelPumpAt.z - 14], [fuelPumpAt.x, fuelPumpAt.base + 30, fuelPumpAt.z - 40]]
  const fuelLine: Spot[] = [[fuelPumpAt.x, fuelPumpAt.base + 22, fuelPumpAt.z + 33], [fuelPumpAt.x + 3, fuelPumpAt.base + 18, fuelPumpAt.z + 52], [fuelPumpAt.x + 12, fuelPumpAt.base - 24, fuelPumpAt.z + 78], [fuelPumpAt.x + 14, 330, 162], [fuelPumpAt.x + 11, 288, 158], [rail.to + 11.6, rail.at[1], rail.at[2]]]
  return { plenum, runner, flapAt, throttle, turbo, airInlet, airHose, chargeOut, exhaustRunner, scroll, n249At, turbineScroll, compressorScroll, catalyst, downPipe, exhaustEnd, turboOilIn, turboOilOut, turboWaterIn, turboWaterOut, fuelPumpAt, injector, rail, injectorSpot, pumpOut, feed, fuelLine }
}
export type Routes = ReturnType<typeof outerRoutes>
