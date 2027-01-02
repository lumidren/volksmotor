import { removal } from '../../src/engines/bse/removal'
import { loadModel } from './model'
import { testApart } from '../shared/apart'

testApart(loadModel(), removal, 500)
