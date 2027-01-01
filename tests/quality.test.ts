import { expect, test } from 'vitest'
import { Governor, levelsFor, type Level } from '../src/core/quality'

/** Runs for some seconds. Each frame takes as long as the level costs. */
function run(pixelRatio: number, small: boolean, seconds: number, time: (level: Level, n: number) => number) {
  const levels = levelsFor(pixelRatio, small)
  const g = new Governor(0, levels.length - 1)
  for (let t = 0, n = 0; t < seconds; n++) {
    const dt = time(levels[g.level]!, n)
    g.frame(dt)
    t += dt
  }
  return { g, level: levels[g.level]!, levels }
}
const at60 = (s: number) => Math.max(1 / 60, s)

test('full detail stays when 60 frames per second are reached', () => {
  const { g } = run(2, false, 30, () => 1 / 60)
  expect(g.level).toBe(0)
  expect(g.fps).toBeCloseTo(60)
})
test('one slow frame now and then changes nothing', () => {
  expect(run(2, false, 30, (_, n) => (n % 15 === 0 ? 0.06 : 1 / 60)).g.level).toBe(0)
})
test('detail goes down until 60 is reached, and no further', () => {
  const { g, levels } = run(2, false, 30, (l) => at60((0.03 * l.pixels ** 2) / 4 + 0.004))
  expect(g.level).toBeGreaterThan(0)
  expect(g.level).toBeLessThan(levels.length - 1)
  expect(g.fps).toBeCloseTo(60)
})
test('a 50 Hz screen or a phone that saves its battery does not lose detail', () => {
  for (const hz of [50, 30]) expect(run(2, false, 60, () => 1 / hz).g.level, `${hz} Hz`).toBe(0)
})
test('every step changes something on a screen with normal pixels', () => {
  const levels = levelsFor(1, false)
  expect(new Set(levels.map((l) => [Math.min(1, l.pixels), l.grain, l.full].join())).size).toBe(levels.length)
  // A laptop whose graphics chip is only slow with pixels still gets down to fewer of them
  const { g, level } = run(1, false, 40, (l) => at60(0.024 * Math.min(1, l.pixels) ** 2 + 0.002))
  expect(level.pixels).toBeLessThan(1)
  expect(g.fps).toBeGreaterThan(56)
})
test('a very slow phone is helped within ten seconds and never gets the full model', () => {
  const { g, levels } = run(3, true, 10, (l) => at60(0.1 * (l.pixels / 1.5) ** 2 * (l.grain ? 1 : 0.6) + 0.003))
  expect(g.fps).toBeGreaterThan(55)
  expect(levels.every((l) => !l.full)).toBe(true)
})
