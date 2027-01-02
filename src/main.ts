import '@fontsource/barlow/400.css'
import '@fontsource/barlow/500.css'
import '@fontsource/barlow/600.css'
import './style.css'
import type { BufferGeometry } from 'three'
import { config } from './config'
import type { EngineView } from './core/engineView'
import { engineOf } from './engines'
import { describe, type PartInfo } from './engines/info'
import type { EngineKit } from './engines/kit'
import { go, href, read, type Route } from './route'
import { strings as t } from './strings.en'
import { dataPage } from './ui/dataPage'
import { details, type Library } from './ui/details'
import { h } from './ui/dom'
import { engineMenu } from './ui/engineMenu'
import { tour as makeTour } from './ui/tour'
import { icon } from './ui/icons'
import { partList } from './ui/partList'

/** The engine that is open: its texts, and its 3D view once that is there. */
interface Open {
  id: string
  kit: EngineKit
  library: Library
  list: ReturnType<typeof partList>
  view: EngineView | null
  scene: Scene3D | null
}
type Scene3D = Awaited<ReturnType<typeof import('./engine3d')['mount']>>
let open: Open | null = null
/** Counts the changes of engine, so that a slow answer for an earlier choice is thrown away */
let choice = 0

// ------------------------------------------------------------ page
const canvas = h('div', { class: 'view' })
const loadingText = h('p', { role: 'status' }, t.loading)
const poster = h('img', { alt: '' })
const loading = h('div', { class: 'loading' }, poster, loadingText, h('div', { class: 'moving', 'aria-hidden': 'true' }))
/** Name and three numbers of the engine, over the picture */
const title = h('div', { class: 'title' })
const label = h('div', { class: 'label', hidden: true })
const below = h('div', { class: 'below' })
const side = h('div', { class: 'side', hidden: true })
const panel = h('aside', { class: 'panel', id: 'details', hidden: true })
const menu = engineMenu()
const engineName = h('span', {})
const engineButton = h('button', { type: 'button', class: 'pick', 'aria-haspopup': 'dialog', onclick: menu.open }, icon('engines'), engineName, icon('down'))
const listButton = h('button', { type: 'button', 'aria-controls': 'parts', 'aria-expanded': 'false', onclick: () => showList(side.hidden === true) }, icon('parts'), h('span', {}, t.nav.parts))
const tourButton = h('button', { type: 'button', hidden: true, onclick: () => startTour() }, icon('tour'), h('span', {}, t.nav.tour))
const keyList = h('dialog', { class: 'menu keys', 'aria-labelledby': 'keys-title' },
  h('div', { class: 'menu-head' }, h('h2', { id: 'keys-title' }, t.keys.title), h('button', { type: 'button', class: 'plain-icon', 'aria-label': t.nav.close, onclick: () => keyList.close() }, icon('close'))),
  h('ul', {}, ...t.keys.list.map(([key, what]) => h('li', {}, h('kbd', {}, key), h('span', {}, what)))))
keyList.addEventListener('click', (e) => {
  if (e.target === keyList) keyList.close()
})
const keyButton = h('button', { type: 'button', class: 'plain-icon keys-button', 'aria-label': t.keys.title, title: t.keys.title, onclick: () => keyList.showModal() }, icon('keys'))
const dataLink = h('a', { class: 'button' }, icon('data'), h('span', {}, t.nav.data))
const wide = () => window.innerWidth > 900

function showList(on: boolean): void {
  side.hidden = !on
  listButton.setAttribute('aria-expanded', String(on))
  if (on && !wide()) panel.hidden = true
  open?.view?.stage.cover(covered())
}

document.querySelector('#app')!.append(
  h('a', { class: 'skip', href: '#parts', onclick: (e: Event) => {
    e.preventDefault()
    showList(true)
    open?.list.search.focus()
  } }, t.skip),
  h('header', {}, h('h1', {}, config.siteName), engineButton, h('nav', { 'aria-label': config.siteName }, tourButton, listButton, dataLink, keyButton)),
  h('main', {}, side, canvas, panel),
  below,
  h('footer', {}, t.footer),
  menu.dialog, keyList,
)
canvas.append(loading, label)

