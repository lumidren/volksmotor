import type { Fact } from '../types'

type Origin = Pick<Fact, 'trust' | 'documentedFor' | 'sources' | 'note'>

const ssp: Origin = { trust: 'A', documentedFor: ['BAG'], sources: ['ssp296'] }
const estimate = (note: string): Origin => ({ trust: 'estimated', documentedFor: [], sources: [], note })

export const facts: readonly Fact[] = [
  { id: 'displacement', label: 'Displacement', value: 1598, unit: 'cc', ...ssp },
  { id: 'bore', label: 'Bore', value: 76.5, unit: 'mm', ...ssp },
  { id: 'stroke', label: 'Stroke', value: 86.9, unit: 'mm', ...ssp },
  { id: 'compression', label: 'Compression ratio', value: 12, unit: ':1', ...ssp },
  { id: 'rod-length', label: 'Connecting rod length', value: 140, unit: 'mm', ...estimate('No source found yet.') },
  { id: 'cylinder-spacing', label: 'Cylinder spacing', value: 82, unit: 'mm', ...estimate('No source found yet.') },
  { id: 'firing-order', label: 'Firing order', value: '1-3-4-2', ...estimate('No VW source found yet.') },
]

const byId = new Map(facts.map((f) => [f.id, f]))

export function fact(id: string): Fact {
  const found = byId.get(id)
  if (!found) throw new Error(`Unknown fact: ${id}`)
  return found
}

/** A number for the builders. */
export function dim(id: string): number {
  const { value } = fact(id)
  if (typeof value !== 'number') throw new Error(`Fact is not a number: ${id}`)
  return value
}

export function text(id: string): string {
  const { value } = fact(id)
  if (typeof value !== 'string') throw new Error(`Fact is not text: ${id}`)
  return value
}
