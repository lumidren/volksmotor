import { expect, it } from 'vitest'
import { collisions, type Touching } from './checks/clearance'
import { vrBody, vrTouching } from './checks/vr6'

const touching: Touching = [...vrTouching]
it('R36: no two parts pass through each other at any crank angle', { timeout: 60000 }, () => {
  expect(collisions('r36', touching, vrBody, true).join('\n')).toBe('')
})
