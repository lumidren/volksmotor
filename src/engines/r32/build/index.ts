import { Assembly } from '../../../core/assembly'
import type { EngineModel } from '../../../core/model'
import { addVrCore } from '../../vr6/core'
import { dim } from '../facts'
import { layout as L } from './layout'
import type { Shapes } from './shapes'

export function assemble(shapes: Shapes): EngineModel {
  const A = new Assembly()
  const { move } = addVrCore(A, L, shapes)
  const pose: EngineModel['pose'] = (degrees, state = {}) => move(degrees, state.advance ?? 0)
  pose(0)
  A.finish({ inner: /^$/, solid: /^$/, glass: /^$/ })
  return { root: A.root, parts: A.parts, props: [], pose, maxAdvance: dim('adjuster-range-cam') }
}