/** The title makes room for a part, for the tour and for an engine that has been opened. */
function showTitle(): void {
  const mode = open?.view?.mode
  title.hidden = !open?.view || tourNow !== null || (mode !== 'car' && mode !== 'alone') || (!panel.hidden && (!wide() || panel.classList.contains('big')))
}

let tourNow: ReturnType<typeof makeTour> | null = null
function startTour(): void {
  const now = open
  if (!now?.scene || tourNow) return
  document.querySelector('.hint')?.remove()
  go({ engine: now.id, page: 'engine' })
  if (!wide()) showList(false)
  const { view, bar, wake } = now.scene
  tourNow = makeTour({ view, name: engineOf(now.id)!.name, flows: bar.setFlows, light: bar.light, wake }, () => {
    tourNow = null
    tourButton.removeAttribute('aria-pressed')
    view.stage.cover(covered())
    showTitle()
  })
  tourButton.setAttribute('aria-pressed', 'true')
  canvas.append(tourNow.element)
  view.stage.cover(covered())
  tourNow.start()
}

/** Keys that work everywhere on the page, except while someone types. */
window.addEventListener('keydown', (e) => {
  const bar = open?.scene?.bar
  if (!bar || e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]')) return
  if (e.target instanceof HTMLInputElement && e.target.type === 'search') return
  const key = e.key.toLowerCase()
  if (key === '/') {
    e.preventDefault()
    showList(true)
    open!.list.search.focus()
  } else if (key === 'r' && !e.repeat) bar.push(true)
  else if (e.repeat) return
  else if (key === 's') bar.toggle()
  else if (key === 't') startTour()
  else if (key >= '1' && key <= '6') bar.mode(Number(key))
})
window.addEventListener('keyup', (e) => {
  if (e.key.toLowerCase() === 'r') open?.scene?.bar.push(false)
})

// ------------------------------------------------------------ pages of one engine
let redraw: () => void = () => undefined
const here = (): string => open?.id ?? config.defaultEngine

