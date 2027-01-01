import type { Fact, Source } from '../engines/types'
import { strings as t } from '../strings.en'
import { h } from './dom'

/** The only place where the interface prints a number about the engine. */
export function factRow(fact: Fact, sources: ReadonlyMap<string, Source>): HTMLElement {
  const value =
    fact.value === null ? t.facts.unconfirmed : `${fact.value}${fact.unit === undefined ? '' : fact.unit.startsWith(':') || fact.unit === '°' ? fact.unit : ` ${fact.unit}`}`
  const row = h('div', { class: 'fact', 'data-trust': fact.trust },
    h('dt', {}, fact.label),
    h('dd', {}, h('span', { class: 'value' }, value), h('span', { class: 'trust' }, t.trust[fact.trust])),
  )
  const more = h('dd', { class: 'more' })
  if (fact.documentedFor.length > 0) more.append(h('span', {}, t.facts.documentedFor(fact.documentedFor.join(', '))))
  if (fact.note !== undefined) more.append(h('span', {}, fact.note))
  for (const id of fact.sources) {
    const source = sources.get(id)
    if (source) more.append(h('a', { href: source.url, target: '_blank', rel: 'noopener noreferrer' }, source.title))
  }
  if (more.childElementCount > 0) row.append(more)
  return row
}

export const factList = (facts: readonly Fact[], sources: readonly Source[]): HTMLElement => {
  const byId = new Map(sources.map((s) => [s.id, s]))
  return h('dl', { class: 'facts' }, ...facts.map((f) => factRow(f, byId)))
}
