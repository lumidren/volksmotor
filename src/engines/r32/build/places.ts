import type { Point } from '../../../core/geometry/outline'
import { vrAirways } from '../../vr6/air'
import { X, vrChains } from '../../vr6/places'
import { layout as L, ports as P } from './layout'

export const chains = vrChains(L, null)
export const airways = vrAirways(L, P)
/** Control valves for the inlet and the exhaust adjuster, as [z, y] */
export const controlValves: [Point, Point] = [[-1, 363], [-22, 328]]
export const intakeScrews = L.boltX.slice(1, 6).flatMap((x): [number, number, number][] => [[x, 66, 3.05], [x, 24, 3.05]]).concat([[-194, 45, 3.05], [194, 45, 3.05]])
export const exhaustScrews = L.boltX.slice(1, 6).filter((x) => x !== 0).flatMap((x): [number, number, number][] => [[x, 53, 4.12], [x, 20, 4.12]]).concat([[-193, 40, 4.12], [193, 40, 4.12], [-9, 53, 4.12], [9, 20, 4.12]])
export const filter = { x: 60, z: 158, low: 20, top: 128, pad: 112.05, cooler: [-14, 88] as [number, number], screws: [[-46, 124], [-46, 40], [26, 30], [30, 140]] as Point[], switchY: 112 }
export const knock = { x: -98, y: 158, face: 108 }
export { X }
