import { Box3, Vector3, type BufferGeometry, type Material, type Mesh, type Plane } from 'three'
import { config } from '../config'
import type { Bay } from './bay'
import type { CarView } from './carView'
import { Apart, type Step } from './apart'
import { Drive } from './drive'
import { Highlight } from './highlight'
import { displayStep, wrap } from './kinematics'
import { disposeMaterials, glassMaterial } from './materials'
import { meshesOf, type EngineModel, type EnginePart, type EngineState } from './model'
import { exchange } from './pack'
import { pick, treeOf } from './pick'
import type { Level } from './quality'
import { Section, worldBox, type Cut, type CutAxis } from './section'
import { Stage, type ViewName } from './stage'

/** Something drawn with the engine, such as flames or flows. */
export interface Extra {
  /** Called for every drawn frame, when the parts are in place. Return true to keep drawing. */
  update(view: EngineView, seconds: number): boolean
  dispose?(): void
}

/** Where the engine is: on the studio floor, in a plain engine bay, or in the whole car */
export type Place = 'alone' | 'bay' | 'car'

/** The ways to look at the engine. Exactly one is on. */
export type Mode = 'car' | 'alone' | 'glass' | 'cut' | 'apart'

const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** The engine on screen: what it does, how it is shown and what is selected. Holds no buttons. */
export class EngineView {
  readonly stage: Stage
  readonly section: Section
  readonly apart: Apart
  readonly drive: Drive
  readonly extras: Extra[] = []
  readonly range = new Box3()
  readonly parts: ReadonlyMap<string, EnginePart>
  /** Crank angle from 0 to 720 */
  angle = 0
  /** Full engine cycles since the start */
  turns = 0
  paused = false
  /** Settings made by hand or by the flows */
  readonly state: EngineState = { advance: 0, thermostats: [0, 0], oilControl: 0, throttle: 0, flaps: 0 }
  glass = false
  /** The car around the engine, if there is one */
  bay: Bay | null = null
  /** The whole car, if there is one */
  car: CarView | null = null
  /** Opening the engine in any way takes it out of the car */
  place: Place = 'alone'
  /** Shows the burning also while the crankshaft is turned by hand */
  burnByHand = true
  /** The end of the exhaust is in view and not hidden in a car */
  smokeVisible = true
  selected: EnginePart | null = null
  hovered: EnginePart | null = null
  /** How many times slower than real life the picture is */
  slowdown = 1
  /** Something the controls show has changed */
  changed: () => void = () => undefined
  /** Called for every drawn frame, for short readings */
  drawn: (seconds: number) => void = () => undefined
  private readonly outline = new Highlight()
  private readonly solid = new Map<Mesh, Material | Material[]>()
  private readonly flights = new Map<string, number>()
  private wantedApart = 0
  private frameTime = 1 / 60
  private glassBySelection = false
  private pointer: { x: number; y: number } | null = null
  private dirty = true
  private readonly lastCut: Record<CutAxis, Cut>
  private blockedUntil = 0

  constructor(
    host: HTMLElement,
    readonly model: EngineModel,
    steps: readonly Step[],
    idle: number,
    private readonly floorY: number,
    small: boolean,
    intakeSide: 1 | -1,
    /** Where the first cylinder is, for the cut across the engine */
    firstCylinder: number,
  ) {
    this.parts = new Map(model.parts.map((p) => [p.id, p]))
    this.stage = new Stage(host, calm, small, intakeSide)
    for (const mesh of model.parts.flatMap(meshesOf)) this.range.union(worldBox(mesh))
    this.stage.scene.add(model.root)
    this.section = new Section(this.stage.scene, model)
    this.apart = new Apart(model, steps)
    this.drive = new Drive(idle)
    this.stage.frameEngine(this.range, floorY)
    // Each direction starts at a cut that shows something
    this.lastCut = {
      x: { axis: 'x', at: firstCylinder, side: -1 },
      y: { axis: 'y', at: 150, side: 1 },
      z: { axis: 'z', at: 0, side: -1 },
    }
    this.stage.onFrame = (seconds) => this.step(seconds)
    this.stage.beforeDraw = () => this.put()
    this.stage.afterDraw = () => this.outline.draw(this.stage.renderer, this.stage.scene, this.stage.camera)
    this.listen()
    this.growTrees()
  }

