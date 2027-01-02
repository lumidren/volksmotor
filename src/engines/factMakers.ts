import type { EngineCode, Fact, Trust } from './types'

export type Origin = Pick<Fact, 'trust' | 'documentedFor' | 'sources' | 'note'>
/** Where a fact comes from. */
export const from = (trust: Trust, documentedFor: EngineCode[], sources: string[], note?: string): Origin => ({ trust, documentedFor, sources, ...(note === undefined ? {} : { note }) })
export const estimate = (note: string, sources: string[] = []): Origin => from('estimated', [], sources, note)
export const unknown = (note?: string): Origin & { value: null } => ({ value: null, ...from('unconfirmed', [], [], note) })
/** A row of a list of facts. */
export const row = (id: string, label: string, value: number | string, unit: string | undefined, origin: Origin): Fact => ({ id, label, value, ...(unit === undefined ? {} : { unit }), ...origin })

/** Finds facts by id, and gives their numbers to the model. */
export function book(facts: readonly Fact[]) {
  const all = new Map(facts.map((f) => [f.id, f]))
  const fact = (id: string): Fact => {
    const f = all.get(id)
    if (!f) throw new Error(`There is no fact "${id}"`)
    return f
  }
  const dim = (id: string): number => {
    const { value } = fact(id)
    if (typeof value !== 'number') throw new Error(`The fact "${id}" is not a number`)
    return value
  }
  const text = (id: string): string => String(fact(id).value)
  return { fact, dim, text }
}
