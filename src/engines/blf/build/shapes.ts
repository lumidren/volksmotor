import type { BufferGeometry } from 'three'
import { box, trace } from '../../../core/geometry/outline'
import { combine, extrude } from '../../../core/geometry/solid'
import { buildBlock } from './block'
import { buildCrankshaft } from './crankshaft'
import { floorY } from './layout'
import { buildMainCap, buildMainCapBolts } from './mainCaps'
import { buildCirclips, buildPin, buildPiston, buildRings } from './piston'
import { buildMainShells, buildRod, buildRodBolts, buildRodCap, buildRodShells } from './rod'

/** Two plain blocks that carry the engine until it has a sump to stand on. */
function buildStand(): BufferGeometry {
  const foot = extrude(trace(box(-12, 12, -112, 112, 3), [-20, 20, -120, 120]), 'y', floorY, -62.05, { chamferEnd: 1 })
  return combine([foot.clone().translate(-170, 0, 0), foot.clone().translate(170, 0, 0)])
}

/** Every different shape in the engine. Runs in the build step, not in the browser. */
export function buildShapes() {
  const [ringTop, ringSecond, ringOil] = buildRings() as [BufferGeometry, BufferGeometry, BufferGeometry]
  return {
    block: buildBlock(),
    crankshaft: buildCrankshaft(),
    mainCap: buildMainCap(),
    mainCapBolts: buildMainCapBolts(),
    mainShells: buildMainShells(),
    rod: buildRod(),
    rodCap: buildRodCap(),
    rodBolts: buildRodBolts(),
    rodShells: buildRodShells(),
    piston: buildPiston(),
    pin: buildPin(),
    clips: buildCirclips(),
    ringTop,
    ringSecond,
    ringOil,
    stand: buildStand(),
  }
}
export type Shapes = ReturnType<typeof buildShapes>
