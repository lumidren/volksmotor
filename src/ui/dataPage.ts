import type { Car } from '../cars/car'
import type { DataSpec } from '../engines/kit'
import type { Fault } from '../engines/info'
import { strings as t } from '../strings.en'
import { fill, missing, sourceLink, type Library } from './details'
import { h } from './dom'
import { amount } from '../engines/types'
import { factRow } from './factList'

const NS = 'http://www.w3.org/2000/svg'
function svg(tag: string, props: Record<string, string | number>, ...children: (Node | string)[]): SVGElement {
  const e = document.createElementNS(NS, tag)
  for (const [k, v] of Object.entries(props)) e.setAttribute(k, String(v))
  e.append(...children)
  return e
}

type Curves = NonNullable<DataSpec['curves']>

/** One line over engine speed. Two measures get two charts, because they have different scales. */
function chart(points: Curves['points'], title: string, unit: string, column: 1 | 2, top: number, step: number) {
  const [w, ht, left, right, up, down] = [560, 220, 44, 16, 14, 30]
  const from = points[0]![0]
  const to = points.at(-1)![0]
  const x = (rpm: number) => left + ((rpm - from) / (to - from)) * (w - left - right)
  const y = (v: number) => ht - down - (v / top) * (ht - up - down)
  const root = svg('svg', { viewBox: `0 0 ${w} ${ht}`, role: 'img', 'aria-label': `${title}. ${t.data.curveLabel}` })
  for (let v = 0; v <= top; v += step) root.append(svg('line', { x1: left, x2: w - right, y1: y(v), y2: y(v), class: 'grid' }), svg('text', { x: left - 8, y: y(v) + 4, 'text-anchor': 'end' }, String(v)))
  for (let r = Math.ceil(from / 1000) * 1000; r <= to; r += 1000) root.append(svg('text', { x: x(r), y: ht - 8, 'text-anchor': 'middle' }, String(r)))
  root.append(svg('polyline', { points: points.map((p) => `${x(p[0])},${y(p[column])}`).join(' '), class: 'line' }))
  const mark = svg('line', { y1: up, y2: ht - down, class: 'mark' })
  const dot = svg('circle', { r: 4.5, class: 'dot' })
  root.append(mark, dot)
  const reading = h('output', { class: 'quiet' })
  const show = (i: number) => {
    const p = points[i]!
    mark.setAttribute('x1', String(x(p[0])))
    mark.setAttribute('x2', String(x(p[0])))
    dot.setAttribute('cx', String(x(p[0])))
    dot.setAttribute('cy', String(y(p[column])))
    reading.textContent = t.data.at(p[column], unit, p[0])
  }
  const nearest = (clientX: number) => {
    const r = root.getBoundingClientRect()
    const rpm = from + (((clientX - r.left) / r.width) * w - left) / ((w - left - right) / (to - from))
    return points.reduce((best, p, i) => (Math.abs(p[0] - rpm) < Math.abs(points[best]![0] - rpm) ? i : best), 0)
  }
  return { show, nearest, root, element: h('figure', {}, h('figcaption', {}, h('b', {}, title), reading), root) }
}

function graphs(curves: Curves, lib: Library): HTMLElement {
  const both = [chart(curves.points, t.data.power, 'kW', 1, curves.kwTop, curves.kwTop / 3), chart(curves.points, t.data.torque, 'Nm', 2, curves.nmTop, curves.nmTop / 3)]
  const show = (i: number) => both.forEach((c) => c.show(i))
  for (const c of both) c.root.addEventListener('pointermove', (e) => show(c.nearest((e as PointerEvent).clientX)))
  show(curves.points.findIndex((p) => p[0] === curves.start))
  return h('div', { class: 'curves' }, ...both.map((c) => c.element),
    h('p', { class: 'basis' }, curves.note),
    h('details', { class: 'table' }, h('summary', {}, t.data.table), h('table', {},
      h('thead', {}, h('tr', {}, ...[t.data.speed, t.data.power, t.data.torque].map((s) => h('th', { scope: 'col' }, s)))),
      h('tbody', {}, ...curves.points.map(([r, kw, nm]) => h('tr', {}, h('td', {}, `${r} rpm`), h('td', {}, `${kw} kW`), h('td', {}, `${nm} Nm`)))))),
    h('ul', { class: 'sources' }, sourceLink(lib.sources.get(curves.source)!)),
  )
}

/** Everything about the whole engine. Works without the 3D view. */
export function dataPage(data: DataSpec, lib: Library, car?: Car['data']): HTMLElement {
  const { compared } = data
  const rows = (ids: readonly string[]) => h('dl', { class: 'facts' }, ...ids.map((id) => factRow(lib.fact(id), lib.sources)))
  const section = (title: string, ...children: (Node | string)[]) => h('section', {}, h('h3', {}, title), ...children)
  const fault = (f: Fault) => h('li', {}, fill(f.text, lib), h('span', { class: 'small quiet' }, [...new Set(f.sources.map((s) => lib.sources.get(s)!.publisher))].join('; ')))
  const cell = (id: string | null) => {
    if (id === null) return h('td', {}, missing())
    const f = lib.fact(id)
    return h('td', {}, amount(f), h('span', { class: 'small quiet' }, t.trust[f.trust]))
  }
  return h('article', { class: 'data' },
    h('h2', { tabindex: -1 }, t.data.title),
    section(t.data.core, rows(data.core)),
    section(t.data.curves, data.curves ? graphs(data.curves, lib) : missing()),
    section(t.data.cars, h('p', { class: 'warning' }, data.carWarning), rows(data.cars)),
    ...(car ? [section(car.title, rows(car.facts))] : []),
    ...(compared ? [section(compared.title, h('div', { class: 'wide' }, h('table', {},
      h('thead', {}, h('tr', {}, h('th', {}), ...compared.codes.map((c) => h('th', { scope: 'col' }, c)))),
      h('tbody', {}, ...compared.rows.map((r) => h('tr', {}, h('th', { scope: 'row' }, r.label), ...r.facts.map(cell)))))))] : []),
    section(t.data.faults, h('p', { class: 'basis' }, t.part.reported), h('ul', { class: 'plain' }, ...Object.values(lib.faults).map(fault))),
    section(t.data.workshop, h('p', { class: 'warning' }, t.workshop),
      ...data.workshop.flatMap((w) => [h('h4', {}, w.title), ...(w.note ? [h('p', {}, w.note)] : []), rows(w.facts)])),
    section(t.part.sources, h('ul', { class: 'sources' }, ...[...lib.sources.values()].map(sourceLink))),
  )
}
