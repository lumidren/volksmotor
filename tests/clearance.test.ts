import { Matrix4, Box3, type Mesh } from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { expect, it } from 'vitest'
import { assemble } from '../src/engines/blf/build'
import { buildShapes } from '../src/engines/blf/build/shapes'

/**
 * Parts that are pressed or screwed together and share a surface on purpose.
 * Nothing in the bottom end needs an entry: every fit has a small real gap.
 */
const fits: readonly (readonly [RegExp, RegExp])[] = []

it('no two parts pass through each other at any crank angle', { timeout: 60000 }, () => {
  const model = assemble(buildShapes())
  const trees = new Map(model.parts.map((p) => [p.mesh.geometry, new MeshBVH(p.mesh.geometry)]))
  // Parts of one body never move against each other, so they are compared once
  const body = (id: string) => {
    const number = id.match(/\d$/)?.[0] ?? ''
    if (id === 'crankshaft') return 'crankshaft'
    if (id.startsWith('rod')) return `rod ${number}`
    if (/^(piston|pin|ring)/.test(id)) return `piston ${number}`
    return 'block'
  }
  const box = (m: Mesh) => new Box3().copy(m.geometry.boundingBox!).applyMatrix4(m.matrixWorld)
  const hits = new Set<string>()
  const toLocal = new Matrix4()
  for (let angle = 0; angle < 360; angle += 15) {
    model.pose(angle)
    model.root.updateMatrixWorld(true)
    const boxes = new Map(model.parts.map((p) => [p, box(p.mesh)]))
    for (let i = 0; i < model.parts.length; i++) {
      for (let j = i + 1; j < model.parts.length; j++) {
        const a = model.parts[i]!
        const b = model.parts[j]!
        const name = `${a.id} and ${b.id}`
        if (hits.has(name) || (angle > 0 && body(a.id) === body(b.id))) continue
        if (!boxes.get(a)!.intersectsBox(boxes.get(b)!)) continue
        if (fits.some(([p, q]) => (p.test(a.id) && q.test(b.id)) || (p.test(b.id) && q.test(a.id)))) continue
        toLocal.copy(a.mesh.matrixWorld).invert().multiply(b.mesh.matrixWorld)
        b.mesh.geometry.boundsTree = trees.get(b.mesh.geometry)!
        if (trees.get(a.mesh.geometry)!.intersectsGeometry(b.mesh.geometry, toLocal)) hits.add(name)
      }
    }
  }
  expect([...hits].join("\n")).toBe("")
})
