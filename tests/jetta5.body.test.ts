import { Vector3 } from 'three'
import { expect, it } from 'vitest'
import { at, flap } from '../src/cars/jetta5/build/layout'
import { meshesOf } from '../src/core/model'
import { loadCar } from './model'

it('Jetta 5: the filler neck and its cap stay behind the closed fuel flap', () => {
  const car = loadCar('jetta5')
  car.pose(0, 0)
  car.root.updateMatrixWorld(true)
  const middle = new Vector3(...at(...flap.at))
  // `s` runs to the back, +z to the front
  const out = new Vector3(flap.out[0], flap.out[1], -flap.out[2]).normalize()
  const v = new Vector3()
  let most = -Infinity
  for (const mesh of meshesOf(car.parts.find((p) => p.id === 'filler-neck')!)) {
    const p = mesh.geometry.getAttribute('position')
    for (let i = 0; i < p.count; i++) most = Math.max(most, v.fromBufferAttribute(p, i).applyMatrix4(mesh.matrixWorld).sub(middle).dot(out))
  }
  // 12 mm are left for the sheet, which bends inwards at its upper edge
  expect(most).toBeLessThan(-12)
  expect(most).toBeGreaterThan(-40)
})
