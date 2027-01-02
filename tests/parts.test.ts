import { expect, test } from 'vitest'
import { fact, facts } from '../src/engines/blf/facts'
import { kit } from '../src/engines/blf/kit'
import { families } from '../src/engines/blf/parts'
import { checkParts } from './checks/parts'

checkParts('blf', kit)

const tokens = (s: string) => [...s.matchAll(/\{([a-z0-9-]+)\}/g)].map((m) => m[1]!)
test('text from the training document says that it is about the BAG', () => {
  for (const f of families) {
    if (f.basis === 'training') expect(f.sources, f.name).toContain('ssp296')
    // Facts for the BAG alone may only be quoted in a text that carries that label
    for (const t of tokens(f.how)) if (fact(t).documentedFor.join() === 'BAG') expect(f.basis, `${f.name} quotes ${t}`).toBe('training')
  }
  expect(facts.filter((f) => f.sources.join() === 'ssp296' && f.trust === 'A').every((f) => f.documentedFor.join() === 'BAG')).toBe(true)
})
