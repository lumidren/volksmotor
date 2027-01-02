import '@fontsource/barlow/400.css'
import '@fontsource/barlow/500.css'
import '@fontsource/barlow/600.css'
import './style.css'
import type { BufferGeometry } from 'three'
import { config } from './config'
import type { EngineView } from './core/engineView'
import { describe, type PartInfo } from './engines/info'
import { engines } from './engines'
import { engineId, engineIds, engineIn, go, href, read } from './route'
import { strings as t } from './strings.en'
import { dataPage } from './ui/dataPage'
import { details, type Library } from './ui/details'
import { h } from './ui/dom'
import { partList } from './ui/partList'

const engine = await engines[engineId]()
const { fact, text } = engine
const car = (await engine.car?.()) ?? null
const info = new Map([...describe(engine.partIds, engine.families, t.sides), ...(car?.info ?? [])])
const library: Library = { info, fact: (id) => car?.fact(id) ?? fact(id), sources: new Map([...engine.sources, ...(car?.sources ?? [])].map((s) => [s.id, s])), faults: engine.faults, words: t.engines[engineId] }
const { title } = library.words
let view: EngineView | null = null

// ------------------------------------------------------------ page
const canvas = h('div', { class: 'view' })
const loading = h('p', { class: 'loading', role: 'status' }, t.loading)
const label = h('div', { class: 'label', hidden: true })
canvas.append(loading, label)
const below = h('div', { class: 'below' })
const panel = h('aside', { class: 'panel', id: 'details', hidden: true })
const list = partList(info, (id) => view?.hint(id === null ? null : view.find(id)))
const listButton = h('button', { type: 'button', 'aria-controls': 'parts', onclick: () => showList(list.element.hidden === true) }, t.nav.parts)
const engineLink = h('a', { class: 'button', href: href({ page: 'engine' }) }, t.nav.engine)
const dataLink = h('a', { class: 'button', href: href({ page: 'data' }) }, t.nav.data)
/** One link for each engine on the site. */
const choice = h('nav', { class: 'engines', 'aria-label': t.nav.engines }, ...engineIds.map((id) => h('a', { class: 'button', href: href({ page: 'engine' }, id), ...(id === engineId ? { 'aria-current': 'true' } : {}) }, t.engines[id].title)))
const wide = () => window.innerWidth > 900

function showList(open: boolean): void {
  list.element.hidden = !open
  listButton.setAttribute('aria-expanded', String(open))
  if (open && !wide()) panel.hidden = true
  view?.stage.resize()
}

document.querySelector('#app')!.append(
  h('a', { class: 'skip', href: '#parts', onclick: (e: Event) => {
    e.preventDefault()
    showList(true)
    list.search.focus()
  } }, t.skip),
  h('header', {}, h('div', {}, h('h1', {}, config.siteName), choice), h('nav', { 'aria-label': config.siteName }, listButton, engineLink, dataLink)),
  h('main', {}, list.element, canvas, panel),
  below,
  h('footer', {}, t.footer),
)

// ------------------------------------------------------------ routes
let shownPart: string | null = null

function partActions(part: PartInfo): HTMLElement {
  const box = h('div', { class: 'actions' })
  const message = h('div', { role: 'status' })
  const draw = () => {
    box.replaceChildren()
    const shown = view?.find(part.id)
    if (!view || !shown) return
    const v = view
    if (!v.parts.has(part.id)) {
      box.append(h('button', { type: 'button', onclick: () => v.select(shown) }, t.part.showCar))
      return
    }
    const fixed = v.apart.carrierOf(part.id) === null
    const off = v.isOff(part.id)
    box.append(h('button', { type: 'button', onclick: () => v.select(shown) }, t.part.show))
    if (!fixed) {
      box.append(h('button', { type: 'button', onclick: () => {
        message.replaceChildren()
        if (off) v.putBack(part.id)
        else {
          const blockers = v.remove(part.id)
          if (blockers.length > 0) message.append(h('p', {}, t.apart.blocked), h('ul', { class: 'links' }, ...blockers.map((b) => h('li', {}, h('a', { href: href({ page: 'part', id: b.id }) }, info.get(b.id)!.name)))))
        }
        draw()
      } }, off ? t.apart.putBack : t.apart.remove))
      if (off) box.append(h('p', { class: 'small quiet' }, t.apart.off))
    }
    box.append(h('p', { class: 'small quiet' }, t.apart.note))
  }
  draw()
  redraw = draw
  return h('div', {}, box, message)
}
let redraw: () => void = () => undefined

