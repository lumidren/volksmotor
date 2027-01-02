import { Matrix4, Vector3 } from 'three'
import type { Point } from '../../../core/geometry/outline'
import type { Spot } from '../../../core/geometry/pipe'
import { phase } from '../../fours/phase'
import { vrAirways } from '../../vr6/air'
import { vrChains } from '../../vr6/places'
import { dim } from '../facts'
import { layout as L, ports as P } from './layout'

/** Shaft of the fuel pump, as [z, y]. The cam chain turns it from outside. */
export const pumpShaft: Point = [48, 307]
export const chains = vrChains(L, { at: pumpShaft, teeth: dim('pump-teeth') })
export const airways = vrAirways(L, P, 14)
export const controlValves: [Point, Point] = [[-1, 363], [-22, 328]]
/** All screws stand above the ports, because one fuel rail lies close below them */
export const intakeScrews = L.boltX.slice(1, 6).map((x): [number, number, number] => [x, 57, 3.05]).concat([[-199, 45, 3.05], [199, 45, 3.05]])
export const exhaustScrews = L.boltX.slice(1, 6).filter((x) => x !== 0).flatMap((x): [number, number, number][] => [[x, 53, 4.12], [x, 20, 4.12]]).concat([[-193, 40, 4.12], [193, 40, 4.12], [-9, 53, 4.12], [9, 20, 4.12]])
export const filter = { x: 60, z: 158, low: 20, top: 128, pad: 112.05, cooler: [-14, 88] as [number, number], screws: [[-46, 124], [-46, 40], [26, 30], [30, 140]] as Point[], switchY: 112 }
export const knock = { x: -98, y: 158, face: 108 }

// ------------------------------------------------------------ oil pump in the block, on the shaft between the chains
export const shaftAt: Point = [-126, 153]
export const rotors = { lobes: 6, pitch: 20.5, arc: 6, offset: 2.05, outer: 27, ring: 33, from: 190, to: 212 }
export const pressureValve = { x: 200, y: 113, from: -128, to: -168 }
export const pickupAt: Spot = [140, -166, -40]
export const suction: Spot[] = [[190, -50, -84], [190, -64, -84], [190, -73, -84], [189.6, -84, -82.5], [183, -110, -69], [158, -140, -48], [pickupAt[0], pickupAt[1] - 1, pickupAt[2]]]

// ------------------------------------------------------------ high-pressure pump
/** The pump stands on the front side of the head and leans up a little. Its outlet points along the engine to the rails. In its own room the cam is at 0 and the pump above it. */
export const pumpCam = { x: 0, half: 7, base: 14, lift: dim('fuel-pump-stroke'), lobes: dim('fuel-pump-lobes') }
const lean = (68 * Math.PI) / 180
export const pumpX = 208
export const pumpBase = 104
export const pumpPlace = new Matrix4().makeTranslation(pumpX, pumpShaft[1], pumpShaft[0]).multiply(new Matrix4().makeRotationX(lean)).multiply(new Matrix4().makeRotationY(-Math.PI / 2))
export const pumpLean = lean
/** Angle between the cam and the tappet, for a crank angle that keeps counting over many turns. The chain touches the wheel from outside, so it turns the other way round. */
const pumpStart = phase(chains.cams.path, chains.cams.count, chains.pitch, pumpShaft, chains.radius.pump, chains.pump!.teeth)
export const pumpWheelAt = (degrees: number) => pumpStart - ((degrees * Math.PI) / 180) * 0.5 * (chains.teeth.cam / chains.pump!.teeth)
export const pumpTurn = (degrees: number) => lean - pumpWheelAt(degrees)
export const fromPump = (x: number, y: number, z: number): Spot => new Vector3(x, y, z).applyMatrix4(pumpPlace).toArray() as unknown as Spot

// ------------------------------------------------------------ injectors. Both rows are fed from the intake side
const low = L.headBottom
const line = (z: number, y: number, degrees: number, rail: number) => {
  const a = (degrees * Math.PI) / 180
  const out = new Vector3(0, Math.sin(a), Math.cos(a))
  return { tip: new Vector3(0, low + y, z), out, rail, at: (x: number, d: number): Spot => [x, low + y + out.y * d, z + out.z * d] }
}
/** Cylinders 2, 4 and 6 from below the intake flange, cylinders 1, 3 and 5 from above it, past the near row */
export const injectors = { near: line(81, 4.6, 12, 67), far: line(-15, 6.5, 24, 196) }
export const injectorOf = (c: number) => (L.rowOf(c) > 0 ? injectors.near : injectors.far)
export const rails = {
  near: { from: -128, to: 180, r: 7, at: injectors.near.at(0, 67) },
  far: { from: -182, to: 116, r: 8, at: injectors.far.at(0, 196) },
}
/** High-pressure line from the pump to the upper rail, and the one that joins both rails round the first intake pipe */
export const pumpOut: [Spot, Spot] = [[0, pumpBase + 22, 16], [0, pumpBase + 22, 34]]
export const pumpFeed: [Spot, Spot] = [[0, pumpBase + 30, -14], [0, pumpBase + 30, -40]]
const o = fromPump(0, pumpBase + 22, 33)
export const pumpLine: Spot[] = [o, fromPump(0, pumpBase + 22, 46), [146, 336, 160], [rails.far.to + 8, rails.far.at[1], rails.far.at[2]], [rails.far.to - 4, rails.far.at[1], rails.far.at[2]]]
export const joinLine: Spot[] = [[rails.far.from + 4, rails.far.at[1], rails.far.at[2]], [rails.far.from - 12, rails.far.at[1], rails.far.at[2]], [-222, 314, 170], [-222, 278, 166], [-190, rails.near.at[1], rails.near.at[2] + 2], [-160, rails.near.at[1], rails.near.at[2]], [rails.near.from + 4, rails.near.at[1], rails.near.at[2]]]
