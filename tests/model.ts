import { assemble } from '../src/engines/blf/build'
import { modelsOf } from './load'

export const { loadModel, loadShapes, loadExactModel } = modelsOf('blf', assemble)
