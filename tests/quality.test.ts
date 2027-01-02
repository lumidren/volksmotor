import { expect, test } from 'vitest'
import { costsOf, Governor, levelsFor, type Level } from '../src/core/quality'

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

/** Runs with the time of the graphics chip. The screen still shows at most 60 pictures a second. */
function timed(pixelRatio: number, seconds: number, chip: (level: Level, t: number) => number) {
  const levels = levelsFor(pixelRatio, false)
  const g = new Governor(0, levels.length - 1, costsOf(levels, pixelRatio))
  const seen: number[] = []
  let late = 0
  for (let t = 0; t < seconds; ) {
    const ms = chip(levels[g.level]!, t)
    const dt = Math.max(1 / 60, ms / 1000)
    g.frame(dt, true)
    g.measured(ms)
    if (t > 1.5 && ms > 16.7) late += dt
    if (seen.at(-1) !== g.level) seen.push(g.level)
    t += dt
  }
  return { g, level: levels[g.level]!, seen, late }
}
test('the graphics chip: a slow one reaches 60 within a second and a half and stays there', () => {
  for (const k of [18, 30, 55]) {
    const { late, seen } = timed(2, 60, (l) => (k * Math.min(2, l.pixels) ** 2 * (l.grain ? 1 : 0.75)) / 4 + 1.5)
    expect(late, `${k} ms`).toBe(0)
    expect(seen.length, `${k} ms: ${seen.join()}`).toBeLessThan(5)
  }
})
test('the graphics chip: a fast one keeps every detail', () => {
  expect(timed(2, 60, () => 6).seen).toEqual([0])
})
test('the graphics chip: detail comes back after a heavy moment', () => {
  const { g, seen } = timed(2, 40, (l, t) => (t > 5 && t < 12 ? 22 : 5) * (Math.min(2, l.pixels) ** 2 / 4))
  expect(Math.max(...seen)).toBeGreaterThan(0)
  expect(g.level).toBe(0)
})
test('a timer that is wrong is not trusted for long', () => {
  const levels = levelsFor(2, false)
  const g = new Governor(0, levels.length - 1, costsOf(levels, 2))
  for (let t = 0; t < 25; ) {
    const dt = Math.max(1 / 60, (0.04 * levels[g.level]!.pixels ** 2) / 4)
    g.frame(dt, true)
    g.measured(0.01)
    t += dt
  }
  expect(g.level).toBeGreaterThan(0)
  expect(g.fps).toBeGreaterThan(56)
})
