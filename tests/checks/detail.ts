import { expect, test } from 'vitest'
import { Apart, type Step } from '../../src/core/apart'
import { exchange } from '../../src/core/pack'
import { build, loadShapes } from '../model'

/** Changes between the light and the full model at different moments. */
export function checkDetail(engine: string, removal: readonly Step[]): void {
test(`${engine.toUpperCase()}: detail can go up and down at any moment`, () => {
  const shown = loadShapes(true, engine)
  const light = Object.fromEntries(Object.entries(shown).map(([n, g]) => [n, g.clone()]))
  const full = loadShapes(false, engine)
  const model = build(engine, shown)
  const apart = new Apart(model, removal)
  const size = apart.range.clone()
  const change = (to: typeof full, angle: number, amount: number) => {
    apart.restore()
    model.pose(angle, { advance: 7, flaps: 0.5 }, 3)
    apart.amount = amount
    apart.apply()
    apart.forget()
    exchange(shown, to)
    apart.layout()
    apart.restore()
    model.pose(angle)
    apart.apply()
    expect(apart.amount).toBe(amount)
  }
  for (const [to, angle, amount] of [[full, 0, 0], [light, 217, 0], [full, 500, 0.7], [light, 33, 1], [full, 90, 0]] as const) change(to, angle, amount)
  expect(apart.range.min.distanceTo(size.min)).toBeLessThan(12)
  expect(apart.range.max.distanceTo(size.max)).toBeLessThan(12)
})
}
