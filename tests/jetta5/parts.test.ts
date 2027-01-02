import { describe, expect, it, test } from 'vitest'
import { carFacts } from '../../src/cars/jetta5/facts'
import { info } from '../../src/cars/jetta5/parts'
import { sources } from '../../src/cars/jetta5/sources'
import { facts as engineFacts } from '../../src/engines/bse/facts'
import { families } from '../../src/engines/bse/parts'
import { partIds } from '../../src/engines/bse/partIds'
import { sources as engineSources } from '../../src/engines/bse/sources'
import { describe as about } from '../../src/engines/info'
import { factProblems } from '../../src/engines/types'
import { strings } from '../../src/strings.en'
import { testTexts, tokens } from '../shared/parts'
import { loadModel } from './model'

const ids = loadModel().parts.map((p) => p.id)
const fact = (id: string) => {
  const f = carFacts.get(id)
  if (!f) throw new Error(`No fact ${id}`)
  return f
}
testTexts(info, {}, sources, fact)

describe('the car beside the engine', () => {
  const engine = about(partIds, families, strings.sides)
  it('has a text for every part, and no text without one', () => {
    expect([...info.keys()].sort()).toEqual([...ids].sort())
  })
  it('shares no id and no name with the engine, and every name is unique', () => {
    expect(ids.filter((id) => engine.has(id))).toEqual([])
    const names = [...info.values(), ...engine.values()].map((i) => i.name)
    expect(names.filter((n, i) => names.indexOf(n) !== i)).toEqual([])
  })
  it('shares no id of a fact or a source with the engine', () => {
    expect(engineFacts.filter((f) => carFacts.has(f.id)).map((f) => f.id)).toEqual([])
    expect(engineSources.filter((s) => sources.some((o) => o.id === s.id)).map((s) => s.id)).toEqual([])
  })
})
test('facts follow every trust and source rule, and every one is shown somewhere', () => {
  expect(factProblems([...carFacts.values()], sources)).toEqual([])
  const used = new Set([...info.values()].flatMap((i) => [...(i.facts ?? []), ...(i.work ?? []), ...tokens(i.how), ...tokens(i.what)]))
  // The outer sizes belong to no part. They are on the data page
  expect([...carFacts.keys()].filter((id) => !used.has(id))).toEqual(['car-length', 'car-width', 'car-height', 'wheelbase'])
  for (const s of sources) expect(s.url, s.id).toMatch(/^https:\/\/\S+$/)
})
test('no number stands in a text unless it comes from a fact', () => {
  for (const i of info.values()) for (const s of [i.what, i.how, ...(i.notes ?? []).map((n) => n.text)]) expect(s.replace(/\{[a-z0-9-]+\}/g, ''), i.id).not.toMatch(/\d/)
})
