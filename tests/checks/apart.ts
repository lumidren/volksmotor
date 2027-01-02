import { Box3, InstancedMesh, Matrix4, Vector3 } from 'three'
import { expect, test } from 'vitest'
import { Apart, type Step } from '../../src/core/apart'
import { meshesOf } from '../../src/core/model'
import { loadModel } from '../model'

/** Takes an engine apart completely and puts it together again. `pieceCount` is the least number of single pieces. */
export function checkApart(engine: string, removal: readonly Step[], pieceCount: number): void {
const model = loadModel(engine)
const apart = new Apart(model, removal)

const places = () => model.parts.flatMap((p) => meshesOf(p).map((m) => {
  m.updateWorldMatrix(true, false)
  return [...m.matrixWorld.elements, ...(m instanceof InstancedMesh ? m.instanceMatrix.array : [])]
}))

/** World box of every single piece: each bolt, ring, clip and chain link. */
function pieces() {
  const out: { name: string; box: Box3 }[] = []
  const own = new Matrix4()
  const v = new Vector3()
  for (const p of model.parts) {
    for (const mesh of meshesOf(p)) {
      mesh.updateWorldMatrix(true, false)
      const g = mesh.geometry
      const starts = (g.userData['pieces'] as number[] | undefined) ?? [0]
      const at = g.getAttribute('position')
      const index = g.getIndex()!
      for (let i = 0; i < (mesh instanceof InstancedMesh ? mesh.count : 1); i++) {
        own.copy(mesh.matrixWorld)
        if (mesh instanceof InstancedMesh) {
          const m = new Matrix4()
          mesh.getMatrixAt(i, m)
          own.multiply(m)
        }
        starts.forEach((from, k) => {
          const box = new Box3()
          for (let n = from; n < (starts[k + 1] ?? index.count); n++) box.expandByPoint(v.fromBufferAttribute(at, index.getX(n)).applyMatrix4(own))
          // The copies inside a casting belong to one solid part
          out.push({ name: `${p.id} ${p.id.endsWith('-chain') ? i : 0} ${k}`, box })
        })
      }
    }
  }
  return out
}

test(`${engine.toUpperCase()}: every part except the block has a way off`, () => {
  expect(removal.map((s) => s.id).sort()).toEqual(model.parts.map((p) => p.id).filter((id) => id !== 'cylinder-block').sort())
})

test(`${engine.toUpperCase()}: the parts can be taken off one after another, and nothing holds itself`, () => {
  const gone = new Set<string>()
  for (let more = true; more; ) {
    more = false
    for (const s of removal) if (!gone.has(s.id) && s.needs.every((n) => gone.has(n))) more = !!gone.add(s.id)
  }
  expect(removal.filter((s) => !gone.has(s.id)).map((s) => s.id)).toEqual([])
})

test(`${engine.toUpperCase()}: fully apart, no two pieces overlap, at any crank angle`, () => {
  const hits = new Set<string>()
  for (const angle of [0, 75, 190, 310, 445, 600]) {
    apart.restore()
    model.pose(angle)
    apart.amount = 1
    apart.apply()
    const all = pieces()
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
      const [a, b] = [all[i]!, all[j]!]
      if (a.name !== b.name && a.box.intersectsBox(b.box)) hits.add(`${a.name} and ${b.name}`)
    }
  }
  expect([...hits].slice(0, 30)).toEqual([])
  expect(pieces().length).toBeGreaterThan(pieceCount)
})

test(`${engine.toUpperCase()}: back together, every part is exactly where it was`, () => {
  apart.amount = 0
  apart.restore()
  model.pose(123)
  apart.apply()
  const before = places()
  const corners = model.parts.map((p) => [...p.mesh.geometry.getAttribute('position').array].reduce((a, b) => a + b, 0))
  for (const amount of [0.2, 0.55, 1, 0.3, 0]) {
    apart.restore()
    model.pose(amount === 0 ? 123 : 300)
    apart.amount = amount
    apart.apply()
  }
  const after = places()
  let worst = 0
  before.forEach((m, i) => m.forEach((n, k) => (worst = Math.max(worst, Math.abs(n - after[i]![k]!)))))
  expect(worst).toBeLessThan(0.001)
  expect(model.parts.map((p) => [...p.mesh.geometry.getAttribute('position').array].reduce((a, b) => a + b, 0))).toEqual(corners)
})
}