function partActions(part: PartInfo, { view: v, library }: Open): HTMLElement {
  const box = h('div', { class: 'actions' })
  const message = h('div', { role: 'status' })
  const draw = () => {
    box.replaceChildren()
    if (!v?.parts.has(part.id)) return
    const off = v.isOff(part.id)
    box.append(h('button', { type: 'button', onclick: () => {
      v.select(v.parts.get(part.id)!)
      if (!wide()) closePanel()
    } }, t.part.show))
    if (v.apart.carrierOf(part.id) !== null) {
      box.append(h('button', { type: 'button', onclick: () => {
        message.replaceChildren()
        if (off) v.putBack(part.id)
        else {
          const blockers = v.remove(part.id)
          if (blockers.length > 0) message.append(h('p', {}, t.apart.blocked), h('ul', { class: 'links' }, ...blockers.map((b) => h('li', {}, h('a', { href: library.partHref(b.id) }, library.info.get(b.id)!.name)))))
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

/** On small screens the panel lies on the lower part of the picture. */
function covered(): number {
  // The frame around the picture, because the picture itself still has its old size here
  const frame = open?.view?.stage.renderer.domElement.parentElement?.getBoundingClientRect()
  // The card of the tour stands over the picture on every screen
  if (tourNow && frame && frame.height > 0) return Math.min(wide() ? 0.3 : 0.45, (frame.bottom - tourNow.element.getBoundingClientRect().top) / frame.height)
  if (wide() || panel.hidden || panel.classList.contains('big') || !frame || frame.height === 0) return 0
  return (frame.bottom - panel.getBoundingClientRect().top) / frame.height
}

window.addEventListener('resize', () => open?.view?.stage.cover(covered()))

/** On a phone the panel can be pulled up to the top and back with one tap. */
const grip = () => h('button', { type: 'button', class: 'grip', 'aria-label': t.nav.bigger, onclick: () => {
  panel.classList.toggle('tall')
  open?.view?.stage.cover(covered())
} })

const closePanel = () => go({ engine: here(), page: 'engine' })

function show(r: Route, now: Open): void {
  const part = r.page === 'part' ? now.library.info.get(r.id) : undefined
  redraw = () => undefined
  document.title = `${part ? `${part.name}, ` : r.page === 'data' ? `${t.data.title}, ` : ''}${now.kit.title}, ${config.siteName}`
  dataLink.href = href({ engine: now.id, page: r.page === 'data' ? 'engine' : 'data' })
  if (r.page === 'data') dataLink.setAttribute('aria-current', 'page')
  else dataLink.removeAttribute('aria-current')
  const close = h('button', { type: 'button', class: 'close', onclick: closePanel }, t.nav.close)
  panel.classList.toggle('big', r.page === 'data')
  if (part) {
    const page = details(part, now.library)
    page.querySelector('h2')!.after(partActions(part, now))
    // Neighbours in the same system, so that one can read on without the list
    const near = [...now.library.info.values()].filter((i) => i.group === part.group)
    const i = near.indexOf(part)
    const step = (to: PartInfo | undefined, name: 'before' | 'after') => (to ? [h('a', { class: 'button plain-icon', href: now.library.partHref(to.id), 'aria-label': `${t.part[name]}: ${to.name}`, title: to.name }, icon(name))] : [])
    const head = h('div', { class: 'panel-head' }, grip(), h('div', { class: 'steps' }, ...step(near[i - 1], 'before'), ...step(near[i + 1], 'after')), close)
    panel.replaceChildren(head, page)
  } else if (r.page === 'data') panel.replaceChildren(h('div', { class: 'panel-head' }, close), dataPage(now.kit.data, now.library))
  panel.hidden = !part && r.page !== 'data'
  showTitle()
  panel.scrollTop = 0
  if (!panel.hidden) document.querySelector('.hint')?.remove()
  now.list.select(part?.id ?? null)
  if (!panel.hidden && !wide()) showList(false)
  now.view?.stage.cover(covered())
  now.view?.select(part ? now.view.parts.get(part.id) ?? null : null)
  if (!panel.hidden && document.activeElement !== document.body && !panel.contains(document.activeElement)) (panel.querySelector('h2') as HTMLElement).focus({ preventScroll: true })
}

async function route(): Promise<void> {
  const r = read(location.hash)
  if (open?.id === r.engine) return show(r, open)
  const turn = ++choice
  const entry = engineOf(r.engine)!
  menu.select(entry.id)
  // A phone has room for the name only. The code stands in the title and in the menu
  engineName.replaceChildren(entry.name, h('span', { class: 'wide-only' }, ` ${entry.code}`))
  engineButton.setAttribute('aria-label', t.nav.engine(`${entry.name} ${entry.code}`))
  // The engine before goes completely, also from the memory of the graphics chip
  open?.view?.dispose()
  open = null
  below.replaceChildren()
  tourNow = null
  poster.src = entry.picture
  title.replaceChildren(h('p', { class: 'name' }, entry.name), h('p', { class: 'quiet' }, t.menu.code(entry.code)),
    h('ul', {}, ...entry.card.map((c) => h('li', {}, h('b', {}, c.value), h('span', { class: 'small quiet' }, c.label)))))
  canvas.replaceChildren(loading, title, label)
  label.hidden = panel.hidden = tourButton.hidden = true
  title.hidden = true
  loading.classList.remove('stopped')
  loadingText.textContent = t.loading
  try {
    const kit = await entry.load()
    if (turn !== choice) return
    const info = describe(kit.partIds, kit.families, { ...t.sides, ...kit.words })
    const partHref = (id: string) => href({ engine: entry.id, page: 'part', id })
    const library: Library = { info, fact: (id) => kit.fact(id), sources: new Map(kit.sources.map((s) => [s.id, s])), faults: kit.faults, basis: kit.basis, partHref }
    const now: Open = { id: entry.id, kit, library, view: null, scene: null, list: partList(info, partHref, (id) => now.view?.hint(id === null ? null : now.view.parts.get(id) ?? null), (group) => now.scene?.bar.light(group)) }
    open = now
    side.replaceChildren(now.list.element)
    show(read(location.hash), now)
    await start(now, turn)
  } catch (error) {
    console.error(error)
    if (turn !== choice) return
    if (!loading.isConnected) canvas.append(loading)
    loading.classList.add('stopped')
    loadingText.textContent = t.failed
    // A page that was asked for stays in front of the list
    if (panel.hidden || wide()) showList(true)
  }
}
window.addEventListener('hashchange', () => void route())
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !panel.hidden && !menu.dialog.open) closePanel()
})

// ------------------------------------------------------------ 3D view
const canDraw = () => {
  try {
    return document.createElement('canvas').getContext('webgl2') !== null
  } catch {
    return false
  }
}
let hinted = false
/** One short line for the first visit. It goes with the first touch. */
function hint(): void {
  if (hinted) return
  hinted = true
  const box = h('div', { class: 'hint' }, h('p', {}, window.matchMedia('(pointer: coarse)').matches ? t.hint.touch : t.hint.mouse), h('button', { type: 'button', class: 'main', onclick: () => startTour() }, t.hint.tour))
  canvas.append(box)
  const end = (e: Event) => {
    if (e.target instanceof Node && box.contains(e.target) && e.type !== 'keydown') return
    box.remove()
    for (const e of ['pointerdown', 'keydown', 'wheel']) window.removeEventListener(e, end)
  }
  for (const e of ['pointerdown', 'keydown', 'wheel']) window.addEventListener(e, end, { passive: true })
}

async function start(now: Open, turn: number): Promise<void> {
  if (!canDraw()) {
    loading.classList.add('stopped')
    loadingText.textContent = t.noWebgl
    // A page that was asked for stays in front of the list
    if (panel.hidden || wide()) showList(true)
    return
  }
  const { kit, library } = now
  const small = window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 760
  const [pack, { mount }] = await Promise.all([import('./core/load'), import('./engine3d')])
  // The light map is small. Without it the engine only looks a little flatter
  const shading = pack.loadShade(kit.model.shade).catch(() => null)
  const shapes = await pack.loadGeometry(kit.model.light)
  if (turn !== choice) return
  // A clean copy, in case the picture has to go back to the light model
  const light: Record<string, BufferGeometry> = {}
  if (!small) for (const [name, g] of Object.entries(shapes)) light[name] = g.clone()
  const [scene, shade] = await Promise.all([mount({ kit, info: library.info, host: canvas, below, shapes, small }), shading])
  const { view } = scene
  if (turn !== choice) return view.dispose()
  loading.remove()
  now.view = view
  now.scene = scene
  tourButton.hidden = false
  view.onPick = (p) => go(p ? { engine: now.id, page: 'part', id: p.id } : { engine: now.id, page: 'engine' })
  view.onHover = (p, x, y) => {
    label.hidden = p === null
    if (!p) return
    label.textContent = library.info.get(p.id)?.name ?? ''
    const r = canvas.getBoundingClientRect()
    label.style.transform = `translate(${Math.min(x - r.left + 14, r.width - label.offsetWidth - 8)}px, ${Math.max(4, y - r.top - 34)}px)`
  }
  const changed = view.changed
  view.changed = () => {
    changed()
    redraw()
    showTitle()
  }
  showTitle()
  if (shade) view.useShade(shade)
  show(read(location.hash), now)
  performance.mark('engine-ready')
  void view.warm()
  if (panel.hidden) hint()
  // The full model comes when the page already works, and only where it can be drawn fast
  if (!small) {
    const full = await pack.loadGeometry(kit.model.full)
    if (turn === choice) view.useDetail(shapes, full, light)
  }
}

showList(window.innerWidth >= 1200)
void route()
