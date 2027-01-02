import { runs } from '../../src/engines/bse/flows'
import { testFlows } from '../shared/flows'
import { loadModel } from './model'

testFlows(loadModel(), runs)
