import { CanvasTexture, CircleGeometry, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, type Box3, type Material } from 'three'
import type { CarBody, CarModel, Focus } from '../cars/car'
import type { EngineView, Extra } from './engineView'
import { Flows, type Run } from './flows'
import { glassMaterial } from './materials'
import { meshesOf, type EnginePart } from './model'

/** solid: as it stands in the street. clear: the body is glass. off: only what moves and carries the car */
export type Look = 'solid' | 'clear' | 'off'

/** The whole car around the engine. Its parts can be chosen like those of the engine, but not taken off. */
export class CarView implements Extra {
  look: Look
  hoodOpen = false
  /** Way of the wheels in millimetres, and the steering from -1 to 1 */
  travel = 0
  steer = 0
  readonly flows: Flows
  readonly parts: ReadonlyMap<string, EnginePart>
  private readonly solid = new Map<Mesh, Material | Material[]>()
  private readonly ground: Mesh[]
  private readonly all = new Group()
  private hoodAt = 0

  constructor(
    private readonly view: EngineView,
    readonly model: CarModel,
    readonly body: CarBody | null,
    private readonly bay: Group,
    /** Fuel lines inside the engine, so that the way ends at the valves */
    runs: readonly Run[],
    opening: (gate: string, view: EngineView) => number,
  ) {
    this.look = body ? 'solid' : 'off'
    this.parts = new Map(model.parts.map((p) => [p.id, p]))
    this.ground = floor(model.boxes.car, model.road)
    this.all.add(model.root, bay, ...this.ground)
    if (body) this.all.add(body.root)
    this.all.visible = false
    view.stage.scene.add(this.all)
    this.flows = new Flows(view.stage.scene, [...model.runs, ...runs], opening, {
      scale: 5, open: () => this.here && this.look !== 'solid', enter: () => this.setLook('clear'),
    })
    this.dress()
  }

  private get here(): boolean {
    return this.view.place === 'car'
  }
  /** What hides the parts from a click */
  get cover(): readonly Mesh[] {
    return this.body && this.look === 'solid' ? this.body.shell.filter((m) => this.hoodOpen ? m.parent !== this.body!.hood : true) : []
  }
  get meshes(): readonly Mesh[] {
    return [...this.model.parts.flatMap(meshesOf), ...(this.body?.shell ?? [])]
  }
  isClear = (part: EnginePart): boolean => this.look === 'clear' && this.model.clear.has(part)

  setLook(look: Look): void {
    this.look = look === 'solid' && !this.body ? 'off' : look
    this.dress()
    this.view.arrange()
    this.view.changed()
  }

  setHood(open: boolean): void {
    this.hoodOpen = open
    if (open && this.look !== 'solid') this.look = this.body ? 'solid' : this.look
    this.dress()
    this.view.arrange()
    this.view.changed()
  }

  move(travel: number, steer: number): void {
    this.travel = travel
    this.steer = steer
    this.model.pose(travel, steer)
    // The road stays under the tyres: the body comes up or goes down
    this.ground.forEach((m, i) => (m.position.y = this.model.road + travel - 1 + i * 2))
    this.view.stage.touchShadows()
    this.view.stage.invalidate()
    this.view.changed()
  }

  /** Gives every mesh the surface that belongs to the look. */
  private dress(): void {
    const clear = this.look === 'clear'
    const glassy = [...[...this.model.clear].flatMap(meshesOf), ...(this.body?.shell ?? [])]
    for (const mesh of glassy) {
      if (!this.solid.has(mesh)) this.solid.set(mesh, mesh.material)
      mesh.material = clear ? glassMaterial() : this.solid.get(mesh)!
      mesh.castShadow = !clear && !(this.solid.get(mesh) as Material).transparent
    }
    if (this.body) {
      this.body.root.visible = this.look !== 'off'
      for (const mesh of this.body.inside) mesh.visible = this.look === 'solid'
    }
    this.bay.visible = this.look === 'solid' && this.body !== null
    for (const m of this.ground) m.visible = this.look !== 'clear'
    this.view.stage.touchShadows()
    this.view.stage.invalidate()
  }

  update(view: EngineView, seconds: number): boolean {
    if (this.all.visible !== this.here) {
      this.all.visible = this.here
      view.stage.touchShadows()
    }
    if (!this.here) return this.flows.update(view, seconds)
    let more = this.flows.update(view, seconds)
    const to = this.hoodOpen ? 1 : 0
    if (this.body && this.hoodAt !== to) {
      const by = Math.min(seconds, 0.05) * 1.8
      this.hoodAt = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? to : to > this.hoodAt ? Math.min(to, this.hoodAt + by) : Math.max(to, this.hoodAt - by)
      this.body.hood.rotation.x = -1.02 * this.hoodAt * this.hoodAt * (3 - 2 * this.hoodAt)
      view.stage.touchShadows()
      more = true
    }
    return more
  }

  dispose(): void {
    const surfaces = new Set([...this.solid.values()].flat())
    this.all.traverse((o) => {
      if (o instanceof Mesh) for (const m of [(o as Mesh).material].flat()) surfaces.add(m)
    })
    for (const m of surfaces) m.dispose()
  }

  boxOf(focus: Focus): Box3 {
    return this.model.boxes[focus]
  }
}

/** A light floor with the soft shadow of the car. */
function floor(car: Box3, road: number): Mesh[] {
  const ground = new Mesh(new CircleGeometry(30000, 64), new MeshStandardMaterial({ color: '#7d8387', roughness: 0.75 }))
  ground.receiveShadow = true
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 256
  const g = canvas.getContext('2d')!
  // Rings of ever smaller rectangles, because not every browser can blur a canvas
  for (let i = 0; i < 46; i++) {
    g.fillStyle = `rgba(0, 0, 0, ${0.012 + i * 0.0014})`
    g.beginPath()
    g.roundRect(22 + i * 1.15, 22 + i * 1.15, 212 - i * 2.3, 212 - i * 2.3, 58 - i)
    g.fill()
  }
  const shade = new Mesh(new PlaneGeometry(3000, 6200), new MeshBasicMaterial({ map: new CanvasTexture(canvas), transparent: true, depthWrite: false }))
  ground.position.set((car.min.x + car.max.x) / 2, road - 1, (car.min.z + car.max.z) / 2)
  shade.position.copy(ground.position).setY(road + 1)
  for (const m of [ground, shade]) m.rotation.x = -Math.PI / 2
  return [ground, shade]
}