  // ------------------------------------------------------------ motion

  /** A part of the engine or of the car. */
  find(id: string): EnginePart | null {
    return this.parts.get(id) ?? this.car?.parts.get(id) ?? null
  }

  setAngle(degrees: number): void {
    this.turns += Math.floor(degrees / 720)
    this.angle = wrap(degrees, 720)
    this.dirty = true
    this.stage.invalidate()
    this.changed()
  }

  startEngine(): void {
    this.paused = false
    this.drive.start()
    this.stage.invalidate()
    this.changed()
  }

  stopEngine(): void {
    this.paused = false
    this.drive.stop()
    this.stage.invalidate()
    this.changed()
  }

  setPaused(on: boolean): void {
    this.paused = on
    this.stage.invalidate()
    this.changed()
  }

  setState(next: Partial<EngineState>): void {
    Object.assign(this.state, next)
    this.dirty = true
    this.stage.invalidate()
    this.changed()
  }

  private step(seconds: number): boolean {
    let more = false
    if (this.drive.turning && !this.paused) {
      const before = this.drive.state
      this.drive.step(seconds)
      const { degrees, slowdown } = displayStep(this.drive.rpm, Math.min(seconds, 0.1), config.maxDegreesPerFrame)
      const next = this.angle + degrees
      this.turns += Math.floor(next / 720)
      this.angle = wrap(next, 720)
      this.frameTime += (seconds - this.frameTime) * 0.2
      this.slowdown += (slowdown - this.slowdown) * 0.3
      // The throttle follows the load, and the flaps close while little air is needed
      this.state.throttle += (0.06 + this.drive.load * 0.94 - this.state.throttle) * Math.min(1, seconds * 8)
      this.state.flaps += ((this.drive.firing && this.drive.rpm < 3000 && this.drive.load < 0.6 ? 1 : 0) - this.state.flaps) * Math.min(1, seconds * 4)
      this.dirty = more = true
      if (this.drive.state !== before) this.changed()
    }
    if (this.apart.amount !== this.wantedApart) {
      const gap = this.wantedApart - this.apart.amount
      const by = Math.min(Math.abs(gap), Math.max(seconds * 0.35, Math.abs(gap) * Math.min(1, seconds * 9)))
      this.apart.amount = calm() ? this.wantedApart : this.apart.amount + Math.sign(gap) * by
      if (Math.abs(this.wantedApart - this.apart.amount) < 1e-4) this.apart.amount = this.wantedApart
      this.movedParts()
      const box = this.apart.boxesAt(this.apart.amount).reduce((all, b) => all.union(b), new Box3())
      this.stage.setFloor(this.floorY + Math.min(0, box.min.y - this.range.min.y), (box.min.x + box.max.x) / 2, 1 + this.apart.amount * 1.1)
      more = this.apart.amount !== this.wantedApart
    }
    for (const [id, to] of this.flights) {
      const now = this.apart.off.get(id) ?? 0
      const next = calm() ? to : to > now ? Math.min(to, now + seconds * 2.2) : Math.max(to, now - seconds * 2.2)
      if (next === 0) this.apart.off.delete(id)
      else this.apart.off.set(id, next)
      if (next === to) this.flights.delete(id)
      else more = true
      this.movedParts()
    }
    if (this.outline.blocking.length > 0) {
      if (performance.now() > this.blockedUntil) this.outline.blocking = []
      else more = true
    }
    for (const e of this.extras) if (e.update(this, seconds)) more = true
    this.drawn(seconds)
    return more
  }

  private movedParts(): void {
    this.dirty = true
    this.stage.touchShadows()
  }

  get engineOpen(): boolean {
    return this.section.current !== null || this.glass || !this.apart.closed
  }

