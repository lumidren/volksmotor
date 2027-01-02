import { expect, test } from 'vitest'
import type { Engine } from '../../src/engines/engine'
import { describe as about, type PartInfo } from '../../src/engines/info'
import { strings } from '../../src/strings.en'

const words = (s: string) => s.split(/\s+/).length
export const tokens = (s: string) => [...s.matchAll(/\{([a-z0-9-]+)\}/g)].map((m) => m[1]!)

/** What holds for the texts of every engine. */
export function testParts(ids: readonly string[], { families, faults, sources, fact }: Pick<Engine, 'families' | 'faults' | 'sources' | 'fact'>): void {
  const info = about(ids, families, strings.sides)
  test('every part has a text, and every text has a part', () => {
    expect(ids.filter((id) => !info.has(id))).toEqual([])
    for (const f of families) expect([...info.values()].some((i) => i.how === f.how), f.name).toBe(true)
  })
  test('names are unique', () => {
    const names = [...info.values()].map((i) => i.name)
    expect(names.filter((n, i) => names.indexOf(n) !== i)).toEqual([])
    expect(names.filter((n) => /[#@]/.test(n))).toEqual([])
  })
  testTexts(info, faults, sources, fact)
  test('no number stands in a text unless it comes from a fact', () => {
    const bare = (s: string) => s.replace(/\{[a-z0-9-]+\}/g, '').match(/\d/)
    for (const f of families) for (const s of [f.what, f.how, ...(f.notes ?? []).map((n) => n.text)]) expect(bare(s), `${f.name}: ${s}`).toBeNull()
    for (const f of Object.values(faults)) expect(bare(f.text), f.text).toBeNull()
  })
}

/** Short texts that name their sources and only link to parts, facts and faults that exist. */
export function testTexts(info: ReadonlyMap<string, PartInfo>, faults: Engine['faults'], sources: Engine['sources'], fact: (id: string) => unknown): void {
  const ids = [...info.keys()]
  const known = new Set(sources.map((s) => s.id))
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
}
