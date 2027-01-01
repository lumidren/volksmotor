import type { Box3 } from 'three'
import { config } from '../config'
import { displayStep, wrap } from '../core/kinematics'
import type { EngineModel } from '../core/model'
import { Section, type Cut, type CutAxis } from '../core/section'
import { Stage, type ViewName } from '../core/stage'
import { strings as t } from '../strings.en'
import { h } from './dom'

const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** The 3D view with its controls. */
export class Viewer {
  readonly stage: Stage
  readonly section: Section
  private angle = 0
  /** Full engine cycles since the start */
  private turns = 0
  private rpm = 600
  /** Inlet camshaft position, from 0 (basic) to 1 (fully advanced) */
  private advance = 0
  private running = false
  /** Time of a usual frame, used until the first frames have been measured */
  private frameTime = 1 / 60
  private sinceLabel = 0
  private readonly angleInput: HTMLInputElement
  private readonly angleText = h('output', { class: 'reading' })
  private readonly speedText = h('output', { class: 'reading wide' })
  private readonly runButton: HTMLButtonElement
  private readonly cutButtons = new Map<CutAxis | null, HTMLButtonElement>()
  private readonly cutInput: HTMLInputElement
  private readonly cutText = h('output', { class: 'reading' })
  private readonly cutRow: HTMLElement
  private readonly range: Box3
  private readonly lastCut: Record<CutAxis, Cut>

  constructor(
    host: HTMLElement,
    controls: HTMLElement,
    private readonly model: EngineModel,
    range: Box3,
    floorY: number,
  ) {
    this.range = range
    this.stage = new Stage(host, calm, window.matchMedia('(pointer: coarse)').matches)
    this.stage.scene.add(model.root)
    this.section = new Section(this.stage.scene, model)
    this.stage.frameEngine(range, floorY)
    this.stage.onFrame = (seconds) => this.step(seconds)

    // Each direction starts at a cut that shows something: bore 1 across, bores level, crank along
    this.lastCut = {
      x: { axis: 'x', at: -123, side: -1 },
      y: { axis: 'y', at: 150, side: 1 },
      z: { axis: 'z', at: 0, side: -1 },
    }

    const canvas = this.stage.renderer.domElement
    canvas.tabIndex = 0
    canvas.setAttribute('role', 'img')
    canvas.setAttribute('aria-label', t.canvasLabel)
    canvas.addEventListener('keydown', (e) => this.key(e))

    // Views
    const views = h('div', { class: 'group', role: 'group', 'aria-label': t.views.title })
    for (const name of ['start', 'front', 'back', 'intake', 'exhaust', 'top'] as const) {
      views.append(h('button', { type: 'button', onclick: () => this.stage.view(name) }, t.views[name]))
    }

    // Running
    this.runButton = h('button', { type: 'button', class: 'main', onclick: () => this.setRunning(!this.running) }, t.run.start)
    const speed = h('input', { type: 'range', min: 0, max: config.maxControlRpm, step: 50, value: this.rpm, 'aria-label': t.run.rpm })
    speed.addEventListener('input', () => {
      this.rpm = Number(speed.value)
      this.showSpeed()
      this.stage.invalidate()
    })
    this.angleInput = h('input', { type: 'range', min: 0, max: 720, step: 1, value: 0, 'aria-label': t.run.angle })
    this.angleInput.addEventListener('input', () => {
      this.setRunning(false)
      this.setAngle(Number(this.angleInput.value))
    })
    const step = (by: number, label: string, sign: string) =>
      h('button', { type: 'button', class: 'step', 'aria-label': label, title: label, onclick: () => {
        this.setRunning(false)
        this.setAngle(Math.round(this.angle) + by)
      } }, sign)
    const run = h('div', { class: 'group' },
      this.runButton,
      h('label', { class: 'slider' }, h('span', {}, t.run.rpm), speed),
      this.speedText,
      step(-1, t.run.back, '−'),
      h('label', { class: 'slider' }, h('span', {}, t.run.angle), this.angleInput),
      step(1, t.run.forward, '+'),
      this.angleText,
    )

    // Cutting
    const cutChoices = h('div', { class: 'group', role: 'group', 'aria-label': t.cut.title }, h('span', { class: 'name' }, t.cut.title))
    for (const axis of [null, 'z', 'x', 'y'] as const) {
      const button = h('button', { type: 'button', 'aria-pressed': axis === null ? 'true' : 'false', onclick: () => this.setCut(axis === null ? null : this.lastCut[axis]) }, axis === null ? t.cut.off : t.cut[axis])
      this.cutButtons.set(axis, button)
      cutChoices.append(button)
    }
    this.cutInput = h('input', { type: 'range', min: -100, max: 100, step: 0.5, value: 0, 'aria-label': t.cut.position })
    this.cutInput.addEventListener('input', () => {
      const now = this.section.current
      if (now) this.setCut({ ...now, at: Number(this.cutInput.value) })
    })
    const adjust = h('input', { type: 'range', min: 0, max: 20, step: 1, value: 0, 'aria-label': t.run.advance })
    const adjustText = h('output', { class: 'reading' }, '0°')
    adjust.addEventListener('input', () => {
      this.advance = Number(adjust.value) / Number(adjust.max)
      adjustText.textContent = `${adjust.value}°`
      this.setAngle(this.angle)
    })
    adjust.max = String(model.maxAdvance)
    run.append(h('label', { class: 'slider' }, h('span', {}, t.run.advance), adjust), adjustText)
    this.cutRow = h('div', { class: 'group' },
      h('label', { class: 'slider' }, h('span', {}, t.cut.position), this.cutInput),
      this.cutText,
      h('button', { type: 'button', onclick: () => {
        const now = this.section.current
        if (now) this.setCut({ ...now, side: now.side === 1 ? -1 : 1 })
      } }, t.cut.flip),
    )
    this.cutRow.classList.add('off')
    controls.append(h('div', { class: 'bar' }, run), h('div', { class: 'bar' }, views, cutChoices, this.cutRow))
    this.setAngle(0)
    this.showSpeed()
  }

