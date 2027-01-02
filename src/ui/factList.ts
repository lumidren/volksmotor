import { amount, type Fact, type Source } from '../engines/types'
import { strings as t } from '../strings.en'
import { h } from './dom'

/** The only place where the interface prints a number about the engine. How far it can be trusted is always in view, where it comes from opens with a click. */
export function factRow(fact: Fact, sources: ReadonlyMap<string, Source>): HTMLElement {
  const more: HTMLElement[] = []
  if (fact.documentedFor.length > 0) more.push(h('span', {}, t.facts.documentedFor(fact.documentedFor.join(', '))))
  if (fact.note !== undefined) more.push(h('span', {}, fact.note))
  for (const id of fact.sources) {
    const source = sources.get(id)
    if (source) more.push(h('a', { href: source.url, target: '_blank', rel: 'noopener noreferrer' }, `${t.facts.source}: ${source.title}`))
  }
  const line = [h('span', { class: 'what' }, fact.label, h('span', { class: 'trust' }, t.trust[fact.trust])), h('span', { class: 'value' }, amount(fact))]
  if (more.length === 0) return h('li', { class: 'fact', 'data-trust': fact.trust }, h('div', { class: 'row' }, ...line))
  return h('li', { class: 'fact', 'data-trust': fact.trust }, h('details', {}, h('summary', { class: 'row', title: t.facts.more }, ...line), h('div', { class: 'more' }, ...more)))
}
