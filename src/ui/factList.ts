import type { Fact, Source } from '../engines/types'
import { strings as t } from '../strings.en'
import { h } from './dom'

/** A value with its unit, or the words "Not confirmed". */
export function amount(f: Fact): string {
  if (f.value === null) return t.facts.unconfirmed
  if (f.unit === undefined) return String(f.value)
  return f.unit.startsWith(':') || f.unit.startsWith('°') ? `${f.value}${f.unit}` : `${f.value} ${f.unit}`
}

/** The only place where the interface prints a number about the engine. */
export function factRow(fact: Fact, sources: ReadonlyMap<string, Source>): HTMLElement {
  const value = amount(fact)
  const row = h('div', { class: 'fact', 'data-trust': fact.trust },
    h('dt', {}, fact.label),
    h('dd', {}, h('span', { class: 'value' }, value), h('span', { class: 'trust' }, t.trust[fact.trust])),
  )
  const more = h('dd', { class: 'more' })
  if (fact.documentedFor.length > 0) more.append(h('span', {}, t.facts.documentedFor(fact.documentedFor.join(', '))))
  if (fact.note !== undefined) more.append(h('span', {}, fact.note))
  for (const id of fact.sources) {
    const source = sources.get(id)
    if (source) more.append(h('a', { href: source.url, target: '_blank', rel: 'noopener noreferrer' }, `${t.facts.source}: ${source.title}`))
  }
  if (more.childElementCount > 0) row.append(more)
  return row
}
