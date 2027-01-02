import { assemble } from '../../src/cars/jetta5/scene/assemble'
import { modelsOf } from '../load'

export const { loadModel, loadShapes, loadExactModel } = modelsOf('jetta5', assemble)