  /** Puts every part where it belongs for this moment. */
  private put(): void {
    if (this.dirty) {
      this.dirty = false
      this.apart.restore()
      this.model.pose(this.angle, this.state, this.turns)
      this.apart.apply()
    }
    const open = this.engineOpen
    for (const p of this.model.parts) {
      const gone = (this.apart.off.get(p.id) ?? 0) >= 1
      for (const mesh of meshesOf(p)) mesh.visible = !gone && (open || !p.hidden?.includes(mesh))
    }
    this.section.update()
    if (this.pointer) this.hover()
  }

  // ------------------------------------------------------------ taking apart

  get apartAmount(): number {
    return this.wantedApart
  }

  setApart(amount: number): void {
    const before = this.wantedApart
    this.wantedApart = Math.min(1, Math.max(0, amount))
    const left = this.wantedApart > 0 && this.leaveCar()
    if ((before === 0) !== (this.wantedApart === 0) || this.wantedApart > 0) {
      this.stage.follow(this.wantedApart === 0 ? [this.range] : this.apart.boxesAt(this.wantedApart), left ? 'start' : undefined)
    }
    this.stage.invalidate()
    this.changed()
  }

  /** Takes a part off with everything on it. Returns the parts that are in the way, if any. */
  remove(id: string): readonly EnginePart[] {
    const blockers = this.apart.blockers(id).map((n) => this.parts.get(n)!)
    if (blockers.length > 0) {
      this.outline.blocking = blockers
      this.blockedUntil = performance.now() + 6000
      this.stage.invalidate()
      return blockers
    }
    this.leaveCar()
    for (const n of this.apart.carried(id)) if (!this.apart.off.has(n)) this.fly(n, 1)
    this.history.push(id)
    this.changed()
    return []
  }
  private readonly history: string[] = []

  isOff(id: string): boolean {
    return (this.flights.get(id) ?? this.apart.off.get(id) ?? 0) > 0
  }

  get removed(): readonly string[] {
    return this.history
  }

  /** Puts a part back, and first whatever it holds on to. Without an id: the last one that came off. */
  putBack(id = this.history.at(-1)): void {
    if (id === undefined) return
    const carrier = this.apart.carrierOf(id)
    if (carrier !== null && this.isOff(carrier)) this.putBack(carrier)
    for (const n of this.apart.carried(id)) if (this.isOff(n)) this.fly(n, 0)
    for (let i = this.history.length - 1; i >= 0; i--) if (!this.isOff(this.history[i]!)) this.history.splice(i, 1)
    this.changed()
  }

  private fly(id: string, to: 0 | 1): void {
    if (to === 1 && !this.apart.off.has(id)) this.apart.off.set(id, 1e-6)
    this.flights.set(id, to)
    this.stage.invalidate()
  }

  /** Puts every part back, also those that were taken off one by one. */
  private putTogether(): void {
    for (const id of [...this.apart.off.keys()]) this.fly(id, 0)
    this.history.length = 0
    this.wantedApart = 0
    this.stage.follow([this.range])
  }

  /** Everything back in place, closed and seen from the start position. */
  reset(): void {
    this.putTogether()
    this.setCut(null)
    this.setGlass(false)
    this.select(null)
    this.setView('start')
  }

  // ------------------------------------------------------------ looking inside

  setGlass(on: boolean, bySelection = false): void {
    this.glassBySelection = on && bySelection
    if (this.glass === on) return
    this.glass = on
    if (on && this.leaveCar() && !bySelection) this.stage.view('start')
    this.section.usePlain()
    for (const p of this.model.parts) {
      if (p.solid) continue
      for (const mesh of meshesOf(p)) {
        if (on) {
          this.solid.set(mesh, mesh.material)
          mesh.material = glassMaterial()
        } else mesh.material = this.solid.get(mesh) ?? mesh.material
      }
    }
    this.section.hideFaces(on ? (p) => !p.solid : null)
    this.stage.touchShadows()
    this.stage.invalidate()
    this.changed()
  }

  cutAt(axis: CutAxis): Cut {
    return this.lastCut[axis]
  }

  cutRange(axis: CutAxis): readonly [number, number] {
    return [Math.ceil(this.range.min[axis]), Math.floor(this.range.max[axis])]
  }

