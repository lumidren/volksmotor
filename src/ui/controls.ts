import type { EngineView, Mode } from '../core/engineView'
import { strokeOf } from '../core/kinematics'
import type { CutAxis } from '../core/section'
import type { Sound } from '../core/sound'
import { strings as t } from '../strings.en'
import { h } from './dom'
import type { carControls } from './carControls'
import type { flowControls } from './flowControls'
import { icon, type IconName } from './icons'

const modes: readonly Mode[] = ['car', 'alone', 'glass', 'cut', 'apart']

/**
 * The controls. Three parts that never move: how to look at the engine, what
 * belongs to that way of looking, and running the engine.
 */
export function controls(view: EngineView, sound: Sound, order: readonly number[], maxRpm: number, flows: ReturnType<typeof flowControls>, car: ReturnType<typeof carControls> | null) {
  const slider = (label: string, min: number, max: number, step: number, value: number, change: (n: number) => void) => {
    const input = h('input', { type: 'range', min, max, step, value, 'aria-label': label })
    input.addEventListener('input', () => change(Number(input.value)))
    return { input, box: h('label', { class: 'slider' }, h('span', {}, label), input) }
  }
  const button = (label: string, act: () => void, extra: Record<string, string> = {}) => h('button', { type: 'button', ...extra, onclick: act }, label)
  const withIcon = (name: IconName, label: string, act: () => void) => h('button', { type: 'button', onclick: act }, icon(name), h('span', {}, label))
  const group = (...children: (Node | string)[]) => h('div', { class: 'group' }, ...children)
  const press = (b: Element, on: boolean) => b.setAttribute('aria-pressed', String(on))

  // ------------------------------------------------------------ ways of looking
  let showFlows = false
  const modeButtons = new Map(modes.map((m) => [m, withIcon(m, t.modes[m], () => {
    if (flows.any()) flows.none()
    showFlows = false
    view.setMode(m)
  })]))
  const flowButton = withIcon('flows', t.modes.flows, () => {
    showFlows = !showFlows
    if (showFlows) flows.first()
    else flows.none()
    view.setMode(showFlows ? 'glass' : 'alone')
  })
  const bar = h('div', { class: 'modes', role: 'group', 'aria-label': t.modes.title }, ...modeButtons.values(), flowButton)

  // ------------------------------------------------------------ what belongs to it
  const apart = slider(t.apart.slider, 0, 100, 0.5, 0, (n) => view.setApart(n / 100))
  apart.box.classList.add('long')
  const count = h('output', { class: 'small quiet' })
  const back = button(t.apart.putBackLast, () => view.putBack())
  const cuts = new Map((['z', 'x', 'y'] as const).map((axis: CutAxis) => [axis, button(t.inside[axis], () => view.setCut(view.cutAt(axis)))]))
  const at = slider(t.inside.position, -100, 100, 0.5, 0, (n) => {
    const now = view.section.current
    if (now) view.setCut({ ...now, at: n })
  })
  at.box.classList.add('long')
  const atText = h('output', { class: 'reading' })
  const flip = button(t.inside.flip, () => {
    const now = view.section.current
    if (now) view.setCut({ ...now, side: now.side === 1 ? -1 : 1 })
  })
  const contexts: Record<Mode | 'flows', HTMLElement | null> = {
    car: car?.element ?? null,
    alone: null,
    glass: null,
    cut: h('div', { class: 'bar' }, group(at.box, atText), group(h('span', { class: 'quiet' }, t.inside.direction), ...cuts.values(), flip)),
    apart: h('div', { class: 'bar' }, group(apart.box), group(back, button(t.apart.reset, () => view.reset()), count), h('p', { class: 'small quiet' }, t.apart.note)),
    flows: flows.element,
  }
  const context = h('div', { class: 'context' }, ...Object.values(contexts).filter((c) => c !== null))

  // ------------------------------------------------------------ running
  const start = button(t.run.start, () => {
    if (view.drive.turning && view.drive.state !== 'stopping') view.stopEngine()
    else {
      sound.wake()
      view.startEngine()
    }
  }, { class: 'start' })
  const speed = slider(t.run.rpm, 0, maxRpm, 50, 0, (n) => {
    view.drive.target = n
    view.stage.invalidate()
  })
  const reading = h('output', { class: 'reading wide' }, t.run.still)
  const fps = h('output', { class: 'reading small quiet' })
  const soundButton = h('button', { type: 'button', class: 'plain-icon', 'aria-label': t.run.sound, title: t.run.sound, onclick: () => {
    sound.on = !sound.on
    if (sound.on && view.drive.turning) sound.wake()
    update()
  } })
  const more = h('button', { type: 'button', class: 'plain-icon', 'aria-label': t.run.more, title: t.run.more, 'aria-controls': 'more', 'aria-expanded': 'false', onclick: () => {
    extra.hidden = !extra.hidden
    more.setAttribute('aria-expanded', String(!extra.hidden))
    view.stage.resize()
  } }, icon('more'))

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
  const strokes = order.map((_, i) => i + 1).map((c) => {
    const word = h('b', {})
    return { c, word, box: h('li', {}, h('span', { class: 'small quiet' }, t.strokes.cylinder(c)), word), last: '' }
  })
  const extra = h('div', { class: 'bar more', id: 'more', hidden: true },
    h('ul', { class: 'strokes', 'aria-label': t.strokes.title }, ...strokes.map((s) => s.box)),
    group(pause, button('−', () => hand(Math.round(view.angle) - 1), { class: 'step', 'aria-label': t.run.back, title: t.run.back }), angle.box,
      button('+', () => hand(Math.round(view.angle) + 1), { class: 'step', 'aria-label': t.run.forward, title: t.run.forward }), angleText),
    ...(view.model.maxAdvance > 0 ? [group(advance.box, advanceText)] : []),
    group(volume.box),
    h('p', { class: 'small quiet' }, [t.place, car?.note, t.effects].filter(Boolean).join(' ')),
  )

  function update(): void {
    const { drive } = view
    const on = drive.turning && drive.state !== 'stopping'
    start.textContent = on ? t.run.stop : t.run.start
    start.classList.toggle('on', on)
    pause.disabled = !drive.turning
    pause.textContent = view.paused ? t.run.resume : t.run.pause
    press(soundButton, sound.on)
    soundButton.replaceChildren(icon(sound.on ? 'sound' : 'mute'))
    volume.input.disabled = !sound.on
    advance.input.value = String(view.state.advance)
    advanceText.textContent = `${Math.round(view.state.advance)}°`
    apart.input.value = String(view.apartAmount * 100)
    count.textContent = view.removed.length === 0 ? '' : t.apart.count(view.removed.length)
    back.hidden = view.removed.length === 0

    flows.update()
    car?.update()
    if (!flows.any()) showFlows = false
    const now: Mode | 'flows' = showFlows ? 'flows' : view.mode
    for (const [m, b] of modeButtons) press(b, m === now)
    press(flowButton, showFlows)
    for (const [name, c] of Object.entries(contexts)) if (c) c.hidden = name !== now
    const empty = contexts[now] === null
    if (context.hidden !== empty) {
      context.hidden = empty
      view.stage.resize()
    }
    const cut = view.section.current
    for (const [axis, b] of cuts) press(b, axis === cut?.axis)
    if (cut) {
      const [low, high] = view.cutRange(cut.axis)
      at.input.min = String(low)
      at.input.max = String(high)
      at.input.value = String(cut.at)
      atText.textContent = `${Math.round(cut.at)} mm`
    }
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
    const n = view.stage.governor.fps
    fps.textContent = n === null || !drive.turning || view.paused ? '' : t.run.fps(Math.round(n))
    if (extra.hidden) return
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
  return { element: h('div', { class: 'controls' }, context, extra, h('div', { class: 'dock' }, h('div', { class: 'drive' }, start, speed.box, soundButton, more, h('div', { class: 'readings' }, reading, fps)), bar)), update }
}
