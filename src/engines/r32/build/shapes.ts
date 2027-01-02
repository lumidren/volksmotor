import type { BufferGeometry } from 'three'
import { blend, box, circle, overlap, trace, type Point } from '../../../core/geometry/outline'
import { bore } from '../../../core/geometry/pipe'
import { extrude, moved, rod } from '../../../core/geometry/solid'
import { vrAir } from '../../vr6/air'
import { vrChainEnd, lowCoverScrews, topCoverScrews } from '../../vr6/chainEnd'
import { vrCooling } from '../../vr6/cooling'
import { vrBuilders, type VrSpec } from '../../vr6/core'
import { cooler, dipFoot, vrDress } from '../../vr6/dress'
import { bracketScrews, bracketZ, filterModule, flangeScrews, pumpBranch, pumpDuct, pumpScrews, ribbed, vrFront } from '../../vr6/front'
import { vrOuterBuilders } from '../../vr6/outer'
import { bearingHalf, journal, sump, sumpBolts, wide, X } from '../../vr6/places'
import { coverScrewsOf, vrTop } from '../../vr6/top'
import { vrUnder } from '../../vr6/under'
import * as G from './fuel'
import { layout as L, ports as P } from './layout'
import * as O from './oil'
import { airways, chains, controlValves, exhaustScrews, filter, intakeScrews, knock } from './places'

const E = vrChainEnd(L, chains)
const F = vrFront(L)
const U = vrUnder({ from: 24, to: 190 })
const screws = { intake: intakeScrews, exhaust: exhaustScrews }
const A = vrAir(L, P, airways, screws)
const T = vrTop(L, P, E.coverOut)
const W = vrCooling(L)
const M = filterModule(filter)
const D = vrDress(L, { valves: controlValves, knock, coverOut: E.coverOut, filter })
const last = L.mainX[6]! + L.mainHalf
const along = (r: number, a: number, b: number, [z, y]: Point, finish = 1) => moved(rod('x', r, a, b, 0, finish, 96), 0, y, z)
const deckUp = topCoverScrews
const shaftHole = circle(...O.shaftAt, O.drive.r + 0.1)
const camHoles = [1, -1].map((s) => circle(s * L.camZ, L.camY, 17))

