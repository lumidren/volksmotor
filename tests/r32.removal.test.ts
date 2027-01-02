import { expect, test } from 'vitest'
import { removal } from '../src/engines/r32/removal'
import { vrSliding } from './checks/vr6'
import { blocked } from './checks/removal'

test('R32: a part that is free to go does not run into anything on its way off', { timeout: 30000 }, () => {
  expect(blocked('r32', removal, vrSliding).join('\n')).toBe('')
})