  setCut(cut: Cut | null): void {
    if (cut) {
      const [low, high] = this.cutRange(cut.axis)
      cut = { ...cut, at: Math.min(high, Math.max(low, cut.at)) }
      this.lastCut[cut.axis] = cut
    }
    const was = this.section.current !== null
    this.section.set(cut)
    if (cut && this.leaveCar()) this.stage.view('start')
    if (was !== (cut !== null)) {
      const planes: Plane[] | null = cut ? [this.section.plane] : null
      this.outline.planes = planes
      glassMaterial().clippingPlanes = planes
      glassMaterial().needsUpdate = true
    }
    this.stage.touchShadows()
    this.stage.invalidate()
    this.changed()
  }

  get mode(): Mode {
    if (this.place !== 'alone') return 'car'
    if (this.wantedApart > 0 || this.history.length > 0) return 'apart'
    if (this.section.current) return 'cut'
    return this.glass ? 'glass' : 'alone'
  }

  /** Changes the way of looking, and ends the one before. */
  setMode(mode: Mode): void {
    // The running gear alone hides less than it shows, so without a body the engine bay is the better start
    if (mode === 'car') return this.setPlace(this.car?.body ? 'car' : 'bay')
    if (mode !== 'cut') this.setCut(null)
    if (mode !== 'glass') this.setGlass(false)
    if (mode !== 'apart' && this.mode === 'apart') this.putTogether()
    if (mode === 'glass') this.setGlass(true)
    else if (mode === 'cut') this.setCut(this.lastCut.z)
    else if (mode === 'apart') this.setApart(1)
    else this.setView('start')
    this.changed()
  }

  /** Takes the engine out of the car, because it is being opened. Returns whether it was in there. */
  private leaveCar(): boolean {
    if (this.place === 'alone') return false
    this.place = 'alone'
    this.arrange()
    return true
  }

  /** Light, floor and limits of the camera for the place of the engine. */
  arrange(): void {
    const { place, stage, car } = this
    this.smokeVisible = stage.groundShown = place === 'alone'
    stage.setHall(place === 'car' ? (car!.look === 'clear' ? 'dark' : 'light') : null, car?.model.boxes.car ?? null)
    if (place !== 'car') stage.setLight(place === 'bay')
    // Nobody looks at a closed car from under the road
    stage.controls.maxPolarAngle = place === 'bay' || (place === 'car' && car!.look !== 'clear') ? 1.5 : Math.PI
    stage.invalidate()
  }

  /** Shows the engine in the whole car, in a plain engine bay or alone on the studio floor. */
  setPlace(place: Place, look = true): void {
    if (place === 'alone') return this.setView('start')
    if (place === 'car' && (!this.car || this.place === 'car')) return look ? this.home() : undefined
    // Only a closed engine fits into the car
    this.setGlass(false)
    this.setCut(null)
    this.putTogether()
    this.place = place
    this.arrange()
    if (look) this.home()
    this.changed()
  }

  /** The view that each place starts with. */
  home(instantly = false): void {
    if (this.place === 'car') this.stage.look(new Vector3(0.66, 0.24, 1), this.car!.boxOf('car'), instantly)
    else this.stage.view(this.place === 'bay' ? 'bay' : 'start', instantly)
  }

  setView(name: Exclude<ViewName, 'bay'>): void {
    this.leaveCar()
    this.stage.view(name)
    this.changed()
  }

  // ------------------------------------------------------------ choosing parts

  select(part: EnginePart | null, move = true): void {
    if (this.selected === part) {
      if (part && move) this.approach(part)
      return
    }
    if (part && this.car?.parts.has(part.id)) this.setPlace('car', false)
    // Nearly everything in a car is behind its body
    if (part && this.place === 'car' && this.car!.look === 'solid') this.car!.setLook('clear')
    this.selected = part
    this.outline.selected = part ? [part] : []
    this.outline.blocking = []
    // A part inside the closed engine can only be seen through glass
    const inside = part !== null && (part.hidden?.includes(part.mesh) ?? false)
    if (inside && !this.engineOpen) this.setGlass(true, true)
    else if (!inside && this.glassBySelection) this.setGlass(false)
    if (part && move) this.approach(part)
    this.stage.invalidate()
    this.changed()
  }

