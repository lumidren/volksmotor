import { Box3 } from 'three'
import { expect, test } from 'vitest'
import { meshesOf } from '../src/core/model'
import { loadModel } from './model'

/** The views are called after the sides of the engine, so the sides have to be right. */
for (const id of ['blf', 'bwa', 'ccz', 'r32', 'r36']) {
  test(`${id.toUpperCase()}: the intake is on the side that the view says`, async () => {
    const { kit } = (await import(`../src/engines/${id}/kit.ts`)) as { kit: { mechanics(): Promise<{ intake?: 1 | -1 }> | { intake?: 1 | -1 } } }
    const { intake = 1 } = await kit.mechanics()
    const model = loadModel(id)
    model.root.updateMatrixWorld(true)
    const middle = (test: RegExp) => {
      const box = new Box3()
      for (const p of model.parts) if (test.test(p.id)) for (const m of meshesOf(p)) box.expandByObject(m)
      return (box.min.z + box.max.z) / 2
    }
    expect(Math.sign(middle(/^intake-manifold-screws$/))).toBe(intake)
    expect(Math.sign(middle(/^exhaust-manifold/))).toBe(-intake)
  })
}
