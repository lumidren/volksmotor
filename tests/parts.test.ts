import { expect, test } from 'vitest'
import { describe as about } from '../src/engines/info'
import { fact, facts } from '../src/engines/blf/facts'
import { families, faults } from '../src/engines/blf/parts'
import { sources } from '../src/engines/blf/sources'
import { strings } from '../src/strings.en'
import { loadModel } from './model'

const model = loadModel()
const ids = model.parts.map((p) => p.id)
const info = about(ids, families, strings.sides)
const known = new Set(sources.map((s) => s.id))
const words = (s: string) => s.split(/\s+/).length
const tokens = (s: string) => [...s.matchAll(/\{([a-z0-9-]+)\}/g)].map((m) => m[1]!)

test('every part has a text, and every text has a part', () => {
  expect(ids.filter((id) => !info.has(id))).toEqual([])
  for (const f of families) expect([...info.values()].some((i) => i.how === f.how), f.name).toBe(true)
})
test('names are unique', () => {
  const names = [...info.values()].map((i) => i.name)
  expect(names.filter((n, i) => names.indexOf(n) !== i)).toEqual([])
  expect(names.filter((n) => /[#@]/.test(n))).toEqual([])
})
test('texts are short, sourced and link to parts that exist', () => {
  for (const i of info.values()) {
    expect(i.what.split(/[.!?](\s|$)/).filter((s) => s && s.trim()).length, i.id).toBeLessThanOrEqual(2)
    expect(words(i.how), i.id).toBeLessThanOrEqual(120)
    expect(i.sources.length, i.id).toBeGreaterThan(0)
    for (const s of [...i.sources, ...(i.notes ?? []).flatMap((n) => n.sources)]) expect(known.has(s), `${i.id}: ${s}`).toBe(true)
    for (const l of i.links) expect(ids.includes(l), `${i.id} links to ${l}`).toBe(true)
    for (const id of [...(i.facts ?? []), ...(i.work ?? []), ...tokens(i.how), ...tokens(i.what)]) fact(id)
    for (const f of i.faults ?? []) expect(faults[f], `${i.id}: ${f}`).toBeDefined()
  }
  for (const f of Object.values(faults)) for (const s of f.sources) expect(known.has(s)).toBe(true)
})
test('no number stands in a text unless it comes from a fact', () => {
  const bare = (s: string) => s.replace(/\{[a-z0-9-]+\}/g, '').match(/\d/)
  for (const f of families) for (const s of [f.what, f.how, ...(f.notes ?? []).map((n) => n.text)]) expect(bare(s), `${f.name}: ${s}`).toBeNull()
  for (const f of Object.values(faults)) expect(bare(f.text), f.text).toBeNull()
})
test('text from the training document says that it is about the BAG', () => {
  for (const f of families) {
    if (f.basis === 'bag') expect(f.sources, f.name).toContain('ssp296')
    // Facts for the BAG alone may only be quoted in a text that carries that label
    for (const t of tokens(f.how)) if (fact(t).documentedFor.join() === 'BAG') expect(f.basis, `${f.name} quotes ${t}`).toBe('bag')
  }
  expect(facts.filter((f) => f.sources.join() === 'ssp296' && f.trust === 'A').every((f) => f.documentedFor.join() === 'BAG')).toBe(true)
})
