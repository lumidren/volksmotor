import { expect, test } from 'vitest'
import { fact } from '../../src/engines/bse/facts'
import { families, faults } from '../../src/engines/bse/parts'
import { partIds } from '../../src/engines/bse/partIds'
import { sources } from '../../src/engines/bse/sources'
import { testParts } from '../shared/parts'
import { loadModel } from './model'

const ids = loadModel().parts.map((p) => p.id)
testParts(ids, { families, faults, sources, fact })

test('the part list of the page is the one of the model', () => {
  expect([...partIds].sort()).toEqual([...ids].sort())
})
test('parts that only the BSE has say so', () => {
  for (const f of families) if (f.ids.some((id) => /^air-(pump|hose|valve)/.test(id))) expect(f.what, f.name).toContain('Only the BSE')
})
