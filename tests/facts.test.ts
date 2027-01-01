import { describe, expect, it } from 'vitest'
import { facts } from '../src/engines/blf/facts'
import { sources } from '../src/engines/blf/sources'
import { factProblems } from '../src/engines/types'

describe('facts', () => {
  it('follow every trust and source rule', () => {
    expect(factProblems(facts, sources)).toEqual([])
  })
  it('have sources that are real links', () => {
    for (const s of sources) expect(s.url, s.id).toMatch(/^https?:\/\/\S+$/)
  })
  it('say so when a value was documented for the BAG and not for the BLF', () => {
    const ssp = facts.filter((f) => f.trust === 'A' && f.sources.length === 1 && f.sources[0] === 'ssp296')
    for (const f of ssp) expect(f.documentedFor, f.id).toEqual(['BAG'])
  })
})
