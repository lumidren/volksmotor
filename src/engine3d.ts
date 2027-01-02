import type { BufferGeometry } from 'three'
import { Bay } from './core/bay'
import { EngineView } from './core/engineView'
import { Fire } from './core/fire'
import { Flows } from './core/flows'
import { Smoke } from './core/smoke'
import { Sound } from './core/sound'
import type { PartInfo } from './engines/info'
import type { EngineKit } from './engines/kit'
import { strings as t } from './strings.en'
import { controls } from './ui/controls'
import { h } from './ui/dom'
import { flowControls } from './ui/flowControls'
import { icon } from './ui/icons'

export interface Setup {
  kit: EngineKit
  info: ReadonlyMap<string, PartInfo>
  host: HTMLElement
  below: HTMLElement
  shapes: Record<string, BufferGeometry>
  small: boolean
}

/** Builds the 3D view with its controls. Loaded only where WebGL works. */
export async function mount({ kit, info, host, below, shapes, small }: Setup) {
  const m = await kit.mechanics()
  const view = new EngineView(host, m.assemble(shapes), m.removal, kit.idle, m.floorY, small, m.flapsClosed, m.best, m.intake)
  const { stage } = view
  const sound = new Sound(kit.order)
  const flows = new Flows(stage.scene, m.runs, m.opening)
  const bar = controls(view, sound, kit.order, kit.maxRpm, flowControls(view, flows, m.flows), info)
  below.append(bar.element)
  host.append(corner(view), bar.cluster)
  const canvas = stage.renderer.domElement
  canvas.tabIndex = 0
  canvas.setAttribute('role', 'application')
  canvas.setAttribute('aria-label', t.canvasLabel)
  canvas.addEventListener('keydown', (e) => key(view, e))
  const bay = new Bay(stage.scene, m.buildBay())
  view.extras.push(
    flows,
    {
      update: (v) => {
        sound.follow(v.drive, v.paused)
        if (v.drive.state === 'off') sound.rest()
        return false
      },
      dispose: () => sound.dispose(),
    },
    new Fire(stage.scene, m.chambers, kit.order, (c, d) => m.crownAt(c, d)),
    ...m.exhaustOutlets.map((o) => new Smoke(stage.scene, o.at, o.towards, kit.order, o.cylinders)),
    bay,
  )
  view.smokeVisible = false
  view.bay = bay
  view.inCar = true
  stage.setFloorVisible(false)
  stage.setLight(true)
  stage.surroundings = m.surroundings
  stage.controls.maxPolarAngle = 1.5
  bar.update()
  stage.resize()
  stage.view('bay', true)
  stage.touchShadows()
  // Shaders are prepared before the first picture, so nothing stutters later
  await stage.renderer.compileAsync(stage.scene, stage.camera)
  if (import.meta.env.DEV) {
    Object.assign(window, {
      volksmotor: {
        view, model: view.model,
        angle: (d: number) => view.setAngle(d),
        cut: (axis: 'x' | 'y' | 'z' | null, at = 0, side: 1 | -1 = 1) => view.setCut(axis === null ? null : { axis, at, side }),
        draw: () => stage.renderNow(),
        info: () => ({ ...stage.renderer.info.render, ready: performance.getEntriesByName('engine-ready')[0]?.startTime }),
      },
    })
  }
  return { view, bar, wake: () => sound.wake() }
}

/** Buttons in the corner of the picture: directions to look from, and the full screen. */
function corner(view: EngineView): HTMLElement {
  const sides = (['start', 'front', 'back', 'intake', 'exhaust', 'top'] as const).map((name) => h('button', { type: 'button', onclick: () => {
    view.setView(name)
    box.open = false
  } }, t.views[name]))
  const box = h('details', { class: 'pop' }, h('summary', {}, icon('view'), h('span', {}, t.views.title)), h('div', { class: 'pop-list' }, ...sides))
  const root = h('div', { class: 'corner' }, box)
  if (document.fullscreenEnabled) {
    root.append(h('button', { type: 'button', class: 'plain-icon', 'aria-label': t.run.full, title: t.run.full, onclick: () => {
      void (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen())
    } }, icon('full')))
  }
  view.extras.push({ update: () => false, dispose: () => root.remove() })
  return root
}

function key(view: EngineView, e: KeyboardEvent): void {
  const { stage } = view
  const turn = 0.12
  const move = (x: number, y: number) => (e.shiftKey ? stage.pan(x, y) : stage.nudge(-x * turn, -y * turn, 1))
  const act: Record<string, () => void> = {
    ArrowLeft: () => move(1, 0),
    ArrowRight: () => move(-1, 0),
    ArrowUp: () => move(0, 1),
    ArrowDown: () => move(0, -1),
    '+': () => stage.nudge(0, 0, 0.9),
    '=': () => stage.nudge(0, 0, 0.9),
    '-': () => stage.nudge(0, 0, 1.1),
    '0': () => view.setView(view.inCar ? 'bay' : 'start'),
    ' ': () => (view.drive.turning ? view.setPaused(!view.paused) : undefined),
  }
  const action = act[e.key]
  if (!action) return
  e.preventDefault()
  action()
}
