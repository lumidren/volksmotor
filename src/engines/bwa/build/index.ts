import { Assembly } from '../../../core/assembly'
import type { EngineModel } from '../../../core/model'
import { addCore } from '../../fours/assemble'
import { dim } from '../facts'
import { layout as L } from './layout'
import type { Shapes } from './shapes'

export function assemble(shapes: Shapes): EngineModel {
  const A = new Assembly()
  const core = addCore(A, L, shapes)
  const pose: EngineModel['pose'] = (degrees, state = {}) => core.move(degrees, state.advance ?? 0)
  pose(0)
  A.finish({ inner: /^(piston|pin-clips|ring|rod|crankshaft$|main-|head-bolts|(intake|exhaust)-(valve|retainer|spring|lifter|follower)|(inlet|exhaust)-camshaft$)/, solid: /^$/, glass: /^(main-cap-bolts|head-bolts)/ })
  return { root: A.root, parts: A.parts, props: [], pose, maxAdvance: dim('adjuster-range-cam') }
}
