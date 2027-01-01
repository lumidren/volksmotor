import type { EngineView } from '../core/engineView'
import { styles, type FlowName, type Flows } from '../core/flows'
import type { Fact } from '../engines/types'
import { strings as t } from '../strings.en'
import { h } from './dom'
import { amount } from './factList'

/** A short piece of the line that a flow is drawn with. */
function sample(flow: FlowName): HTMLElement {
  const { colour, dash: [a, gap, b] } = styles[flow]
  const marks = b > 0 ? [[0, a], [a + gap, a + gap + b]] : [[0, a]]
  const whole = b > 0 ? a + b + gap * 2 : a + gap
  const stops = marks.flatMap(([from, to]) => [`transparent ${from}px`, `${colour} ${from}px`, `${colour} ${to}px`, `transparent ${to}px`])
  return h('span', { class: 'sample', style: `background: repeating-linear-gradient(90deg, ${stops.join(', ')}, transparent ${whole}px)`, 'aria-hidden': 'true' })
}

/** Switches for the five flows, the coolant temperature and the oil pressure. */
export function flowControls(view: EngineView, flows: Flows, fact: (id: string) => Fact) {
  const names = Object.keys(styles) as FlowName[]
  const text = h('p', { class: 'small quiet', role: 'status' })
  const buttons = new Map(names.map((f) => [f, h('button', { type: 'button', onclick: () => {
    flows.set(f, !flows.on.has(f), view)
    update()
  } }, sample(f), t.flows.names[f])]))
  const every = (on: boolean) => () => {
    for (const f of names) flows.set(f, on, view)
    update()
  }
  const [one, two, pressure] = ['thermostat-1-opens', 'thermostat-2-opens', 'oil-pressure'].map((id) => amount(fact(id))) as [string, string, string]
  let warmth = 0
  let high = false
  const coolant = [t.flows.cold(one), t.flows.warm(one, two), t.flows.hot(two)].map((label, i) => h('button', { type: 'button', onclick: () => {
    warmth = i
    view.setState({ thermostats: [i > 0 ? 1 : 0, i > 1 ? 1 : 0] })
    text.textContent = [t.flows.coldText, t.flows.warmText, t.flows.hotText][i]! + ` ${t.flows.basis}.`
    if (!flows.on.has('coolant')) flows.set('coolant', true, view)
    update()
  } }, label))
  const oil = [t.flows.low(pressure), t.flows.high(pressure)].map((label, i) => h('button', { type: 'button', onclick: () => {
    high = i === 1
    view.setState({ oilControl: i })
    text.textContent = [t.flows.lowText, t.flows.highText][i]! + ` ${t.flows.basis}.`
    if (!flows.on.has('oil')) flows.set('oil', true, view)
    update()
  } }, label))
  function update(): void {
    for (const [f, b] of buttons) b.setAttribute('aria-pressed', String(flows.on.has(f)))
    coolant.forEach((b, i) => b.setAttribute('aria-pressed', String(i === warmth)))
    oil.forEach((b, i) => b.setAttribute('aria-pressed', String((i === 1) === high)))
  }
  update()
  const group = (...c: (Node | string)[]) => h('div', { class: 'group' }, ...c)
  const element = h('div', { class: 'stack' },
    group(...buttons.values(), h('button', { type: 'button', onclick: every(true) }, t.flows.all), h('button', { type: 'button', onclick: every(false) }, t.flows.none)),
    h('div', { class: 'bar' }, group(h('span', { class: 'quiet' }, t.flows.coolant), ...coolant), group(h('span', { class: 'quiet' }, t.flows.oil), ...oil)),
    text,
    h('p', { class: 'small quiet' }, `${t.flows.note} ${t.flows.dotted}`),
  )
  return { element, update }
}