const spec: VrSpec = {
  block: {
    front: X.front, rear: X.rear, sump, wide, wall: L.dim('block-wall'), frontHole: 38, sumpBolts, lowThreads: O.pumpLegs,
    frontPins: [...flangeScrews, ...pumpScrews].map(([z, y]): [number, number, number] => [z, y, 3.05]),
    rearPins: [[...E.pins.cam, 4.05], [...E.pins.primary, 4.05], [...E.pins.camGuide[1]!, 3.05], ...E.pins.lowGuide.map(([z, y]): [number, number, number] => [z, y, 3.05]), ...E.pushes.tensioner.map(([z, y]): [number, number, number] => [z, y, 3.05])],
    rearOpen: [circle(0, 0, 45)], pocket: { z: ribbed.pump[0], y: ribbed.pump[1], r: 30, depth: 18 },
    bosses: { intake: [...bracketScrews.map(([x, y]): [number, number, number, number] => [x, y, bracketZ - 0.05, 11]), [knock.x, knock.y, knock.face, 11], ...cooler.screws.map(([x, y]): [number, number, number, number] => [x, y, cooler.face, 11]), [dipFoot[0], dipFoot[1], dipFoot[2] - 0.05, 11], [170, 120, 14]], exhaust: [[knock.x, knock.y, knock.face, 11], [-150, 60, 14], [-60, 40, 14], [40, 60, 14], [110, 40, 14]] },
    pads: [{ s: 1, outline: blend(6, box(-40, 62, 44, 128, 12), ...filter.screws.map((p) => circle(...p, 9))), bounds: [-70, 80, 10, 160], to: filter.pad - 0.05, holes: [[28, 102, 7], [-14, 104, 7], ...filter.screws.map(([x, y]) => [x, y, 4.05] as const)] }],
    solids: [
      ...E.rooms(sump, L.deck, lowCoverScrews, [circle(0, 0, 45), shaftHole]), ...O.driveSolids(),
      // Bearing of the intermediate shaft in the side of the block
      along(25, 152, X.rear, O.shaftAt, 0), extrude(trace(overlap(box(-126, -80, 138, 168, 4), () => -1), [-140, -60, 120, 190]), 'x', 152, X.rear - 1),
      // Inlet of the coolant pump
      moved(rod('z', 15, 80, 104, 0.8, 0, 40), W.inlet[0]![0], W.inlet[0]![1], 0), moved(rod('z', 11.3, 100, 118, 0.8, 0.5, 40), W.inlet[0]![0], W.inlet[0]![1], 0),
    ],
    tools: [
      ...E.coverThreads(lowCoverScrews), along(O.drive.r + 0.05, 156, X.rear + 10, O.shaftAt), ...O.driveTools(), bore(pumpDuct, 7, 4, 26), bore(pumpBranch, 6, 3, 24), bore([[-213, 178, 84], [-213, 178, 130]], 9, 3, 28),
      moved(rod('z', 5.1, 60, 130, 0, 1, 32), 208.7, 0, 0), moved(rod('z', 12, 103.9, 130, 0, 1, 40), 208.7, 0, 0),
      // Room for the oil pump, whose upper side stands between the last bearing and the chains
      extrude(trace(box(186, 230, -96, 0, 4), [170, 250, -110, 20]), 'y', -80, -48),
    ],
  },
  crank: {
    nose: F.nose, tail: [[0, last - 1], [32, last - 1], [32, 229], [29.02, 229], [29.02, 240], [32, 254], [42, 256], [42, 273], [0, 273]], bore: { radius: 8.1, to: -184 }, more: [E.crankWheel()],
    flange: { from: 272, to: X.flywheel, radius: 42, bolts: 10, circle: 30, thread: 10 },
  },
  head: {
    front: X.front, rear: X.rear, manifoldScrews: screws, journal, bearingHalf, coverScrews: coverScrewsOf(L), rearOpen: [],
    injector: (s) => ({ hole: G.injectorHole(), boss: (void s, G.injectorBoss()) }),
    solids: [...E.rooms(L.deck + 1, L.camY, deckUp, camHoles), moved(rod('z', 14.8, -150, -119, 0.6, (p, n) => (n.z < -0.8 && p.z < -149 ? 1 : 0), 44), X.cams, E.pushes.cam, 0)],
    tools: [
      ...E.coverThreads(deckUp), ...E.controlScrews.map((p) => along(3.05, X.rear - 12, X.rear + 4, p)), along(3.05, X.rear - 6, X.rear + 4, E.pins.camGuide[0]!), ...[1, -1].map((s) => along(16.9, X.rear - 12, X.rear + 4, [s * L.camZ, L.camY])),
      moved(rod('z', 10.95, -180, -90, 0, 1, 44), X.cams, E.pushes.cam, 0), moved(rod('z', 14.2, -190, -150, 0, 1, 44), X.cams, E.pushes.cam, 0),
      along(13, X.front - 5, X.front + 22, [W.at.z, W.at.y], 0), ...W.screws.map((p) => along(3.05, X.front - 4, X.front + 9, p)), along(4.05, X.front - 4, X.front + 9, ribbed.pivot),
    ],
  },
  shafts: { intake: { from: -205, to: 230, more: [], bore: { radius: 5.1, from: 190, to: 240 } }, exhaust: { from: -205, to: 230, more: [], bore: { radius: 5.1, from: 190, to: 240 } } },
}
/** The baffle plate ends where the oil pump and its pipe begin */
const baffleHoles: Point[][] = [[[104, -94], [240, -94], [240, 94], [104, 94]]]

export const builders = {
  ...vrBuilders(L, P, spec), ...vrOuterBuilders({ E, F, U, A, T, W, M, D, valves: controlValves, knock, baffleHoles }),
  intermediateShaft: O.intermediateShaft, shaftGear: O.shaftGear, pumpDriveShaft: O.pumpDriveShaft, driveCover: O.driveCover, oilPumpBody: O.pumpBody, oilPumpLid: O.pumpLid, oilPumpLidScrews: O.lidScrews, pumpGearOne: O.pumpGearOne, pumpGearTwo: O.pumpGearTwo,
  oilPumpScrews: O.pumpScrews, pickup: O.pickup, injector: G.injector, fuelRail: G.railBody, bleedValve: G.bleedValve,
} satisfies Record<string, () => BufferGeometry>
export type Shapes = Record<keyof typeof builders, BufferGeometry>
