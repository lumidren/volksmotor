import { expect, test } from 'vitest'
import { compared, cars, core, curves, workshop } from '../src/engines/blf/data'
import { dim, fact } from '../src/engines/blf/facts'

test('the curves agree with each other within 3 percent', () => {
  for (const [rpm, kw, nm] of curves.points) expect(Math.abs((nm * rpm) / 9549 / kw - 1), `${rpm}`).toBeLessThan(0.03)
})
test('the peaks of the curves are the documented ones', () => {
  expect(Math.max(...curves.points.map((p) => p[1]))).toBe(dim('engine-power'))
  expect(Math.max(...curves.points.map((p) => p[2]))).toBe(dim('engine-torque'))
})
test('the page only names facts that exist, and car years are marked as trust C', () => {
  for (const id of [...core, ...cars, ...Object.values(workshop).flat(), ...Object.values(compared).flat()]) if (id) fact(id)
  for (const id of cars) expect(fact(id).trust).toBe('C')
})
test('no column of the comparison shows a fact about another engine code', () => {
  for (const ids of Object.values(compared)) (['BAG', 'BLP', 'BLF'] as const).forEach((code, i) => {
    const id = ids[i]
    if (id) expect(fact(id).documentedFor, `${id} under ${code}`).toContain(code)
  })
})
