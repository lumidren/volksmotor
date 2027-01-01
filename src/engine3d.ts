import { Box3, Vector3, type BufferGeometry } from 'three'
import { EngineView } from './core/engineView'
import { Fire } from './core/fire'
import { Bay } from './core/bay'
import { Flows } from './core/flows'
import { Smoke } from './core/smoke'
import { Sound } from './core/sound'
import { buildBay } from './engines/blf/bay'
import { assemble, floorY } from './engines/blf/build'
import { chambers, crownAt, exhaustOutlet } from './engines/blf/effects'
import { fact } from './engines/blf/facts'
import { opening, runs } from './engines/blf/flows'
import { removal } from './engines/blf/removal'
import type { Shapes } from './engines/blf/build/shapes'
import { strings as t } from './strings.en'
import { controls } from './ui/controls'
import { h } from './ui/dom'
import { flowControls } from './ui/flowControls'

export interface Setup {
  host: HTMLElement
  below: HTMLElement
  shapes: Record<string, BufferGeometry>
  small: boolean
  idle: number
  order: readonly number[]
}

/** Builds the 3D view with its controls. Loaded only where WebGL works. */
export async function mount({ host, below, shapes, small, idle, order }: Setup): Promise<EngineView> {
  const view = new EngineView(host, assemble(shapes as Shapes), removal, idle, floorY, small)
  const sound = new Sound()
  const flows = new Flows(view.stage.scene, runs, opening)
  view.extras.push(flows)
  const place = [true, false].map((car) => h('button', { type: 'button', onclick: () => view.setPlace(car) }, car ? t.place.car : t.place.alone))
  const flowBar = flowControls(view, flows, fact)
  const bar = controls(view, sound, order, flowBar.element, h('div', { class: 'group' }, h('span', { class: 'quiet' }, t.place.title), ...place, h('p', { class: 'small quiet' }, t.place.note)), () => {
    place.forEach((b, i) => b.setAttribute('aria-pressed', String((i === 0) === view.inCar)))
    flowBar.update()
  })
  below.append(bar.element)
  const canvas = view.stage.renderer.domElement
  canvas.tabIndex = 0
  canvas.setAttribute('role', 'application')
  canvas.setAttribute('aria-label', t.canvasLabel)
  canvas.addEventListener('keydown', (e) => key(view, e))
  view.extras.push({
    update: (v) => {
      sound.follow(v.drive, v.paused)
      if (v.drive.state === 'off') sound.rest()
      return false
    },
  })
  view.extras.push(new Fire(view.stage.scene, chambers, order, crownAt), new Smoke(view.stage.scene, exhaustOutlet.at, exhaustOutlet.towards, order))
  const bay = new Bay(view.stage.scene, buildBay())
  view.smokeVisible = false
  view.stage.setFloorVisible(false)
  view.stage.setLight(true)
  view.stage.surroundings = new Box3(new Vector3(-520, 60, -560), new Vector3(640, 700, 430))
  view.stage.view('bay', true)
  view.stage.touchShadows()
  view.extras.push(bay)
  view.bay = bay
  view.inCar = true
  view.stage.controls.maxPolarAngle = 1.5
  bar.update()
  // Shaders are prepared before the first picture, so nothing stutters later
  await view.stage.renderer.compileAsync(view.stage.scene, view.stage.camera)
  if (import.meta.env.DEV) {
    Object.assign(window, {
      volksmotor: {
        view, model: view.model,
        angle: (d: number) => view.setAngle(d),
        cut: (axis: 'x' | 'y' | 'z' | null, at = 0, side: 1 | -1 = 1) => view.setCut(axis === null ? null : { axis, at, side }),
        draw: () => view.stage.renderNow(),
        info: () => ({ ...view.stage.renderer.info.render, ready: performance.getEntriesByName('engine-ready')[0]?.startTime }),
      },
    })
  }
  return view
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
