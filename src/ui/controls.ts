import { config } from '../config'
import type { Sound } from '../core/sound'
import type { EngineView } from '../core/engineView'
import { strokeOf } from '../core/kinematics'
import type { CutAxis } from '../core/section'
import { strings as t } from '../strings.en'
import { h } from './dom'

type Tab = keyof typeof t.tabs

/** Everything below the picture. One row that is always there, and one row for the chosen topic. */
export function controls(view: EngineView, sound: Sound, order: readonly number[], flows: HTMLElement, place: HTMLElement, car: HTMLElement | null, more: () => void) {
  const slider = (label: string, min: number, max: number, step: number, value: number, change: (n: number) => void) => {
    const input = h('input', { type: 'range', min, max, step, value, 'aria-label': label })
    input.addEventListener('input', () => change(Number(input.value)))
    return { input, box: h('label', { class: 'slider' }, h('span', {}, label), input) }
  }
  const button = (label: string, act: () => void, extra: Record<string, string> = {}) => h('button', { type: 'button', ...extra, onclick: act }, label)
  const group = (...children: (Node | string)[]) => h('div', { class: 'group' }, ...children)

  // Always there: start, speed and the topics
  const start = button(t.run.start, () => {
    if (view.drive.turning && view.drive.state !== 'stopping') view.stopEngine()
    else {
      sound.wake()
      view.startEngine()
    }
  }, { class: 'start' })
  const speed = slider(t.run.rpm, 0, config.maxControlRpm, 50, 0, (n) => {
    view.drive.target = n
    view.stage.invalidate()
  })
  const reading = h('output', { class: 'reading wide' }, t.run.still)
  const fps = h('output', { class: 'reading small quiet' })
  const tabs = new Map<Tab, { button: HTMLButtonElement; row: HTMLElement }>()
  let open: Tab | null = null
  const show = (tab: Tab | null) => {
    open = tab
    for (const [name, { button: b, row }] of tabs) {
      b.setAttribute('aria-expanded', String(name === open))
      row.hidden = name !== open
    }
    view.stage.resize()
  }

  // Run
  const pause = button(t.run.pause, () => view.setPaused(!view.paused))
  const hand = (n: number) => {
    view.drive.state = 'off'
    view.drive.rpm = 0
    view.setAngle(n)
  }
  const angle = slider(t.run.angle, 0, 720, 1, 0, hand)
  const angleText = h('output', { class: 'reading' })
  const advance = slider(t.run.advance, 0, view.model.maxAdvance, 1, 0, (n) => view.setState({ advance: n }))
  const advanceText = h('output', { class: 'reading' })
  const volume = slider(t.run.volume, 0, 100, 1, Math.round(sound.volume * 100), (n) => (sound.volume = n / 100))
  const soundButton = button(t.run.sound, () => {
    sound.on = !sound.on
    if (sound.on) sound.wake()
    update()
  })
  const strokes = order.map((_, i) => i + 1).map((c) => {
    const word = h('b', {})
    return { c, word, box: h('li', {}, h('span', { class: 'small quiet' }, t.strokes.cylinder(c)), word), last: '' }
  })
  const run = [
    group(pause, soundButton, volume.box),
    group(button('−', () => hand(Math.round(view.angle) - 1), { class: 'step', 'aria-label': t.run.back, title: t.run.back }), angle.box,
      button('+', () => hand(Math.round(view.angle) + 1), { class: 'step', 'aria-label': t.run.forward, title: t.run.forward }), angleText),
    ...(view.model.maxAdvance > 0 ? [group(advance.box, advanceText)] : []),
    h('ul', { class: 'strokes', 'aria-label': t.strokes.title }, ...strokes.map((s) => s.box)),
  ]

  // Take apart
  const apart = slider(t.apart.slider, 0, 100, 0.5, 0, (n) => view.setApart(n / 100))
  apart.box.classList.add('long')
  const count = h('output', { class: 'reading' })
  const back = button(t.apart.putBackLast, () => view.putBack())
  const taken = [
    group(apart.box),
    group(button(t.apart.together, () => view.setApart(0)), button(t.apart.full, () => view.setApart(1)), back, button(t.apart.reset, () => view.reset())),
    group(count),
    h('p', { class: 'small quiet' }, t.apart.note),
  ]

  // See inside
  const glass = button(t.inside.glass, () => view.setGlass(!view.glass))
  const cuts = new Map<CutAxis | null, HTMLButtonElement>()
  for (const axis of [null, 'z', 'x', 'y'] as const) cuts.set(axis, button(axis === null ? t.inside.off : t.inside[axis], () => view.setCut(axis === null ? null : view.cutAt(axis))))
  const at = slider(t.inside.position, -100, 100, 0.5, 0, (n) => {
    const now = view.section.current
    if (now) view.setCut({ ...now, at: n })
  })
  const atText = h('output', { class: 'reading' })
  const cutRow = group(at.box, atText, button(t.inside.flip, () => {
    const now = view.section.current
    if (now) view.setCut({ ...now, side: now.side === 1 ? -1 : 1 })
  }))
  const inside = [group(glass), group(h('span', { class: 'quiet' }, t.inside.title), ...cuts.values()), cutRow, h('p', { class: 'small quiet' }, t.effects)]

  // Views
  const views = [group(...(['start', 'front', 'back', 'intake', 'exhaust', 'top'] as const).map((name) => button(t.views[name], () => view.setView(name)))), place]

  const rows = h('div', { class: 'rows' })
  const names = h('div', { class: 'group tabs' })
  for (const [name, content] of [['run', run], ['apart', taken], ['inside', inside], ['flows', [flows]], ...(car ? [['car', [car]]] : []), ['view', views]] as [Tab, Node[]][]) {
    const row = h('div', { class: 'bar', id: `row-${name}`, role: 'group', 'aria-label': t.tabs[name], hidden: true }, ...content)
    const b = button(t.tabs[name], () => show(open === name ? null : name), { 'aria-controls': row.id })
    tabs.set(name, { button: b, row })
    names.append(b)
    rows.append(row)
  }

  const press = (b: HTMLButtonElement, on: boolean) => b.setAttribute('aria-pressed', String(on))
  function update(): void {
    const { drive } = view
    const on = drive.turning && drive.state !== 'stopping'
    start.textContent = on ? t.run.stop : t.run.start
    start.classList.toggle('on', on)
    pause.disabled = !drive.turning
    pause.textContent = view.paused ? t.run.resume : t.run.pause
    press(soundButton, sound.on)
    volume.input.disabled = !sound.on
    advance.input.value = String(view.state.advance)
    advanceText.textContent = `${Math.round(view.state.advance)}°`
    apart.input.value = String(view.apartAmount * 100)
    count.textContent = t.apart.count(view.removed.length)
    back.disabled = view.removed.length === 0
    press(glass, view.glass)
    const cut = view.section.current
    for (const [axis, b] of cuts) press(b, axis === (cut?.axis ?? null))
    cutRow.classList.toggle('off', cut === null)
    if (cut) {
      const [low, high] = view.cutRange(cut.axis)
      at.input.min = String(low)
      at.input.max = String(high)
      at.input.value = String(cut.at)
      atText.textContent = `${Math.round(cut.at)} mm`
    }
    more()
    readings()
  }

  function readings(): void {
    const { drive } = view
    const rpm = Math.round(drive.rpm / 10) * 10
    const { slowdown } = view
    reading.textContent = view.paused ? t.run.paused(rpm)
      : drive.state === 'off' ? t.run.still
      : drive.state === 'starting' ? t.run.starting
      : drive.state === 'stopping' ? t.run.stopping
      : slowdown < 1.05 ? t.run.real(rpm)
      : t.run.slowed(rpm, slowdown < 9.95 ? slowdown.toFixed(1) : slowdown.toFixed(0))
    const shown = Math.floor(view.angle)
    angle.input.value = String(shown)
    angleText.textContent = `${shown}°`
    for (const s of strokes) {
      const now = strokeOf(view.angle, s.c, order)
      if (now === s.last) continue
      s.last = now
      s.word.textContent = t.strokes[now]
      s.box.dataset['stroke'] = now
    }
    const n = view.stage.governor.fps
    fps.textContent = n === null || !drive.turning || view.paused ? '' : t.run.fps(Math.round(n))
  }

  // Readings change ten times a second. More would only cost time
  let since = 0
  view.drawn = (seconds) => {
    since += seconds
    if (since < 0.1) return
    since = 0
    readings()
  }
  view.changed = update
  const element = h('div', { class: 'controls' }, h('div', { class: 'bar first' }, group(start, speed.box, reading, fps), names), rows)
  return { element, update, show }
}
