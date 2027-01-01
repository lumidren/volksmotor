import { Matrix4, Box3, type Mesh } from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { expect, it } from 'vitest'
import { assemble } from '../src/engines/blf/build'
import { buildShapes } from '../src/engines/blf/build/shapes'

/** Surfaces that touch on purpose, with the reason. */
const touching: readonly (readonly [RegExp, RegExp, string])[] = [
  [/camshaft$/, /follower/, 'the cam rolls on the roller'],
  [/follower/, /valve-\d/, 'the finger presses on the valve stem'],
  [/follower/, /lifter/, 'the finger rests on the ball of the lifter'],
  [/timing-chain/, /sprocket$|adjuster-housing|rail$/, 'the chain runs on its teeth and rails; tested in timing.test.ts'],
]

it('no two parts pass through each other at any crank angle', { timeout: 60000 }, () => {
  const model = assemble(buildShapes())
  const trees = new Map(model.parts.map((p) => [p.mesh.geometry, new MeshBVH(p.mesh.geometry)]))
  // Parts of one body never move against each other, so they are compared once
  const body = (id: string) => {
    const number = id.match(/\d[ab]?$/)?.[0] ?? ''
    if (/^crank/.test(id)) return 'crankshaft'
    if (/^rod/.test(id)) return `rod ${number}`
    if (/^(piston|pin|ring)-/.test(id)) return `piston ${number}`
    if (/^(intake|exhaust)-(valve|retainer)/.test(id)) return id.replace('retainer', 'valve')
    if (/^(intake|exhaust)-(spring|follower)/.test(id)) return id
    if (/^(inlet-camshaft|cam-adjuster-rotor|cam-adjuster-bolt)$/.test(id)) return 'inlet camshaft'
    if (/^(exhaust-camshaft|exhaust-sprocket.*)$/.test(id)) return 'exhaust camshaft'
    if (/^cam-adjuster-(housing|cover)$/.test(id)) return 'adjuster'
    return 'block'
  }
  const box = (m: Mesh) => new Box3().copy(m.geometry.boundingBox!).applyMatrix4(m.matrixWorld)
  const solid = model.parts.filter((p) => !p.more)
  const hits = new Set<string>()
  const toLocal = new Matrix4()
  // Two turns in uneven steps, with the cam adjuster at each end of its range in turn
  for (let angle = 0; angle < 720; angle += 37) {
    model.pose(angle, (angle / 37) % 2 ? model.maxAdvance : 0)
    model.root.updateMatrixWorld(true)
    const boxes = new Map(model.parts.map((p) => [p, box(p.mesh)]))
    for (let i = 0; i < solid.length; i++) {
      for (let j = i + 1; j < solid.length; j++) {
        const a = solid[i]!
        const b = solid[j]!
        const name = `${a.id} and ${b.id}`
        // Cylinders 3 and 4 are copies of 1 and 2, so their motion adds nothing new
        if (angle > 0 && /[34][ab]?$/.test(`${a.id} ${b.id}`)) continue
        if (hits.has(name) || (angle > 0 && body(a.id) === body(b.id))) continue
        if (!boxes.get(a)!.intersectsBox(boxes.get(b)!)) continue
        if (touching.some(([p, q]) => (p.test(a.id) && q.test(b.id)) || (p.test(b.id) && q.test(a.id)))) continue
        toLocal.copy(a.mesh.matrixWorld).invert().multiply(b.mesh.matrixWorld)
        b.mesh.geometry.boundsTree = trees.get(b.mesh.geometry)!
        if (trees.get(a.mesh.geometry)!.intersectsGeometry(b.mesh.geometry, toLocal)) hits.add(name)
      }
    }
  }
  expect([...hits].join("\n")).toBe("")
})