function closePanel(): void {
  go({ page: 'engine' })
}

function route(): void {
  const r = read(location.hash)
  const part = r.page === 'part' ? info.get(r.id) : undefined
  shownPart = part?.id ?? null
  redraw = () => undefined
  document.title = part ? `${part.name}, ${config.siteName}` : r.page === 'data' ? `${t.data.title}, ${config.siteName}` : `${config.siteName}, ${title}`
  for (const [a, on] of [[engineLink, r.page !== 'data'], [dataLink, r.page === 'data']] as const) {
    if (on) a.setAttribute('aria-current', 'page')
    else a.removeAttribute('aria-current')
  }
  const close = h('button', { type: 'button', class: 'close', onclick: closePanel }, t.nav.close)
  panel.classList.toggle('big', r.page === 'data')
  if (part) {
    const page = details(part, library)
    page.querySelector('h2')!.after(partActions(part))
    panel.replaceChildren(close, page)
  } else if (r.page === 'data') panel.replaceChildren(close, dataPage(library, engine.data, car?.data))
  panel.hidden = !part && r.page !== 'data'
  panel.scrollTop = 0
  list.select(shownPart)
  if (!panel.hidden && !wide()) showList(false)
  view?.stage.resize()
  view?.select(part ? view.find(part.id) : null)
  if (!panel.hidden && document.activeElement !== document.body && !panel.contains(document.activeElement)) (panel.querySelector('h2') as HTMLElement).focus({ preventScroll: true })
}
window.addEventListener('hashchange', () => {
  // Another engine is another model with other texts, so the page starts anew
  if (engineIn(location.hash) !== engineId) location.reload()
  else route()
})
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !panel.hidden) closePanel()
})
showList(window.innerWidth >= 1200)
route()

// ------------------------------------------------------------ 3D view
const canDraw = () => {
  try {
    return document.createElement('canvas').getContext('webgl2') !== null
  } catch {
    return false
  }
}
/** Middle of a range such as "630 to 730". */
const middle = (range: string) => range.split(' to ').map(Number).reduce((a, b) => a + b, 0) / 2

async function loadCar(load: (url: string) => Promise<Record<string, BufferGeometry>>, small: boolean) {
  if (!car) return null
  const scene = await car.scene()
  const [shapes, body] = await Promise.all([load(small ? car.model.light : car.model.full), scene.loadBody()])
  return { scene, body, model: scene.assemble(shapes) }
}

async function start(): Promise<void> {
  if (!canDraw()) {
    loading.textContent = t.noWebgl
    showList(true)
    return
  }
  const small = window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 760
  const [pack, { mount }, scene] = await Promise.all([import('./core/pack'), import('./engine3d'), engine.scene()])
  const [shapes, around] = await Promise.all([pack.loadGeometry(engine.model.light), loadCar(pack.loadGeometry, small)])
  // A clean copy, in case the picture has to go back to the light model
  const light: Record<string, BufferGeometry> = {}
  if (!small) for (const [name, g] of Object.entries(shapes)) light[name] = g.clone()
  const shown = await mount({ host: canvas, below, scene, fact, shapes, small, car: around, idle: middle(text('idle-speed')), order: text('firing-order').split('-').map(Number) })
  loading.remove()
  view = shown
  const named = (id: string) => info.get(id)?.name ?? ''
  shown.onPick = (p) => go(p ? { page: 'part', id: p.id } : { page: 'engine' })
  shown.onHover = (p, x, y) => {
    label.hidden = p === null
    if (!p) return
    label.textContent = named(p.id)
    const r = canvas.getBoundingClientRect()
    label.style.transform = `translate(${Math.min(x - r.left + 14, r.width - label.offsetWidth - 8)}px, ${Math.max(4, y - r.top - 34)}px)`
  }
  const changed = shown.changed
  shown.changed = () => {
    changed()
    redraw()
  }
  route()
  performance.mark('engine-ready')
  // The full model comes when the page already works, and only where it can be drawn fast
  if (!small) {
    const full = await pack.loadGeometry(engine.model.full)
    shown.useDetail(shapes, full, light)
  }
}
start().catch((error: unknown) => {
  console.error(error)
  if (!loading.isConnected) canvas.append(loading)
  loading.textContent = t.failed
  showList(true)
})
