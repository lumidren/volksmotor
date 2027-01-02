import { expect, test } from 'vitest'
import { removal } from '../src/engines/r36/removal'
import { vrSliding } from './checks/vr6'
import { blocked } from './checks/removal'

test('R36: a part that is free to go does not run into anything on its way off', { timeout: 30000 }, () => {
  expect(blocked('r36', removal, vrSliding).join('\n')).toBe('')
})
