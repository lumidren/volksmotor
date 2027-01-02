import '@fontsource/barlow/400.css'
import '@fontsource/barlow/500.css'
import '@fontsource/barlow/600.css'
import './style.css'
import type { BufferGeometry } from 'three'
import type { Car } from './cars/car'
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
import { icon } from './ui/icons'
import { partList } from './ui/partList'

/** The engine that is open: its texts, and its 3D view once that is there. */
interface Open {
  id: string
  kit: EngineKit
  library: Library
  list: ReturnType<typeof partList>
  view: EngineView | null
}
let open: Open | null = null
/** Counts the changes of engine, so that a slow answer for an earlier choice is thrown away */
let choice = 0

// ------------------------------------------------------------ page
const canvas = h('div', { class: 'view' })
const loading = h('p', { class: 'loading', role: 'status' }, t.loading)
const label = h('div', { class: 'label', hidden: true })
const below = h('div', { class: 'below' })
const side = h('div', { class: 'side', hidden: true })
const panel = h('aside', { class: 'panel', id: 'details', hidden: true })
const menu = engineMenu()
const engineName = h('span', {})
const engineButton = h('button', { type: 'button', class: 'pick', 'aria-haspopup': 'dialog', onclick: menu.open }, icon('engines'), engineName, icon('down'))
const listButton = h('button', { type: 'button', 'aria-controls': 'parts', 'aria-expanded': 'false', onclick: () => showList(side.hidden === true) }, icon('parts'), h('span', {}, t.nav.parts))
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
  h('header', {}, h('h1', {}, config.siteName), engineButton, h('nav', { 'aria-label': config.siteName }, listButton, dataLink)),
  h('main', {}, side, canvas, panel),
  below,
  h('footer', {}, t.footer),
  menu.dialog,
)
canvas.append(loading, label)

// ------------------------------------------------------------ pages of one engine
let redraw: () => void = () => undefined
const here = (): string => open?.id ?? config.defaultEngine

function partActions(part: PartInfo, { view: v, library }: Open): HTMLElement {
  const box = h('div', { class: 'actions' })
  const message = h('div', { role: 'status' })
  const draw = () => {
    box.replaceChildren()
    const shown = v?.find(part.id)
    if (!v || !shown) return
    const ofCar = !v.parts.has(part.id)
    const off = v.isOff(part.id)
    box.append(h('button', { type: 'button', onclick: () => {
      v.select(shown)
      if (!wide()) closePanel()
    } }, ofCar ? t.part.showCar : t.part.show))
    // The car is there to look at. Only the engine comes apart
    if (ofCar) return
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
  if (wide() || panel.hidden || panel.classList.contains('big') || !frame || frame.height === 0) return 0
  return (frame.bottom - panel.getBoundingClientRect().top) / frame.height
}

window.addEventListener('resize', () => open?.view?.stage.cover(covered()))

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
    panel.replaceChildren(close, page)
  } else if (r.page === 'data') panel.replaceChildren(close, dataPage(now.kit.data, now.library, now.kit.car?.data))
  panel.hidden = !part && r.page !== 'data'
  panel.scrollTop = 0
  now.list.select(part?.id ?? null)
  if (!panel.hidden && !wide()) showList(false)
  now.view?.stage.cover(covered())
  now.view?.select(part ? now.view.find(part.id) : null)
  if (!panel.hidden && document.activeElement !== document.body && !panel.contains(document.activeElement)) (panel.querySelector('h2') as HTMLElement).focus({ preventScroll: true })
}

async function route(): Promise<void> {
  const r = read(location.hash)
  if (open?.id === r.engine) return show(r, open)
  const turn = ++choice
  const entry = engineOf(r.engine)!
  menu.select(entry.id)
  engineName.textContent = `${entry.name} ${entry.code}`
  engineButton.setAttribute('aria-label', t.nav.engine(`${entry.name} ${entry.code}`))
  // The engine before goes completely, also from the memory of the graphics chip
  open?.view?.dispose()
  open = null
  below.replaceChildren()
  canvas.replaceChildren(loading, label)
  label.hidden = panel.hidden = true
  loading.textContent = t.loading
  try {
    const kit = await entry.load()
    if (turn !== choice) return
    const { car } = kit
    const info = new Map([...describe(kit.partIds, kit.families, { ...t.sides, ...kit.words }), ...(car?.info ?? [])])
    const partHref = (id: string) => href({ engine: entry.id, page: 'part', id })
    const library: Library = { info, fact: (id) => car?.fact(id) ?? kit.fact(id), sources: new Map([...kit.sources, ...(car?.sources ?? [])].map((s) => [s.id, s])), faults: kit.faults, basis: kit.basis, partHref }
    const now: Open = { id: entry.id, kit, library, view: null, list: partList(info, partHref, (id) => now.view?.hint(id === null ? null : now.view.find(id))) }
    open = now
    side.replaceChildren(now.list.element)
    show(read(location.hash), now)
    await start(now, turn)
  } catch (error) {
    console.error(error)
    if (turn !== choice) return
    if (!loading.isConnected) canvas.append(loading)
    loading.textContent = t.failed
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
  const box = h('p', { class: 'hint' }, window.matchMedia('(pointer: coarse)').matches ? t.hint.touch : t.hint.mouse)
  canvas.append(box)
  const end = () => {
    box.remove()
    for (const e of ['pointerdown', 'keydown', 'wheel']) window.removeEventListener(e, end)
  }
  for (const e of ['pointerdown', 'keydown', 'wheel']) window.addEventListener(e, end, { passive: true })
}

/** The car around the engine, with its body where there is one. */
async function loadCar(car: Car | undefined, load: (url: string) => Promise<Record<string, BufferGeometry>>, small: boolean) {
  if (!car) return null
  const scene = await car.scene()
  const [shapes, body] = await Promise.all([load(small ? car.model.light : car.model.full), scene.loadBody()])
  return { scene, body, model: scene.assemble(shapes) }
}

async function start(now: Open, turn: number): Promise<void> {
  if (!canDraw()) {
    loading.textContent = t.noWebgl
    // A page that was asked for stays in front of the list
    if (panel.hidden || wide()) showList(true)
    return
  }
  const { kit, library } = now
  const small = window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 760
  const [pack, { mount }] = await Promise.all([import('./core/pack'), import('./engine3d')])
  const [shapes, car] = await Promise.all([pack.loadGeometry(kit.model.light), loadCar(kit.car, pack.loadGeometry, small)])
  if (turn !== choice) return
  // A clean copy, in case the picture has to go back to the light model
  const light: Record<string, BufferGeometry> = {}
  if (!small) for (const [name, g] of Object.entries(shapes)) light[name] = g.clone()
  const view = await mount({ kit, host: canvas, below, shapes, small, car })
  if (turn !== choice) return view.dispose()
  loading.remove()
  now.view = view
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
  }
  show(read(location.hash), now)
  performance.mark('engine-ready')
  hint()
  // The full model comes when the page already works, and only where it can be drawn fast
  if (!small) {
    const full = await pack.loadGeometry(kit.model.full)
    if (turn === choice) view.useDetail(shapes, full, light)
  }
}

showList(window.innerWidth >= 1200)
void route()
