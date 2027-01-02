import { expect, test } from 'vitest'
import { runs } from '../src/engines/bse/flows'
import { kit } from '../src/engines/bse/kit'
import { removal } from '../src/engines/bse/removal'
import { checkApart } from './checks/apart'
import { checkDetail } from './checks/detail'
import { checkFlows } from './checks/flows'
import { checkGeometry } from './checks/geometry'
import { checkParts } from './checks/parts'
import { loadModel } from './model'

checkGeometry('bse')
checkApart('bse', removal, 500)
checkDetail('bse', removal)
checkFlows('bse', runs)
checkParts('bse', kit)

test('BSE: the part list of the page is the one of the model', () => {
  expect([...kit.partIds].sort()).toEqual(loadModel('bse').parts.map((p) => p.id).sort())
})
test('BSE: parts that only this code has say so', () => {
  for (const f of kit.families) if (f.ids.some((id) => /^air-(pump|hose|valve)/.test(id))) expect(f.what, f.name).toContain('Only the BSE')
})
test('BSE: sources have a full address, and the years of the cars are marked as trust C', () => {
  for (const s of kit.sources) expect(s.url, s.id).toMatch(/^https?:\/\/\S+$/)
  for (const id of kit.data.cars) expect(kit.fact(id).trust, id).toBe('C')
})
test('BSE: power and torque agree with each other', () => {
  const at = (id: string) => kit.fact(id).value as number
  // At full power the torque must be lower than the peak, and at the peak of the torque the power must be lower than its own
  expect((at('engine-power') * 9549) / at('engine-power-speed')).toBeLessThan(at('engine-torque'))
  expect((at('engine-torque') * at('engine-torque-speed')) / 9549).toBeLessThan(at('engine-power'))
})
