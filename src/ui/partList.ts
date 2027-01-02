import type { Group, PartInfo } from '../engines/info'
import { href } from '../route'
import { strings as t } from '../strings.en'
import { h } from './dom'

/** The list of all parts with its search field. Works without the 3D view. */
export function partList(info: ReadonlyMap<string, PartInfo>, point: (id: string | null) => void) {
  const items = new Map<string, HTMLAnchorElement>()
  const sections: { box: HTMLDetailsElement; ids: string[] }[] = []
  const status = h('p', { class: 'small quiet', role: 'status' })
  const search = h('input', { type: 'search', placeholder: t.list.search, 'aria-label': t.list.search, autocomplete: 'off', spellcheck: false })
  const body = h('div', { class: 'scroll' })
  for (const group of Object.keys(t.list.groups) as Group[]) {
    const own = [...info.values()].filter((i) => i.group === group)
    if (own.length === 0) continue
    const list = h('ul', {})
    for (const i of own) {
      const a = h('a', { href: href({ page: 'part', id: i.id }), onpointerenter: () => point(i.id), onpointerleave: () => point(null), onfocus: () => point(i.id), onblur: () => point(null) }, i.name)
      if (i.code) a.append(h('span', { class: 'quiet' }, i.code))
      items.set(i.id, a)
      list.append(h('li', {}, a))
    }
    const box = h('details', {}, h('summary', {}, t.list.groups[group], h('span', { class: 'quiet' }, String(own.length))), list)
    sections.push({ box, ids: own.map((i) => i.id) })
    body.append(box)
  }
  const wasOpen = new Set<HTMLDetailsElement>()
  search.addEventListener('input', () => {
    const words = search.value.toLowerCase().trim().split(/\s+/).filter(Boolean)
    if (words.length > 0 && wasOpen.size === 0) for (const s of sections) if (s.box.open) wasOpen.add(s.box)
    let count = 0
    for (const { box, ids } of sections) {
      let here = 0
      for (const id of ids) {
        const i = info.get(id)!
        const text = `${i.name} ${i.code ?? ''} ${id}`.toLowerCase()
        const fits = words.every((w) => text.includes(w))
        items.get(id)!.parentElement!.hidden = !fits
        if (fits) here++
      }
      count += here
      box.hidden = here === 0
      box.open = words.length > 0 ? here > 0 : wasOpen.has(box)
    }
    if (words.length === 0) wasOpen.clear()
    status.textContent = words.length === 0 ? '' : count === 0 ? t.list.none : t.list.found(count)
  })
  let current: HTMLAnchorElement | undefined
  return {
    element: h('nav', { class: 'parts', id: 'parts', 'aria-label': t.list.title }, h('div', { class: 'search' }, search, status), body),
    search,
    select(id: string | null): void {
      current?.removeAttribute('aria-current')
      current = id === null ? undefined : items.get(id)
      if (!current) return
      current.setAttribute('aria-current', 'true')
      const box = current.closest('details')!
      if (!box.open) box.open = true
      current.scrollIntoView({ block: 'nearest' })
    },
  }
}
