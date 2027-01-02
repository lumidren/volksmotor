import type { BufferGeometry } from 'three'
import { box, circle, blend, trace, type Point } from '../../../core/geometry/outline'
import { extrude, moved, revolve, rod } from '../../../core/geometry/solid'
import { coreBuilders } from '../../fours/core'
import { layout as L, ports as P } from './layout'
import { bearings, camDrive, frameBolts, frameTop, journal, pumpCam, sump, sumpBolts, wide, X } from './places'

const intakeScrews = L.cylinders.flatMap((c): [number, number, number][] => [[L.cylinderX(c) - 33, 76, 3.05], [L.cylinderX(c) + 33, 76, 3.05]])
const exhaustScrews = [-1, 1].flatMap((k): [number, number, number][] => [[k * 176, 44, 4.05], [k * 88, 70, 4.05], [k * 88, 14, 4.05]]).concat([[0, 70, 4.05], [0, 14, 4.05]])
const shaft = (side: 'intake' | 'exhaust') => ({
  core: 11, journal, bearings: bearings[side],
  ...(side === 'intake'
    ? { from: -184, to: 183, pump: pumpCam, ends: [] as BufferGeometry[], bore: [{ radius: 5.1, from: 150, to: 190 }] }
    : { from: -184, to: 183, ends: [revolve([[0, -183], [12.5, -183], [12.5, X.belt + 13], [11, X.belt + 12], [11, X.belt - 8], [5.1, X.belt - 8], [5.1, -200], [0, -197]], 'x', { segments: 48, finish: 1 })] }),
})
/** Table over the inlet camshaft that carries the high-pressure pump. It stands on the edge of the frame. */
const pumpSeat = () => {
  const plan = [130, 200, 20, 110] as const
  const y = L.camY
  return [
    extrude(trace(blend(5, box(141, 187, 33, 95, 7), circle(164, L.camZ, 24)), plan), 'y', y + 28, y + 40, { chamferEnd: 1, finish: (p, n) => (n.y > 0.8 && p.y > y + 39 ? 1 : 0) }),
    extrude(trace(box(141, 187, 86, 95, 3), plan), 'y', y + 0.03, y + 29),
  ]
}
const last = L.mainX[0]! - L.mainHalf

export const builders = {
  ...coreBuilders(L, P, {
    block: {
      front: X.blockFront, rear: X.blockRear, sump, wide, wall: L.dim('block-wall'), frontHole: 38, sumpBolts,
      frontBolts: [[-62, 200], [64, 200], [-70, 120], [-100, 30], [100, 30], [-100, -30], [100, -30]] as Point[],
      bellBolts: [[-68, 196], [-114, 158], [-139, 92], [-136, 8], [-112, -44], [68, 196], [114, 158], [139, 92], [136, 8], [112, -44]] as Point[],
      frontPins: [[-16, 190, 4.05], [44, 180, 4.05]],
      pocket: { z: 58, y: 127, r: 30, depth: 17 },
      bosses: {
        intake: [[-150, 70, 112, 11], [-150, 4, 112, 11], [-96, 70, 112, 11], [-96, 4, 112, 11], [-52, 40, 12], [0, 132, 14, 11], [88, 138, 14, 11], [-44, -36, 8, 8.5], [148, 60, 16]],
        exhaust: [[-132, 96, 16], [-44, 120, 16], [44, 96, 16], [132, 60, 16], [-88, 20, 10], [0, 20, 10], [88, 20, 10], [-44, -36, 8, 8.5], [44, -36, 8, 8.5]],
      },
      pads: [
        // Oil filter housing with the cooler
        { s: 1, outline: blend(6, box(26, 124, 22, 104, 12), circle(34, 112, 9), circle(118, 14, 9)), bounds: [10, 140, 0, 125], to: 108, holes: [[52, 78, 7], [98, 78, 7], [75, 44, 9], [34, 112, 4.05], [118, 14, 4.05], [32, 30, 4.05], [118, 96, 4.05]] },
      ],
    },
    crank: {
      nose: [[0, last + 1], [L.mainRadius + 1, last + 1], [L.mainRadius + 1, last - 5], [24, last - 6], [24, -223], [20, -225], [20, -253], [7.1, -253], [7.1, -205], [0, -201]],
      flange: { to: X.flywheel, radius: 42, bolts: 6, circle: 30, thread: 10 },
    },
    head: {
      front: X.headFront, rear: X.headRear, bearings, journal, frameBolts,
      manifoldScrews: { intake: intakeScrews, exhaust: exhaustScrews },
      drive: { from: 181.5, to: 220.5, r: camDrive.room },
      coolantOut: [42, 0, 15],
      ends: [['exhaust', 'front', 21], ['exhaust', 'rear', 20]],
      tools: [],
    },
    frame: { split: frameTop, more: pumpSeat(), holes: [moved(rod('y', 14.03, L.camY + 8, L.camY + 50, 0, 2, 64), X.pumpCam, 0, L.camZ)] },
    shafts: { intake: shaft('intake'), exhaust: shaft('exhaust') },
  }),
} satisfies Record<string, () => BufferGeometry>

export type ShapeName = keyof typeof builders
export type Shapes = Record<ShapeName, BufferGeometry>
