import type { EngineView } from '../core/engineView'
import { styles, type FlowName, type Flows } from '../core/flows'
import type { Switch } from '../engines/engine'
import type { Fact } from '../engines/types'
import { engineId } from '../route'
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

/** Switches for the five flows, and for what changes their way, such as the coolant temperature. */
export function flowControls(view: EngineView, flows: Flows, switches: readonly Switch[], fact: (id: string) => Fact) {
  const names = Object.keys(styles) as FlowName[]
  const words = t.engines[engineId]
  const text = h('p', { class: 'small quiet', role: 'status' })
  const buttons = new Map(names.map((f) => [f, h('button', { type: 'button', onclick: () => {
    flows.set(f, !flows.on.has(f), view)
    update()
  } }, sample(f), t.flows.names[f])]))
  const every = (on: boolean) => () => {
    for (const f of names) flows.set(f, on, view)
    update()
  }
  const sets = switches.map(({ flow, facts, states }) => {
    const said = words.switches[flow]!
    const values = facts.map((id) => amount(fact(id)))
    const set = { chosen: 0, title: said.title, buttons: states.map((state, i) => h('button', { type: 'button', onclick: () => {
      set.chosen = i
      view.setState(state)
      text.textContent = `${said.texts[i]!} ${words.flowBasis}.`
      if (!flows.on.has(flow)) flows.set(flow, true, view)
      update()
    } }, said.labels(values)[i]!)) }
    return set
  })
  function update(): void {
    for (const [f, b] of buttons) b.setAttribute('aria-pressed', String(flows.on.has(f)))
    for (const s of sets) s.buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(i === s.chosen)))
  }
  update()
  const group = (...c: (Node | string)[]) => h('div', { class: 'group' }, ...c)
  const element = h('div', { class: 'stack' },
    group(...buttons.values(), h('button', { type: 'button', onclick: every(true) }, t.flows.all), h('button', { type: 'button', onclick: every(false) }, t.flows.none)),
    h('div', { class: 'bar' }, ...sets.map((s) => group(h('span', { class: 'quiet' }, s.title), ...s.buttons))),
    text,
    h('p', { class: 'small quiet' }, `${t.flows.note} ${t.flows.dotted}`),
  )
  return { element, update }
}