  setAngle(degrees: number): void {
    this.turns += Math.floor(degrees / 720)
    this.angle = wrap(degrees, 720)
    this.model.pose(this.angle, { advance: this.advance * this.model.maxAdvance }, this.turns)
    const shown = Math.floor(this.angle)
    this.angleInput.value = String(shown)
    this.angleText.textContent = `${shown}°`
    this.stage.invalidate()
  }

  setRunning(on: boolean): void {
    this.running = on
    this.sinceLabel = 0
    this.runButton.textContent = on ? t.run.pause : t.run.start
    this.runButton.setAttribute('aria-pressed', String(on))
    this.showSpeed()
    this.stage.invalidate()
  }

  setView(name: ViewName): void {
    this.stage.view(name, true)
  }

  setCut(cut: Cut | null): void {
    if (cut) {
      const low = Math.ceil(this.range.min[cut.axis])
      const high = Math.floor(this.range.max[cut.axis])
      cut = { ...cut, at: Math.min(high, Math.max(low, cut.at)) }
      this.lastCut[cut.axis] = cut
      this.cutInput.min = String(low)
      this.cutInput.max = String(high)
      this.cutInput.value = String(cut.at)
      this.cutText.textContent = `${cut.at.toFixed(0)} mm`
    }
    this.section.set(cut)
    this.cutRow.classList.toggle('off', cut === null)
    for (const [axis, button] of this.cutButtons) button.setAttribute('aria-pressed', String(axis === (cut?.axis ?? null)))
    this.stage.invalidate()
  }

  private step(seconds: number): boolean {
    if (!this.running || this.rpm === 0) return false
    this.setAngle(this.angle + displayStep(this.rpm, seconds, config.maxDegreesPerFrame).degrees)
    this.frameTime += (seconds - this.frameTime) * 0.2
    this.sinceLabel += seconds
    if (this.sinceLabel > 0.4) {
      this.sinceLabel = 0
      this.showSpeed()
    }
    return true
  }

  private showSpeed(): void {
    const { slowdown } = displayStep(this.rpm, this.frameTime, config.maxDegreesPerFrame)
    if (!this.running || this.rpm === 0) this.speedText.textContent = t.run.stopped(this.rpm)
    else if (slowdown < 1.05) this.speedText.textContent = t.run.real(this.rpm)
    else this.speedText.textContent = t.run.slowed(this.rpm, slowdown < 9.95 ? slowdown.toFixed(1) : slowdown.toFixed(0))
  }

  private key(e: KeyboardEvent): void {
    const turn = 0.12
    const act: Record<string, () => void> = {
      ArrowLeft: () => this.stage.nudge(-turn, 0, 1),
      ArrowRight: () => this.stage.nudge(turn, 0, 1),
      ArrowUp: () => this.stage.nudge(0, -turn, 1),
      ArrowDown: () => this.stage.nudge(0, turn, 1),
      '+': () => this.stage.nudge(0, 0, 0.9),
      '=': () => this.stage.nudge(0, 0, 0.9),
      '-': () => this.stage.nudge(0, 0, 1.1),
      '0': () => this.stage.view('start'),
      ' ': () => this.setRunning(!this.running),
    }
    const action = act[e.key]
    if (!action) return
    e.preventDefault()
    action()
  }
}
