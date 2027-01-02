import type { BufferGeometry } from 'three'
import { rodParts, shellPair } from '../../core/parts/rod'
import type { BlockSpec } from './block'
import { ironBlock } from './block'
import type { CrankEnds } from './crankshaft'
import { crankParts } from './crankshaft'
import type { HeadSpec } from './head'
import { headParts } from './head'
import type { Four } from './layout'
import { pistonParts } from './piston'
import type { Ports } from './ports'
import { camshaft, valveParts, type ShaftSpec } from './valvetrain'
import type { Common } from './assemble'

/** Keeps the result of a builder that makes several shapes at once. */
export function once<T>(make: () => T): () => T {
  let made: T | undefined
  return () => (made ??= make())
}

export interface CoreSpec {
  block: BlockSpec
  crank: CrankEnds
  head: HeadSpec
  /** `split` is the height above the camshafts where a separate cover begins. Without it, frame and cover are one casting */
  frame: { more: readonly BufferGeometry[]; holes: readonly BufferGeometry[]; split?: number }
  shafts: Record<'intake' | 'exhaust', ShaftSpec>
}

/** Builders for the shapes that both 2.0 litre engines have. */
export function coreBuilders(L: Four, P: Ports, S: CoreSpec): Record<keyof Common, () => BufferGeometry> {
  const block = once(ironBlock(L, S.block))
  const crank = crankParts(L, S.crank)
  const rod = rodParts({ length: L.rodLength, half: 12.4, bore: L.bigEndBore, pinRadius: L.pinRadius, boltZ: 31.5, thread: 8, threadDepth: 21 })
  const piston = pistonParts(L)
  const rings = once(piston.rings)
  const head = headParts(L, P, S.head)
  const casting = once(head.head)
  const inlet = valveParts(L.intake)
  const exhaust = valveParts(L.exhaust)
  return {
    block: () => block().shell, blockInside: () => block().inside,
    crankshaft: crank.crankshaft, mainCap: crank.mainCap, mainCapBolts: crank.mainCapBolts,
    mainShells: () => shellPair(L.mainRadius + L.oilGap, L.mainBore - 0.02, 18),
    rod: rod.rod, rodCap: rod.cap, rodBolts: rod.bolts, rodShells: () => shellPair(L.crankpinRadius + L.oilGap, L.bigEndBore - 0.02, 18),
    piston: piston.piston, pin: piston.pin, clips: piston.clips, ringTop: () => rings()[0]!, ringSecond: () => rings()[1]!, ringOil: () => rings()[2]!,
    headGasket: head.gasket, head: () => casting().shell, headInside: () => casting().inside, headCylinder: head.cylinder, headBolts: head.bolts,
    camFrame: () => head.frame(S.frame.more, S.frame.holes, S.frame.split), camFrameBolts: () => head.frameBolts(S.frame.split),
    intakeValve: inlet.valve, intakeSpring: inlet.spring, intakeRetainer: inlet.retainer, intakeLifter: inlet.lifter, intakeFinger: inlet.finger,
    exhaustValve: exhaust.valve, exhaustSpring: exhaust.spring, exhaustRetainer: exhaust.retainer, exhaustLifter: exhaust.lifter, exhaustFinger: exhaust.finger,
    intakeCamshaft: () => camshaft(L, L.intake, S.shafts.intake), exhaustCamshaft: () => camshaft(L, L.exhaust, S.shafts.exhaust),
  }
}
