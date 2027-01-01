import { expect, test } from 'vitest'
import { Drive } from '../src/core/drive'

const run = (d: Drive, seconds: number) => {
  for (let i = 0; i < seconds * 60; i++) d.step(1 / 60)
}
test('the engine starts, idles, follows the speed control and stops', () => {
  const d = new Drive(680)
  d.start()
  run(d, 0.8)
  expect(d.state).toBe('starting')
  expect(d.rpm).toBeLessThan(300)
  run(d, 6)
  expect(d.firing).toBe(true)
  expect(Math.abs(d.rpm - 680)).toBeLessThan(15)
  d.target = 6000
  run(d, 6)
  expect(Math.abs(d.rpm - 6000)).toBeLessThan(40)
  d.stop()
  run(d, 6)
  expect(d.state).toBe('off')
  expect(d.rpm).toBe(0)
})
