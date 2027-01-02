import { assemble } from '../../src/engines/bse/build'
import { modelsOf } from '../load'

export const { loadModel, loadShapes, loadExactModel } = modelsOf('bse', assemble)
