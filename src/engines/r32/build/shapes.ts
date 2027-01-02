import type { BufferGeometry } from 'three'
import { circle, type Point } from '../../../core/geometry/outline'
import { vrBuilders, type VrSpec } from '../../vr6/core'
import { bearingHalf, journal, sump, sumpBolts, wide, X } from '../../vr6/places'
import { layout as L, ports as P } from './layout'

const first = L.mainX[0]! - L.mainHalf
const last = L.mainX[6]! + L.mainHalf
const screws = { intake: L.cylinders.map((c): [number, number, number] => [L.cylinderX(c) + 32.5, 64, 3.05]), exhaust: L.cylinders.map((c): [number, number, number] => [L.cylinderX(c) + 32.5, 58, 4.05]) }
const spec: VrSpec = {
  block: { front: X.front, rear: X.rear, sump, wide, wall: L.dim('block-wall'), frontHole: 38, frontPins: [], rearPins: [], rearOpen: [circle(0, 0, 45)], bosses: { intake: [], exhaust: [] }, pads: [], sumpBolts, solids: [], tools: [] },
  crank: {
    nose: [[0, first + 1], [27, first + 1], [27, -240], [0, -240]], tail: [[0, last - 1], [32, last - 1], [32, 268], [0, 268]], bore: { radius: 8.1, to: -180 },
    flange: { from: 267, to: X.flywheel, radius: 42, bolts: 10, circle: 30, thread: 10 },
  },
  head: { front: X.front, rear: X.rear, manifoldScrews: screws, journal, bearingHalf, coverScrews: L.boltX.flatMap((x): Point[] => [[x + 20, -111], [x + 20, 111]]), rearOpen: [], solids: [], tools: [] },
  shafts: { intake: { from: -205, to: 226, more: [], bore: { radius: 5.1, from: 170, to: 240 } }, exhaust: { from: -205, to: 226, more: [], bore: { radius: 5.1, from: 170, to: 240 } } },
}
export const builders = { ...vrBuilders(L, P, spec) } satisfies Record<string, () => BufferGeometry>
export type Shapes = Record<keyof typeof builders, BufferGeometry>
