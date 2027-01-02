import { strings as t } from '../strings.en'

const NS = 'http://www.w3.org/2000/svg'
const svg = (tag: string, props: Record<string, string | number>, ...children: (Node | string)[]): SVGElement => {
  const e = document.createElementNS(NS, tag)
  for (const [k, v] of Object.entries(props)) e.setAttribute(k, String(v))
  e.append(...children)
  return e
}
const FROM = -125
const TO = 125

/** Rev counter. Its scale ends where the speed control ends. That is a limit of this page, not of the engine. */
export function gauge(max: number) {
  const at = (rpm: number) => FROM + (Math.min(max * 1.05, Math.max(0, rpm)) / max) * (TO - FROM)
  const place = (rpm: number, r: number) => {
    const a = (at(rpm) * Math.PI) / 180
    return [60 + r * Math.sin(a), 60 - r * Math.cos(a)] as const
  }
  const root = svg('svg', { viewBox: '0 0 120 108', class: 'gauge', 'aria-hidden': 'true' })
  const arc = (r: number, a: number, b: number) => {
    const [x1, y1] = place(a, r)
    const [x2, y2] = place(b, r)
    return `M${x1} ${y1}A${r} ${r} 0 ${at(b) - at(a) > 180 ? 1 : 0} 1 ${x2} ${y2}`
  }
  root.append(svg('path', { d: arc(54, 0, max), class: 'rim' }))
  for (let v = 0; v <= max; v += 250) {
    const big = v % 1000 === 0
    const [x1, y1] = place(v, 54)
    const [x2, y2] = place(v, big ? 46 : 50)
    root.append(svg('line', { x1, y1, x2, y2, class: big ? 'big' : 'tick' }))
    if (big) {
      const [x, y] = place(v, 37)
      root.append(svg('text', { x, y: y + 3.6, 'text-anchor': 'middle' }, String(v / 1000)))
    }
  }
  const needle = svg('g', { class: 'needle' }, svg('path', { d: 'M58.4 66 L59.3 15 h1.4 L61.600 66z' }), svg('circle', { cx: 60, cy: 60, r: 5 }))
  const number = svg('text', { x: 60, y: 90, 'text-anchor': 'middle', class: 'number' }, '0')
  root.append(needle, number, svg('text', { x: 60, y: 101, 'text-anchor': 'middle', class: 'unit' }, t.run.unit))
  let last = -1
  return {
    element: root,
    show(rpm: number): void {
      needle.setAttribute('transform', `rotate(${at(rpm).toFixed(1)} 60 60)`)
      const shown = Math.round(rpm / 10) * 10
      if (shown !== last) number.textContent = String((last = shown))
    },
  }
}
