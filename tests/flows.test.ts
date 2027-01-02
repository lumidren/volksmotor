import { runs } from '../src/engines/blf/flows'
import { loadModel } from './model'
import { testFlows } from './shared/flows'

testFlows(loadModel(), runs)
