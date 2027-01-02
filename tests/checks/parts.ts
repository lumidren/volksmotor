import { expect, test } from 'vitest'
import { describe as about, type PartInfo } from '../../src/engines/info'
import type { EngineKit } from '../../src/engines/kit'
import { strings } from '../../src/strings.en'
import { loadModel } from '../model'

const words = (s: string) => s.split(/\s+/).length
export const tokens = (s: string) => [...s.matchAll(/\{([a-z0-9-]+)\}/g)].map((m) => m[1]!)
/** Whether a number stands in a text itself. Codes of components, such as N276, are names */
export const bare = (s: string) => s.replace(/\{[a-z0-9-]+\}/g, '').replace(/\b[FGJNV]\d{1,3}\b/g, '').match(/\d/)

/** Short texts that name their sources and only link to parts, facts and faults that exist. */
export function checkTexts(name: string, info: ReadonlyMap<string, PartInfo>, { faults, sources, fact }: Pick<EngineKit, 'faults' | 'sources' | 'fact'>): void {
const ids = [...info.keys()]
const known = new Set(sources.map((s) => s.id))
test(`${name.toUpperCase()}: texts are short, sourced and link to parts that exist`, () => {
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
}

/** Checks the texts of an engine against its model, its facts and its sources. */
export function checkParts(engine: string, kit: EngineKit): void {
const model = loadModel(engine)
const ids = model.parts.map((p) => p.id)
const { families, faults } = kit
  const info = about(ids, families, { ...strings.sides, ...kit.words })

test(`${engine.toUpperCase()}: every part has a text, and every text has a part`, () => {
  expect(ids.filter((id) => !info.has(id))).toEqual([])
  for (const f of families) expect([...info.values()].some((i) => i.how === f.how), f.name).toBe(true)
})
test(`${engine.toUpperCase()}: names are unique`, () => {
  const names = [...info.values()].map((i) => i.name)
  expect(names.filter((n, i) => names.indexOf(n) !== i)).toEqual([])
  expect(names.filter((n) => /[#@]/.test(n))).toEqual([])
})
checkTexts(engine, info, kit)
test(`${engine.toUpperCase()}: no number stands in a text unless it comes from a fact`, () => {
  for (const f of families) for (const s of [f.what, f.how, ...(f.notes ?? []).map((n) => n.text)]) expect(bare(s), `${f.name}: ${s}`).toBeNull()
  for (const f of Object.values(faults)) expect(bare(f.text), f.text).toBeNull()
})
}
