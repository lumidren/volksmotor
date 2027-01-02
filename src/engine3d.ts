import type { BufferGeometry } from 'three'
import { EngineView } from './core/engineView'
import { Fire } from './core/fire'
import { Bay } from './core/bay'
import { CarView } from './core/carView'
import { Flows } from './core/flows'
import { Smoke } from './core/smoke'
import { Sound } from './core/sound'
import type { CarBody, CarModel, CarScene } from './cars/car'
import type { EngineScene } from './engines/engine'
import type { Fact } from './engines/types'
import { strings as t } from './strings.en'
import { carControls } from './ui/carControls'
import { controls } from './ui/controls'
import { h } from './ui/dom'
import { flowControls } from './ui/flowControls'

export interface Setup {
  host: HTMLElement
  below: HTMLElement
  scene: EngineScene
  fact(id: string): Fact
  shapes: Record<string, BufferGeometry>
  small: boolean
  idle: number
  order: readonly number[]
  car: { model: CarModel; body: CarBody | null; scene: CarScene } | null
}

/** Builds the 3D view with its controls. Loaded only where WebGL works. */
export async function mount({ host, below, scene, fact, shapes, small, idle, order, car }: Setup): Promise<EngineView> {
  const view = new EngineView(host, scene.assemble(shapes), scene.removal, idle, scene.floorY, small, scene.intakeSide, scene.chambers[0]!.x)
  const sound = new Sound()
  const flows = new Flows(view.stage.scene, scene.runs, scene.opening)
  view.extras.push(flows)
  const whole = car ? new CarView(view, car.model, car.body, car.scene.buildBay(), scene.runs.filter((r) => r.flow === 'fuel'), scene.opening) : null
  view.car = whole
  if (whole) view.extras.push(whole)
  const carBar = whole ? carControls(view, whole) : null
  const places = (['car', 'bay', 'alone'] as const).filter((p) => p !== 'car' || whole)
  const place = places.map((p) => h('button', { type: 'button', onclick: () => view.setPlace(p) }, t.place[p]))
  const flowBar = flowControls(view, flows, scene.switches, fact)
  const bar = controls(view, sound, order, flowBar.element, h('div', { class: 'group' }, h('span', { class: 'quiet' }, t.place.title), ...place, h('p', { class: 'small quiet' }, t.place.note)), carBar?.element ?? null, () => {
    place.forEach((b, i) => b.setAttribute('aria-pressed', String(places[i] === view.place)))
    carBar?.update()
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
  view.extras.push(new Fire(view.stage.scene, scene.chambers, order, scene.crownAt), new Smoke(view.stage.scene, scene.exhaustOutlet.at, scene.exhaustOutlet.towards, order))
  const bay = new Bay(view.stage.scene, scene.buildBay())
  view.stage.surroundings = scene.surroundings
  view.extras.push(bay)
  view.bay = bay
  // A car with its body is the best start. Without it, the engine bay is
  view.place = whole?.body ? 'car' : 'bay'
  view.arrange()
  view.home(true)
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
    '0': () => view.home(),
    ' ': () => (view.drive.turning ? view.setPaused(!view.paused) : undefined),
  }
  const action = act[e.key]
  if (!action) return
  e.preventDefault()
  action()
}
