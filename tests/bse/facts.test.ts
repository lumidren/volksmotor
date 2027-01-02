import { expect, test } from 'vitest'
import { data } from '../../src/engines/bse/data'
import { fact, facts } from '../../src/engines/bse/facts'
import { sources } from '../../src/engines/bse/sources'
import { factProblems } from '../../src/engines/types'

test('facts follow every trust and source rule', () => {
  expect(factProblems(facts, sources)).toEqual([])
  for (const s of sources) expect(s.url, s.id).toMatch(/^https?:\/\/\S+$/)
})
test('the data page only names facts that exist, and car years are marked as trust C', () => {
  for (const id of [...data.core, ...data.cars, ...Object.values(data.workshop).flat(), ...Object.values(data.compared).flat()]) if (id) fact(id)
  for (const id of data.cars) expect(fact(id).trust, id).toBe('C')
})
test('no column of the comparison shows a fact about another engine code', () => {
  for (const ids of Object.values(data.compared)) data.codes.forEach((code, i) => {
    const id = ids[i]
    if (id) expect(fact(id).documentedFor, `${id} under ${code}`).toContain(code)
  })
})
test('power and torque agree with each other', () => {
  const at = (id: string) => fact(id).value as number
  // At full power the torque must be lower than the peak, and at the peak of the torque the power must be lower than its own
  expect((at('engine-power') * 9549) / at('engine-power-speed')).toBeLessThan(at('engine-torque'))
  expect((at('engine-torque') * at('engine-torque-speed')) / 9549).toBeLessThan(at('engine-power'))
})
