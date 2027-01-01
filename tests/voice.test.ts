import { expect, test } from 'vitest'
import { Voice } from '../src/core/voice'

const RATE = 48000
function play(rpm: number, load: number, seconds = 1.5, firing = true, starter = false) {
  const v = new Voice(RATE)
  Object.assign(v.state, { rpm, load, firing, starter })
  const out = new Float32Array(Math.round((RATE * seconds) / 128) * 128)
  for (let i = 0; i < out.length; i += 128) v.run(out.subarray(i, i + 128), new Float32Array(128))
  return out.subarray(RATE / 2)
}
const loudness = (s: Float32Array) => Math.sqrt(s.reduce((a, x) => a + x * x, 0) / s.length)
/** Strength of one frequency in the sound */
function tone(s: Float32Array, f: number): number {
  let [re, im] = [0, 0]
  for (let i = 0; i < s.length; i++) {
    re += s[i]! * Math.cos((i * f * Math.PI * 2) / RATE)
    im += s[i]! * Math.sin((i * f * Math.PI * 2) / RATE)
  }
  return Math.hypot(re, im) / s.length
}

test('the sound stays clean at every speed', () => {
  for (const rpm of [240, 680, 2000, 4000, 6000]) for (const load of [0.1, 1]) {
    const s = play(rpm, load)
    expect(s.every(Number.isFinite), `${rpm}`).toBe(true)
    expect(Math.max(...s.map(Math.abs))).toBeLessThanOrEqual(0.8)
    expect(loudness(s), `${rpm} at ${load}`).toBeGreaterThan(0.01)
  }
})
test('the strongest low tone is the firing of the cylinders, two in every turn', () => {
  for (const rpm of [1500, 3000, 4500]) {
    const s = play(rpm, 0.8, 2)
    const firing = tone(s, rpm / 30)
    for (const other of [0.7, 1.3, 1.6]) expect(firing, `${rpm}`).toBeGreaterThan(tone(s, (rpm / 30) * other) * 3)
  }
})
test('full load is louder than idle, and a standing engine is silent', () => {
  expect(loudness(play(4000, 1))).toBeGreaterThan(loudness(play(680, 0.15)) * 1.5)
  expect(loudness(play(0, 0, 1.5, false))).toBeLessThan(1e-4)
})
