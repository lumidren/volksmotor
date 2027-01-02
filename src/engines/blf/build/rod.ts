import { rodParts, shellPair } from '../../../core/parts/rod'
import { dim } from '../facts'
import { bigEndBore, layout as L } from './layout'

export const { rod: buildRod, cap: buildRodCap, bolts: buildRodBolts } = rodParts({
  length: L.rodLength, half: dim('rod-big-end-width') / 2, bore: bigEndBore, pinRadius: L.pinRadius, boltZ: 30.5, thread: 7, threadDepth: 21,
})
export const buildRodShells = () => shellPair(L.crankpinRadius + L.oilGap, bigEndBore - 0.02, 17)
export const buildMainShells = () => shellPair(L.mainRadius + L.oilGap, L.mainRadius + L.oilGap + L.shell - 0.02, 17)
