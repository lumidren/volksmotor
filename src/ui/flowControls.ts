import type { EngineView } from '../core/engineView'
import { styles, type FlowName, type Flows } from '../core/flows'
import type { FlowSpec } from '../engines/kit'
import { strings as t } from '../strings.en'
import { h } from './dom'

/** A short piece of the line that a flow is drawn with. */
function sample(flow: FlowName): HTMLElement {
  const { colour, dash: [a, gap, b] } = styles[flow]
  const marks = b > 0 ? [[0, a], [a + gap, a + gap + b]] : [[0, a]]
  const whole = b > 0 ? a + b + gap * 2 : a + gap
  const stops = marks.flatMap(([from, to]) => [`transparent ${from}px`, `${colour} ${from}px`, `${colour} ${to}px`, `transparent ${to}px`])
  return h('span', { class: 'sample', style: `background: repeating-linear-gradient(90deg, ${stops.join(', ')}, transparent ${whole}px)`, 'aria-hidden': 'true' })
}

/** Switches for the flows, and the states this engine has, such as its coolant temperatures. */
export function flowControls(view: EngineView, flows: Flows, spec: FlowSpec) {
  const names = Object.keys(styles) as FlowName[]
  const text = h('p', { class: 'small quiet', role: 'status' })
  const buttons = new Map(names.map((f) => [f, h('button', { type: 'button', onclick: () => {
    flows.set(f, !flows.on.has(f), view)
    update()
  } }, sample(f), t.flows.names[f])]))
  const chosen = spec.groups.map(() => 0)
  const groups = spec.groups.map((g, i) => ({
    flow: g.flow,
    title: g.title,
    buttons: g.states.map((s, k) => h('button', { type: 'button', onclick: () => {
      chosen[i] = k
      view.setState(s.state)
      text.textContent = s.text
      if (!flows.on.has(g.flow)) flows.set(g.flow, true, view)
      update()
    } }, s.label)),
  }))
  const boxes = groups.map((g) => h('div', { class: 'group' }, h('span', { class: 'quiet' }, g.title), ...g.buttons))
  function update(): void {
    for (const [f, b] of buttons) b.setAttribute('aria-pressed', String(flows.on.has(f)))
    groups.forEach((g, i) => {
      g.buttons.forEach((b, k) => b.setAttribute('aria-pressed', String(k === chosen[i])))
      // A choice only matters while its flow is on
      boxes[i]!.hidden = !flows.on.has(g.flow)
    })
  }
  update()
  return {
    element: h('div', { class: 'stack' }, h('div', { class: 'group' }, ...buttons.values()), ...boxes, text, h('p', { class: 'small quiet' }, `${t.flows.note} ${spec.note}`)),
    update,
    any: () => flows.on.size > 0,
    first: () => {
      for (const f of names) flows.set(f, true, view)
      update()
    },
    none: () => {
      for (const f of names) flows.set(f, false, view)
      update()
    },
  }
}
