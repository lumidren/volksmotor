import type { Spot } from '../../../core/geometry/pipe'
import { layout as L, ports as P } from './layout'

/** Middle lines of every duct and pipe. The builders cut along them and the flows run along them. */
const spot = (s: 1 | -1, x: number, up: number, out: number): Spot => {
  const v = P.onFace(s, x, up, out)
  return [v.x, v.y, v.z]
}
const { intake, exhaust } = P.ports

// ------------------------------------------------------------ air
export const plenum = { y: 268, z: 207, r: 34, from: -168, to: 152 }
export const runner = (b: number): Spot[] => [spot(1, b, intake.up, 26), spot(1, b, intake.up + 2, 44), [b, 311, 146], [b, 316, 172], [b, 303, 197], [b, 284, 204]]
export const flapAt = { out: 15, up: intake.up }
/** Throttle under the plenum: it opens upwards */
export const throttle = { x: -22, z: 207, top: 229, r: 28 }
/** Turbocharger: middle of the shaft, and the places of its wheels along it */
export const turbo = { y: 232, z: -178, turbine: 36, compressor: -42 }
const T = turbo
export const airInlet: Spot[] = [[T.compressor - 26, T.y, T.z], [T.compressor - 40, T.y, T.z], [T.compressor - 54, T.y + 14, T.z], [T.compressor - 58, T.y + 40, T.z], [T.compressor - 58, T.y + 84, T.z]]
/** Hose from the air filter under the engine cover down to the compressor */
export const airHose: Spot[] = [[-100, T.y + 78, T.z], [-102, 350, -177], [-112, 410, -165], [-118, 446, -140], [-118, 462, -112]]
export const chargeOut: Spot[] = [[T.compressor, T.y, T.z - 36], [T.compressor, T.y - 26, T.z - 37], [T.compressor - 4, T.y - 60, T.z - 36], [T.compressor - 14, T.y - 92, T.z - 32]]

// ------------------------------------------------------------ exhaust gas
/** Cylinders 1 and 4 share one channel into the turbine, 2 and 3 the other. They fire half a turn apart. */
export const exhaustRunner: Record<number, Spot[]> = {
  1: [spot(-1, -132, exhaust.up, 22), [-124, 285, -124], [-72, 303, -147], [0, 307, -159], [30, 291, -158], [36, 262, -156], [36, 240, -156]],
  2: [spot(-1, -44, exhaust.up, 22), [-36, 283, -116], [-2, 288, -129], [28, 276, -138], [36, 254, -138], [36, 240, -138]],
  3: [spot(-1, 44, exhaust.up, 22), [44, 281, -118], [42, 276, -132], [36, 254, -138], [36, 240, -138]],
  4: [spot(-1, 132, exhaust.up, 22), [126, 285, -124], [92, 302, -146], [56, 303, -158], [40, 286, -158], [36, 262, -156], [36, 240, -156]],
}
/** Scroll around a wheel, from where the channel enters to where it ends. */
export const scroll = (x: number, radius: number, start: number, turn: number, steps = 30): Spot[] =>
  Array.from({ length: steps + 1 }, (_, i) => {
    const a = start + (turn * i) / steps
    return [x, T.y + radius * Math.sin(a), T.z + radius * Math.cos(a)]
  })
/** Diverter valve N249 on the compressor housing */
export const n249At: [Spot, Spot] = [[T.compressor - 6, T.y - 34, T.z + 26], [T.compressor - 34, T.y - 66, T.z + 44]]
export const turbineScroll = scroll(T.turbine, 31, 0.1, -5.6)
export const compressorScroll = scroll(T.compressor, 36, -3.14, -5.5)
export const catalyst = { from: [84, 230, -178] as Spot, to: [158, 206, -182] as Spot, r: 50 }
export const downPipe: Spot[] = [[166, 203, -182.5], [184, 190, -184], [196, 160, -190], [200, 110, -200], [200, 30, -208]]
export const exhaustEnd = downPipe[4]!

// ------------------------------------------------------------ oil and coolant of the turbocharger
export const turboOilIn: Spot[] = [[2, T.y + 27, T.z], [2, T.y + 36, T.z - 4], [3, T.y + 32, T.z - 34], [5, T.y - 20, T.z - 46], [12, 130, -190], [36, 102, -128], [44, 96, -96]]
export const turboOilOut: Spot[] = [[2, T.y - 27, T.z], [2, T.y - 60, T.z + 4], [2, 120, -150], [0, 50, -126], [0, 20, -112]]
export const turboWaterIn: Spot[] = [[-44, 120, -84], [-38, 136, -102], [-14, 180, -122], [-3, 214, -142], [-3, T.y - 6, T.z + 27]]
export const turboWaterOut: Spot[] = [[-5, T.y, T.z - 27], [-7, T.y + 12, T.z - 52], [-26, T.y + 46, T.z - 74], [-58, T.y + 74, T.z - 78]]

// ------------------------------------------------------------ fuel
export const fuelPumpAt = { x: 164, z: L.camZ, base: L.camY + 40.05 }
export const injector = { tip: P.injectorAt(0, 0), out: P.injector.out, length: 112 }
const alongInjector = (b: number, d: number): Spot => [b, injector.tip.y + injector.out.y * d, injector.tip.z + injector.out.z * d]
export const rail = { at: alongInjector(0, 125), from: -150, to: 152, r: 10.5 }
export const injectorSpot = alongInjector
export const pumpOut: [Spot, Spot] = [[fuelPumpAt.x, fuelPumpAt.base + 22, fuelPumpAt.z + 16], [fuelPumpAt.x, fuelPumpAt.base + 22, fuelPumpAt.z + 34]]
export const feed: [Spot, Spot] = [[fuelPumpAt.x, fuelPumpAt.base + 30, fuelPumpAt.z - 14], [fuelPumpAt.x, fuelPumpAt.base + 30, fuelPumpAt.z - 40]]
export const fuelLine: Spot[] = [[fuelPumpAt.x, fuelPumpAt.base + 22, fuelPumpAt.z + 33], [fuelPumpAt.x + 3, fuelPumpAt.base + 18, fuelPumpAt.z + 52], [fuelPumpAt.x + 12, fuelPumpAt.base - 24, fuelPumpAt.z + 78], [fuelPumpAt.x + 14, 330, 152], [fuelPumpAt.x + 12, 285, rail.at[2] + 2], [rail.to + 10, rail.at[1], rail.at[2]]]
