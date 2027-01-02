import { expect, test } from 'vitest'
import { Apart } from '../../src/core/apart'
import { exchange } from '../../src/core/pack'
import { assemble } from '../../src/engines/bse/build'
import type { Shapes } from '../../src/engines/bse/build/shapes'
import { removal } from '../../src/engines/bse/removal'
import { loadShapes } from './model'

test('detail can go up and down at any moment', () => {
  const shown = loadShapes(true)
  const light = Object.fromEntries(Object.entries(shown).map(([n, g]) => [n, g.clone()]))
  const full = loadShapes()
  const model = assemble(shown as Shapes)
  const apart = new Apart(model, removal)
  const size = apart.range.clone()
  const change = (to: typeof full, angle: number, amount: number) => {
    apart.restore()
    model.pose(angle, { flaps: 0.5 }, 3)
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
