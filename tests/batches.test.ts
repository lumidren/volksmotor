import { InstancedMesh, Matrix4, Scene } from 'three'
import { expect, test } from 'vitest'
import { Batches } from '../src/core/batches'
import { meshesOf } from '../src/core/model'
import { loadModel } from './model'

const seen = (o: { layers: { mask: number } }) => (o.layers.mask & 1) !== 0
for (const engine of ['blf', 'r36']) {
  test(`${engine.toUpperCase()}: parts of one shape are drawn together, each in its own place`, () => {
    const model = loadModel(engine)
    const scene = new Scene()
    scene.add(model.root)
    const own = model.parts.flatMap(meshesOf).length
    const batches = new Batches(scene, model)
    const gone = model.parts.find((p) => p.id === 'intake-valve-2a')!
    gone.mesh.visible = false
    model.pose(213)
    batches.update(true)
    const groups = scene.children.filter((c): c is InstancedMesh => c instanceof InstancedMesh && c.visible)
    const alone = model.parts.flatMap(meshesOf).filter((m) => m.visible && seen(m))
    expect(groups.length + alone.length).toBeLessThan(own * 0.6)
    // Every visible part is drawn exactly once, where it belongs
    const drawn = groups.reduce((n, g) => n + g.count, 0)
    expect(drawn + alone.length).toBe(own - 1)
    const at = new Matrix4()
    for (const m of model.parts.map((p) => p.mesh).filter((m) => m.visible && !seen(m))) {
      const group = groups.find((g) => g.geometry === m.geometry && g.material === m.material)!
      let gap = Infinity
      for (let i = 0; i < group.count; i++) {
        group.getMatrixAt(i, at)
        gap = Math.min(gap, Math.max(...at.elements.map((v, k) => Math.abs(v - m.matrixWorld.elements[k]!))))
      }
      expect(gap, m.name).toBeLessThan(1e-3)
    }
    // While the engine is cut, every part is drawn on its own again
    batches.update(false)
    expect(model.parts.every((p) => seen(p.mesh))).toBe(true)
    expect(groups.every((g) => !g.visible)).toBe(true)
  })
}
