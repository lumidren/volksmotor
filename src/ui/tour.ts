import type { EngineView } from '../core/engineView'
import type { Group } from '../engines/info'
import { strings as t } from '../strings.en'
import { h } from './dom'
import { icon } from './icons'

export interface TourTools {
  view: EngineView
  /** Name of the engine, such as 3.2 VR6 */
  name: string
  /** Turns the lines for air, fuel, oil, coolant and exhaust gas on or off */
  flows(on: boolean): void
  /** Lights one system in the x-ray */
  light(group: Group): void
  wake(): void
}

/** A short walk through the engine. Each step sets the view itself, and everything stays free to touch. */
export function tour({ view, name, flows, light, wake }: TourTools, ended: () => void) {
  const idle = (rpm: number) => {
    wake()
    if (!view.drive.turning || view.drive.state === 'stopping') view.startEngine()
    view.drive.target = rpm
  }
  const acts: Record<keyof typeof t.tour.steps, () => void> = {
    car: () => view.setMode('car'),
    engine: () => view.setMode('alone'),
    run: () => {
      view.setMode('glass')
      idle(900)
    },
    cut: () => {
      view.setMode('cut')
      idle(900)
    },
    timing: () => {
      view.setMode('glass')
      light('timing')
    },
    flows: () => {
      view.setMode('glass')
      flows(true)
    },
    apart: () => {
      view.stopEngine()
      view.setMode('apart')
    },
    end: () => view.setMode('alone'),
  }
  const steps = Object.keys(acts) as (keyof typeof acts)[]
  let now = 0
  const title = h('h2', { tabindex: -1 })
  const text = h('p', {})
  const marks = steps.map(() => h('i', {}))
  const count = h('span', { class: 'small quiet' })
  const back = h('button', { type: 'button', onclick: () => go(now - 1) }, t.tour.back)
  const next = h('button', { type: 'button', class: 'main', onclick: () => (now === steps.length - 1 ? end() : go(now + 1)) })
  const element = h('section', { class: 'tour', 'aria-label': t.tour.title },
    h('div', { class: 'tour-marks', 'aria-hidden': 'true' }, ...marks),
    h('button', { type: 'button', class: 'plain-icon tour-close', 'aria-label': t.tour.end, title: t.tour.end, onclick: () => end() }, icon('close')),
    title, text, h('div', { class: 'tour-foot' }, count, back, next))
  function go(i: number): void {
    now = Math.min(steps.length - 1, Math.max(0, i))
    const key = steps[now]!
    flows(false)
    acts[key]()
    title.textContent = t.tour.steps[key].title(name)
    text.textContent = t.tour.steps[key].text
    marks.forEach((m, k) => m.classList.toggle('on', k <= now))
    count.textContent = t.tour.count(now + 1, steps.length)
    back.hidden = now === 0
    next.textContent = now === steps.length - 1 ? t.tour.done : t.tour.next
    title.focus({ preventScroll: true })
  }
  function end(): void {
    element.remove()
    flows(false)
    view.stopEngine()
    ended()
    view.setMode('alone')
  }
  return { element, start: () => go(0), end }
}
