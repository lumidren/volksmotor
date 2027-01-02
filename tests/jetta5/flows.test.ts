import { Vector3 } from 'three'
import { expect, test } from 'vitest'
import { feedEnd } from '../../src/cars/jetta5/build/layout'
import { runs } from '../../src/cars/jetta5/scene/flows'
import { runs as engineRuns } from '../../src/engines/bse/flows'
import { testFlows } from '../shared/flows'
import { loadModel } from './model'

testFlows(loadModel(), runs)

test('the fuel line of the car ends where the fuel line of the engine begins', () => {
  const starts = engineRuns.filter((r) => r.flow === 'fuel').map((r) => new Vector3(...r.path[0]!).distanceTo(new Vector3(...feedEnd)))
  expect(Math.min(...starts)).toBeLessThan(12)
})
