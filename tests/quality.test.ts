import { expect, test } from 'vitest'
import { Governor, levels } from '../src/core/quality'

const run = (g: Governor, frames: number, time: (level: number) => number) => {
  for (let i = 0; i < frames; i++) g.frame(time(g.level))
}

test('full detail stays when 60 frames per second are reached', () => {
  const g = new Governor(0)
  run(g, 2000, () => 1 / 60)
  expect(g.level).toBe(0)
  expect(g.fps).toBeCloseTo(60)
})
test('one slow frame now and then changes nothing', () => {
  const g = new Governor(0)
  let n = 0
  run(g, 2000, () => (++n % 15 === 0 ? 0.06 : 1 / 60))
  expect(g.level).toBe(0)
})
test('detail goes down until 60 is reached, and no further', () => {
  const g = new Governor(0)
  run(g, 2000, (level) => Math.max(1 / 60, (0.03 * levels[level]!.pixels ** 2) / 4 + 0.004))
  expect(g.level).toBeGreaterThan(0)
  expect(g.level).toBeLessThan(levels.length - 1)
  expect(g.fps).toBeCloseTo(60)
})
test('a 50 Hz screen does not cost detail', () => {
  const g = new Governor(0)
  run(g, 4000, () => 1 / 50)
  expect(g.level).toBe(0)
})
