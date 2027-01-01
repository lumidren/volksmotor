import { Group, Mesh, type Material, type Object3D } from 'three'
import type { EngineView, Extra } from './engineView'

/** The surroundings of the engine in a car. They fade away when the engine is looked at alone. */
export class Bay implements Extra {
  private shown = 1
  private wanted = 1
  private readonly materials: Material[]
  private readonly rest = new Map<Material, number>()

  constructor(
    root: Object3D,
    private readonly group: Group,
  ) {
    const all = new Set<Material>()
    group.traverse((o) => {
      if (!(o instanceof Mesh)) return
      all.add(o.material as Material)
      o.raycast = () => undefined
    })
    this.materials = [...all]
    for (const m of this.materials) this.rest.set(m, m.transparent ? m.opacity : 1)
    root.add(group)
  }

  get on(): boolean {
    return this.wanted === 1
  }

  show(on: boolean, view: EngineView): void {
    if (this.on === on) return
    this.wanted = on ? 1 : 0
    view.smokeVisible = !on
    view.stage.setFloorVisible(!on)
    view.stage.setLight(on)
    view.stage.invalidate()
  }

  update(view: EngineView, seconds: number): boolean {
    // Anything that opens the engine takes it out of the car
    if (this.on && view.engineOpen) this.show(false, view)
    if (this.shown === this.wanted) return false
    const step = Math.min(seconds, 0.05) * 2.6
    this.shown = this.wanted > this.shown ? Math.min(1, this.shown + step) : Math.max(0, this.shown - step)
    this.group.visible = this.shown > 0
    const solid = this.shown === 1
    for (const m of this.materials) {
      const full = this.rest.get(m)!
      const clear = !solid || full < 1
      if (m.transparent !== clear) {
        m.transparent = clear
        m.needsUpdate = true
      }
      m.opacity = full * this.shown
    }
    view.stage.touchShadows()
    return this.shown !== this.wanted
  }
}
