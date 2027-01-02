import { Vector3 } from 'three'
import type { Focus } from '../cars/car'
import type { CarView, Look } from '../core/carView'
import type { EngineView } from '../core/engineView'
import { strings as t } from '../strings.en'
import { h } from './dom'

/** From where each place in the car is seen */
const from: Record<Focus, Vector3> = {
  car: new Vector3(0.66, 0.24, 1), engine: new Vector3(0.05, 0.95, 1), front: new Vector3(0.95, 0.42, 0.9), rear: new Vector3(0.8, 0.5, -1), fuel: new Vector3(-0.95, 0.75, -0.45),
}

/** The corners of a wide box are empty, so these views can go closer */
const closer: Partial<Record<Focus, number>> = { front: 0.74, rear: 0.74, fuel: 0.84 }

/** Buttons and sliders for the whole car. */
export function carControls(view: EngineView, car: CarView) {
  const button = (label: string, act: () => void) => h('button', { type: 'button', onclick: act }, label)
  const group = (...c: (Node | string)[]) => h('div', { class: 'group' }, ...c)
  const enter = () => {
    if (view.place !== 'car') view.setPlace('car')
  }
  const go = (focus: Focus) => {
    // Without the body there is no bonnet to open, but there is the plain engine bay
    if (focus === 'engine' && !car.body) return view.setPlace('bay')
    view.setPlace('car', false)
    car.hoodOpen = false
    if (focus === 'engine') car.setHood(true)
    else car.setLook(focus === 'car' ? 'solid' : 'clear')
    if (focus === 'fuel') car.flows.set('fuel', true, view)
    view.stage.look(from[focus], car.boxOf(focus), false, closer[focus] ?? 1)
    view.changed()
  }
  const places = (['car', 'engine', 'front', 'rear', 'fuel'] as const).map((f) => button(t.car.places[f], () => go(f)))
  const looks = new Map((car.body ? (['solid', 'clear', 'off'] as const) : (['clear', 'off'] as const)).map((l: Look) => [l, button(t.car.looks[l], () => {
    enter()
    car.setLook(l)
  })]))
  const hood = button(t.car.hood, () => {
    enter()
    car.setHood(!car.hoodOpen)
  })
  const flow = button(t.car.flow, () => {
    enter()
    car.flows.set('fuel', !car.flows.on.has('fuel'), view)
    view.changed()
  })
  const slider = (label: string, min: number, max: number, change: (n: number) => void) => {
    const input = h('input', { type: 'range', min, max, step: 1, value: 0, 'aria-label': label })
    input.addEventListener('input', () => {
      enter()
      change(Number(input.value))
    })
    return { input, box: h('label', { class: 'slider' }, h('span', {}, label), input) }
  }
  const travel = slider(t.car.travel, -car.model.travel, car.model.travel, (n) => car.move(n, car.steer))
  const steer = slider(t.car.steer, -100, 100, (n) => car.move(car.travel, -n / 100))
  const way = h('output', { class: 'reading' })
  const move = group(travel.box, way, steer.box)
  move.classList.add('sliders')
  const element = h('div', { class: 'bar' },
    group(h('span', { class: 'quiet' }, t.car.show), ...places),
    group(h('span', { class: 'quiet' }, t.car.body), ...looks.values(), ...(car.body ? [hood] : []), flow),
    move,
  )
  const press = (b: HTMLElement, on: boolean) => b.setAttribute('aria-pressed', String(on))
  function update(): void {
    const here = view.place === 'car'
    for (const [l, b] of looks) press(b, here && car.look === l)
    press(hood, here && car.hoodOpen)
    press(flow, here && car.flows.on.has('fuel'))
    travel.input.value = String(car.travel)
    way.textContent = `${car.travel > 0 ? '+' : ''}${car.travel} mm`
    steer.input.value = String(Math.round(-car.steer * 100))
  }
  update()
  return { element, update, note: car.body ? t.car.note : t.car.noBody }
}
