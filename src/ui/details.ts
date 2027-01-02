import type { Basis, Fault, PartInfo } from '../engines/info'
import { amount, type Fact, type Source } from '../engines/types'
import { strings as t } from '../strings.en'
import { h } from './dom'
import { factRow } from './factList'

export interface Library {
  info: ReadonlyMap<string, PartInfo>
  fact(id: string): Fact
  sources: ReadonlyMap<string, Source>
  faults: Readonly<Record<string, Fault>>
  basis: Record<Basis, string>
  /** Address of a part of this engine */
  partHref(id: string): string
}

/** Puts the numbers of facts into a text. */
export function fill(text: string, lib: Library): string {
  return text.replace(/\{([a-z0-9-]+)\}/g, (_, id: string) => amount(lib.fact(id)))
}

export const missing = () => h('p', { class: 'missing' }, t.facts.unconfirmed)

export const sourceLink = (s: Source) =>
  h('li', {}, h('a', { href: s.url, target: '_blank', rel: 'noopener noreferrer' }, s.title), h('span', { class: 'small quiet' }, s.publisher))

/** The page of one part. The order of the sections is fixed, and empty ones say so. */
export function details(part: PartInfo, lib: Library): HTMLElement {
  const used = new Set(part.sources)
  const section = (title: string, ...children: (Node | string)[]) => h('section', {}, h('h3', {}, title), ...children)
  const rows = (ids: readonly string[]) => h('ul', { class: 'facts' }, ...ids.map((id) => {
    const f = lib.fact(id)
    f.sources.forEach((s) => used.add(s))
    return factRow(f, lib.sources)
  }))
  const faults = (part.faults ?? []).map((k) => lib.faults[k]!)
  faults.forEach((f) => f.sources.forEach((s) => used.add(s)))
  const notes = part.notes ?? []
  notes.forEach((n) => n.sources.forEach((s) => used.add(s)))
  const work = part.work ?? []
  return h('article', {},
    h('p', { class: 'quiet' }, t.list.groups[part.group]),
    h('h2', { tabindex: -1 }, part.name),
    ...(part.code ? [h('p', { class: 'quiet small' }, t.part.code(part.code))] : []),
    section(t.part.what, h('p', {}, fill(part.what, lib))),
    section(t.part.how, h('p', {}, fill(part.how, lib)), h('p', { class: 'basis' }, lib.basis[part.basis])),
    section(t.part.links, h('ul', { class: 'links' }, ...part.links.map((id) => h('li', {}, h('a', { href: lib.partHref(id) }, lib.info.get(id)!.name))))),
    section(t.part.facts, part.facts?.length ? rows(part.facts) : missing(), h('p', { class: 'basis' }, t.part.shape)),
    section(t.part.faults, ...(faults.length > 0
      ? [h('ul', { class: 'plain' }, ...faults.map((f) => h('li', {}, fill(f.text, lib)))), h('p', { class: 'basis' }, t.part.reported)]
      : [missing()])),
    section(t.part.work, h('p', { class: 'warning' }, t.workshop), ...(work.length > 0 ? [rows(work)] : notes.length > 0 ? [] : [missing()]), ...notes.map((n) => h('p', {}, fill(n.text, lib)))),
    section(t.part.sources, h('ul', { class: 'sources' }, ...[...used].map((id) => sourceLink(lib.sources.get(id)!)))),
  )
}
