import type { BufferGeometry } from 'three'
import { box, trace } from '../../../core/geometry/outline'
import { combine, extrude } from '../../../core/geometry/solid'
import { buildBlock } from './block'
import { buildCrankshaft } from './crankshaft'
import { buildCamshaft } from './camshafts'
import { buildCamCap, buildCamHousing, buildCamHousingBolts, buildN205 } from './camHousing'
import { buildHead, buildHeadBolts, buildHeadGasket } from './head'
import { floorY, top } from './layout'
import { buildMainCap, buildMainCapBolts } from './mainCaps'
import { buildCirclips, buildPin, buildPiston, buildRings } from './piston'
import { buildMainShells, buildRod, buildRodBolts, buildRodCap, buildRodShells } from './rod'
import {
  buildAdjusterBolt, buildAdjusterCover, buildAdjusterHousing, buildAdjusterRotor, buildCrankSprocket, buildExhaustSprocket, buildExhaustSprocketBolt,
  buildGuideRail, buildInnerLink, buildOuterLink, buildRailPins, buildTensioner, buildTensionRail,
} from './timing'
import { buildFinger, buildLifter, buildRetainer, buildSpring, buildValve } from './valvegear'

/** Two plain blocks that carry the engine until it has a sump to stand on. */
function buildStand(): BufferGeometry {
  const foot = extrude(trace(box(-12, 12, -112, 112, 3), [-20, 20, -120, 120]), 'y', floorY, -62.05, { chamferEnd: 1 })
  return combine([foot.clone().translate(-170, 0, 0), foot.clone().translate(170, 0, 0)])
}

/** Every different shape in the engine. Runs in the build step, not in the browser. */
export function buildShapes() {
  const [ringTop, ringSecond, ringOil] = buildRings() as [BufferGeometry, BufferGeometry, BufferGeometry]
  const n205 = buildN205()
  const tensioner = buildTensioner()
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
    head: buildHead(),
    headGasket: buildHeadGasket(),
    headBolts: buildHeadBolts(),
    camHousing: buildCamHousing(),
    camHousingBolts: buildCamHousingBolts(),
    camCap: buildCamCap(),
    n205Valve: n205.valve,
    n205Coil: n205.coil,
    intakeValve: buildValve(top.intake),
    exhaustValve: buildValve(top.exhaust),
    intakeSpring: buildSpring(top.intake),
    exhaustSpring: buildSpring(top.exhaust),
    intakeRetainer: buildRetainer(top.intake),
    exhaustRetainer: buildRetainer(top.exhaust),
    intakeFinger: buildFinger(top.intake),
    exhaustFinger: buildFinger(top.exhaust),
    intakeLifter: buildLifter(top.intake),
    exhaustLifter: buildLifter(top.exhaust),
    intakeCamshaft: buildCamshaft(top.intake),
    exhaustCamshaft: buildCamshaft(top.exhaust),
    innerLink: buildInnerLink(),
    outerLink: buildOuterLink(),
    crankSprocket: buildCrankSprocket(),
    exhaustSprocket: buildExhaustSprocket(),
    exhaustSprocketBolt: buildExhaustSprocketBolt(),
    adjusterHousing: buildAdjusterHousing(),
    adjusterCover: buildAdjusterCover(),
    adjusterRotor: buildAdjusterRotor(),
    adjusterBolt: buildAdjusterBolt(),
    tensionRail: buildTensionRail(),
    guideRail: buildGuideRail(),
    railPins: buildRailPins(),
    tensionerBody: tensioner.body,
    tensionerPiston: tensioner.piston,
    tensionerBolts: tensioner.bolts,
  }
}
export type Shapes = ReturnType<typeof buildShapes>
