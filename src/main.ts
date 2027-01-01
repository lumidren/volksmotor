import '@fontsource/barlow/400.css'
import '@fontsource/barlow/500.css'
import '@fontsource/barlow/600.css'
import './style.css'
import { Box3 } from 'three'
import { config } from './config'
import { meshesOf } from './core/model'
import { loadGeometry } from './core/pack'
import geometryUrl from './engines/blf/generated/geometry.bin?url'
import { facts } from './engines/blf/facts'
import { sources } from './engines/blf/sources'
import { strings as t } from './strings.en'
import { h } from './ui/dom'
import { factList } from './ui/factList'

/** Facts that set the size of what is on screen. */
const modelled = ['bore', 'bore-honed', 'stroke', 'displacement', 'compression', 'piston-diameter', 'crankpin-diameter', 'firing-order', 'block-material', 'main-cap-warning']

document.title = `${config.siteName}, ${t.engineTitle}`
const view = h('div', { class: 'view' })
const controls = h('div', { class: 'controls' })
const loading = h('p', { class: 'loading', role: 'status' }, t.loading)
view.append(loading)

const panel = h('aside', { class: 'panel', id: 'measurements', 'aria-label': t.facts.title },
  h('div', { class: 'panel-head' }, h('h2', {}, t.facts.title), h('button', { type: 'button', onclick: () => show(false) }, t.facts.hide)),
  h('p', {}, t.facts.intro),
  h('h3', {}, t.facts.documented),
  factList(facts.filter((f) => modelled.includes(f.id)), sources),
  h('h3', {}, t.facts.estimated),
  factList(facts.filter((f) => f.trust === 'estimated'), sources),
)
const toggle = h('button', { type: 'button', 'aria-controls': 'measurements', onclick: () => show(panel.hidden !== false) }, t.facts.show)
function show(open: boolean): void {
  panel.hidden = !open
  toggle.setAttribute('aria-expanded', String(open))
}

document.querySelector('#app')!.append(
  h('header', {}, h('div', {}, h('h1', {}, config.siteName), h('p', {}, t.engineTitle), h('p', { class: 'quiet' }, t.stage)), toggle),
  h('main', {}, view, panel),
  controls,
  h('footer', {}, t.footer),
)
show(window.innerWidth >= 1200)

const canDraw = () => {
  try {
    return document.createElement('canvas').getContext('webgl2') !== null
  } catch {
    return false
  }
}

async function start(): Promise<void> {
  if (!canDraw()) {
    loading.textContent = t.noWebgl
    show(true)
    return
  }
  const [shapes, { assemble, floorY }, { Viewer }] = await Promise.all([
    loadGeometry(geometryUrl),
    import('./engines/blf/build'),
    import('./ui/viewer'),
  ])
  const model = assemble(shapes as Parameters<typeof assemble>[0])
  const range = new Box3()
  for (const mesh of model.parts.flatMap(meshesOf)) range.expandByObject(mesh)
  loading.remove()
  const viewer = new Viewer(view, controls, model, range, floorY)
  performance.mark('engine-ready')

  if (import.meta.env.DEV) {
    Object.assign(window, {
      volksmotor: {
        viewer,
        model,
        angle: (d: number) => viewer.setAngle(d),
        view: (v: Parameters<typeof viewer.setView>[0]) => viewer.setView(v),
        cut: (axis: 'x' | 'y' | 'z' | null, at = 0, side: 1 | -1 = 1) => viewer.setCut(axis === null ? null : { axis, at, side }),
        draw: () => viewer.stage.renderNow(),
        info: () => ({ ...viewer.stage.renderer.info.render, ready: performance.getEntriesByName('engine-ready')[0]?.startTime }),
      },
    })
  }
}
start().catch((error: unknown) => {
  console.error(error)
  if (!loading.isConnected) view.append(loading)
  loading.textContent = t.failed
  show(true)
})
