import { engines } from '../engines'
import { href } from '../route'
import { strings as t } from '../strings.en'
import { h } from './dom'
import { icon } from './icons'

/** The window in which an engine is chosen. */
export function engineMenu() {
  const cards = new Map(engines.map((e): [string, HTMLAnchorElement] => [e.id, h('a', { class: 'card', href: href({ engine: e.id, page: 'engine' }), onclick: () => dialog.close() },
    h('img', { src: e.picture, alt: '', width: 560, height: 350, loading: 'lazy' }),
    h('span', { class: 'card-text' },
      h('b', {}, e.name), h('span', { class: 'quiet' }, t.menu.code(e.code)),
      h('span', { class: 'numbers' }, ...e.card.map((c) => h('span', {}, h('b', {}, c.value), h('span', { class: 'small quiet' }, c.label)))),
      h('span', { class: 'small quiet' }, e.cars)))]))
  const close = h('button', { type: 'button', class: 'plain-icon', 'aria-label': t.nav.close, onclick: () => dialog.close() }, icon('close'))
  const dialog = h('dialog', { class: 'menu', 'aria-labelledby': 'menu-title' },
    h('div', { class: 'menu-head' }, h('h2', { id: 'menu-title' }, t.menu.title), close),
    h('div', { class: 'cards' }, ...cards.values()))
  // A click beside the window closes it
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) dialog.close()
  })
  return {
    dialog,
    open: () => dialog.showModal(),
    select(id: string): void {
      for (const [own, card] of cards) {
        if (own === id) card.setAttribute('aria-current', 'true')
        else card.removeAttribute('aria-current')
      }
    },
  }
}
