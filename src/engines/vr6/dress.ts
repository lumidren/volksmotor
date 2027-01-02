import { Matrix4 } from 'three'
import { bolt } from '../../core/geometry/bolt'
import type { Point } from '../../core/geometry/outline'
import type { Spot } from '../../core/geometry/pipe'
import { combine, moved, set } from '../../core/geometry/solid'
import { cable, compressor, conduit, connector, dipstick, holder } from '../../core/parts/dress'
import type { Vr } from './layout'
import { X } from './places'

/** Compressor of the air conditioning, low on the front side. Its place is an estimate. */
export const cooler = { at: [186, -54] as Point, radius: 54, screws: [[-219, 10], [-100, 10]] as Point[], face: 114 }
/** Where the tube of the dipstick goes into the block */
export const dipFoot: Spot = [122, 60, 114.05]

/** What lies around both VR6 engines: cables, dipstick and the compressor. The ways of the cables are estimates. */
export function vrDress(L: Vr, at: { valves: readonly [Point, Point]; knock: { x: number; y: number; face: number }; coverOut: number; filter: { x: number; switchY: number; z: number } }) {
  const [cz, cy] = cooler.at
  const made = compressor({ from: -238, to: -74, r: 54, ears: cooler.screws.map(([x, y]): Point => [x, y - cy]), earFrom: cooler.face + 0.05 - cz, earTo: 40, pulley: { radius: cooler.radius, x: X.pulley, half: X.pulleyHalf } })
  const compressorBolts = () => set(cooler.screws.map(([x, y]) => moved(bolt({ thread: 8, length: cz + 40 - cooler.face + 14, head: 13, headHeight: 7, flange: 17 }).applyMatrix4(new Matrix4().makeRotationX(-Math.PI / 2)), x, y, cz + 40.05)))
  const top = L.camY + 92
  const dip = dipstick([dipFoot, [122, 60, 119], [122, 60, 124], [122, 62, 132], [122, 76, 148], [121, 110, 176], [118, 190, 236], [116, 280, 267], [115, 380, 274], [115, top - 20, 268], [115, top, 264]], 0.35)
  const y = L.camY + 64.5
  /** Height of the long cables: between the cover and the rear chamber of the manifold */
  const low = L.camY + 61.4
  const back = at.coverOut + 18
  /** Cables along the coils, down the gearbox end to the senders and control valves, and on to the speed sender */
  const rearLoom = () => combine([
    conduit([[-170, low, -56], [-100, low, -56], [0, low, -56], [110, low, -56], [170, low, -55], [196, low, -33], [225, low, -26], [262, low, -14], [286, low - 2, -8], [back + 2, low - 22, -14], [back + 6, y - 70, -42], [back + 2, 312, -64], [back + 1, 288, -52], [back, 280, -20], [back, 279, 40], [back - 1, 275, 92], [back - 4, 250, 138], [286, 200, 164], [262, 140, 168], [232, 80, 146]], 5.4),
    ...L.cylinders.flatMap((c) => {
      const x = L.cylinderX(c)
      return L.rowOf(c) > 0
        ? [connector([x, y, -33], [x, y, -80]), cable([[x, y + 2, -50], [x + 3, low + 1, -55]], 3)]
        : [connector([x, y, 33], [x, y + 4, 80]), cable([[x, y + 2, 50], [x + 8, y + 5, 62], [x + 24, y + 4, 56], [x + 32.5, y + 1, 30], [x + 32.5, y, -20], [x + 36, low + 1, -54]], 2.8)]
    }),
    ...[1, -1].flatMap((s) => [connector([at.coverOut + 9, L.camY - 48.5, s * (L.camZ + 22)], [at.coverOut + 9, 200, s * (L.camZ + 22)], 15, 11), cable([[at.coverOut + 9, L.camY - 66, s * (L.camZ + 22)], [back - 3, L.camY - 84, s * (L.camZ + 17)], [back, s > 0 ? 278 : 300, s * (L.camZ + (s > 0 ? 14 : 0))]], 2.6)]),
    ...at.valves.flatMap(([z, h]) => [connector([at.coverOut + 11, h - 25.3, z], [at.coverOut + 11, h - 90, z], 14, 11), cable([[at.coverOut + 11, h - 43, z], [back - 2, Math.min(h - 54, 290), z + 3], [back, 281, z + 6]], 2.6)]),
    connector([208.7, 23.4, 113.5], [208.7, 90, 113.5], 14, 11), cable([[208.7, 42, 113.5], [214, 60, 126], [228, 74, 142], [236, 88, 150]], 3),
    ...[-132, -2, 128].map((x) => holder([x, low + 0.4, -56], 'x', 5.4)), holder([back, 279.6, 20], 'z', 5.9),
  ])
  const k = at.knock
  /** Cables along the front, from the oil pressure switch and the knock sensor to the alternator */
  const frontLoom = () => combine([
    conduit([[196, 190, 156], [150, 192, 160], [70, 190, 166], [0, 188, 168], [-60, 184, 168], [-90, 172, 178], [-100, 152, 186], [-106, 134, 188]], 5.2),
    cable([[-104, 136, 188], [-110, 127, 188], [-114.5, 126, 188]], 3.6),
    connector([at.filter.x, at.filter.switchY, at.filter.z + 87.5], [at.filter.x, at.filter.switchY, 400], 13, 10), cable([[at.filter.x, at.filter.switchY, 264], [at.filter.x - 2, at.filter.switchY + 16, 272], [at.filter.x - 4, 154, 250], [at.filter.x - 8, 182, 200], [at.filter.x - 14, 190, 168]], 2.7),
    connector([k.x, k.y - 32.4, k.face + 8.4], [k.x, 20, k.face + 12], 15, 11), cable([[k.x, k.y - 50, k.face + 9], [k.x + 10, k.y - 58, k.face + 18], [k.x + 24, k.y - 36, k.face + 32], [k.x + 34, k.y + 4, k.face + 48], [k.x + 36, k.y + 24, k.face + 60]], 2.7),
    ...[130, 20].map((x) => holder([x, x > 100 ? 191.9 : 188.5, x > 100 ? 161.5 : 167.6], 'x', 5.7)),
  ])
  return { compressorBody: made.body, compressorClutch: made.clutch, compressorBolts, dipstickTube: dip.guide, dipstick: dip.stick, rearLoom, frontLoom }
}
