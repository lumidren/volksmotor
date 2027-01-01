import { BoxGeometry, Mesh, PerspectiveCamera } from 'three'
import { expect, test } from 'vitest'
import { pick } from '../src/core/pick'
import { loadModel } from './model'

const model = loadModel()
/** Looks straight down on the engine. */
const camera = new PerspectiveCamera(26, 1, 20, 6000)
camera.position.set(20, 1600, -70)
camera.lookAt(20, 0, -70)
camera.updateMatrixWorld()
const plain = () => false
const thing = (y: number) => {
  const box = new Mesh(new BoxGeometry(900, 20, 900))
  box.position.set(0, y, 0)
  box.updateMatrixWorld()
  return box
}

test('the nearest part is found', () => {
  expect(pick(0, 0, camera, model, null, plain)?.id).toBe('engine-cover')
  expect(pick(0.99, 0.99, camera, model, null, plain)).toBeNull()
})
test('nothing is found behind something that stands in front', () => {
  expect(pick(0, 0, camera, model, null, plain, [thing(800)])).toBeNull()
  expect(pick(0, 0, camera, model, null, plain, [thing(-400)])?.id).toBe('engine-cover')
})
test('what the cut has taken away cannot be chosen', () => {
  const found = pick(0, 0, camera, model, { axis: 'y', at: 300, side: 1 }, plain)
  expect(found).not.toBeNull()
  expect(found!.id).not.toBe('engine-cover')
})
test('glass is only chosen when nothing solid lies behind it', () => {
  const found = pick(0, 0, camera, model, null, (p) => /^(engine-cover|air-filter|camshaft-housing|cylinder-)/.test(p.id))
  expect(found).not.toBeNull()
  expect(found!.id).not.toMatch(/^(engine-cover|cylinder-head)$/)
})