  private approach(part: EnginePart): void {
    const box = new Box3()
    for (const mesh of meshesOf(part)) box.union(worldBox(mesh))
    this.stage.approach(box)
  }

  partAt(clientX: number, clientY: number): EnginePart | null {
    const r = this.stage.renderer.domElement.getBoundingClientRect()
    const x = ((clientX - r.left) / r.width) * 2 - 1
    const y = 1 - ((clientY - r.top) / r.height) * 2
    const { camera } = this.stage
    if (this.place === 'car') {
      const car = this.car!
      return pick(x, y, camera, { parts: [...this.model.parts, ...car.model.parts] }, null, car.isClear, car.cover)
    }
    return pick(x, y, camera, this.model, this.section.current, (p) => this.glass && !p.solid, this.place === 'bay' ? this.bay?.meshes : undefined)
  }

  /** Prepares the search for parts while nothing moves, so that the first touch does not stutter. */
  private growTrees(): void {
    clearTimeout(this.growing)
    const next = () => {
      const shapes = [...this.model.parts.flatMap(meshesOf), ...(this.bay?.meshes ?? []), ...(this.car?.meshes ?? [])].map((m) => m.geometry)
      const bare = shapes.find((g) => !g.boundsTree)
      if (!bare) return
      const busy = this.drive.turning || this.apart.amount !== this.wantedApart || this.flights.size > 0
      if (!busy) treeOf(bare)
      this.growing = window.setTimeout(next, busy ? 700 : 30)
    }
    this.growing = window.setTimeout(next, 900)
  }
  private growing = 0

  /** Called when the part under the pointer changes, with the place of the pointer */
  onHover: (part: EnginePart | null, x: number, y: number) => void = () => undefined

  private hover(): void {
    const at = this.pointer!
    this.pointer = null
    const part = this.partAt(at.x, at.y)
    this.onHover(part, at.x, at.y)
    if (part === this.hovered) return
    this.hovered = part
    this.outline.hovered = part ? [part] : []
  }

  /** Outline for a part that is pointed at in a list. */
  hint(part: EnginePart | null): void {
    this.hovered = part
    this.outline.hovered = part ? [part] : []
    this.stage.invalidate()
  }

  onPick: (part: EnginePart | null) => void = () => undefined

  private listen(): void {
    const canvas = this.stage.renderer.domElement
    let down: { x: number; y: number; at: number } | null = null
    canvas.addEventListener('pointerdown', (e) => {
      down = { x: e.clientX, y: e.clientY, at: performance.now() }
    })
    canvas.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch' || e.buttons !== 0) return
      this.pointer = { x: e.clientX, y: e.clientY }
      this.stage.invalidate()
    })
    canvas.addEventListener('pointerleave', () => {
      this.pointer = null
      this.onHover(null, 0, 0)
      this.hint(null)
    })
    canvas.addEventListener('pointerup', (e) => {
      const tap = down !== null && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 6 && performance.now() - down.at < 600 && e.button === 0
      down = null
      if (tap) this.onPick(this.partAt(e.clientX, e.clientY))
    })
  }

  /** Hands over the full model. From now on the picture uses whichever one it can draw in time. */
  useDetail(shown: Record<string, BufferGeometry>, full: Record<string, BufferGeometry>, light: Record<string, BufferGeometry>): void {
    let now = false
    const choose = ({ full: wanted }: Level) => {
      if (wanted === now) return
      now = wanted
      this.apart.forget()
      exchange(shown, wanted ? full : light)
      this.detailChanged()
    }
    this.stage.onLevel = choose
    choose(this.stage.level)
  }

  private detailChanged(): void {
    this.apart.layout()
    this.movedParts()
    this.stage.governor.clear()
    this.growTrees()
    this.stage.invalidate()
  }

  /** Centre of a part right now, for labels. */
  centreOf(part: EnginePart, out: Vector3): Vector3 {
    return worldBox(part.mesh).getCenter(out)
  }

  dispose(): void {
    clearTimeout(this.growing)
    for (const e of this.extras) e.dispose?.()
    this.outline.dispose()
    this.section.dispose()
    this.stage.dispose()
    disposeMaterials()
  }
}
