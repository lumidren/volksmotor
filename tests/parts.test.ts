import { expect, test } from 'vitest'
import { fact, facts } from '../src/engines/blf/facts'
import { families, faults } from '../src/engines/blf/parts'
import { sources } from '../src/engines/blf/sources'
import { loadModel } from './model'
import { testParts, tokens } from './shared/parts'

testParts(loadModel().parts.map((p) => p.id), { families, faults, sources, fact })

test('text from the training document says that it is about the BAG', () => {
  for (const f of families) {
    if (f.basis === 'bag') expect(f.sources, f.name).toContain('ssp296')
    // Facts for the BAG alone may only be quoted in a text that carries that label
    for (const t of tokens(f.how)) if (fact(t).documentedFor.join() === 'BAG') expect(f.basis, `${f.name} quotes ${t}`).toBe('bag')
  }
  expect(facts.filter((f) => f.sources.join() === 'ssp296' && f.trust === 'A').every((f) => f.documentedFor.join() === 'BAG')).toBe(true)
})
