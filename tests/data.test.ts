import { describe, expect, test } from 'vitest'
import { engines } from '../src/engines'
import { kit as blf } from '../src/engines/blf/kit'
import { kit as bwa } from '../src/engines/bwa/kit'
import { kit as ccz } from '../src/engines/ccz/kit'
import { kit as r32 } from '../src/engines/r32/kit'
import { kit as r36 } from '../src/engines/r36/kit'
import type { EngineKit } from '../src/engines/kit'
import { amount, factProblems } from '../src/engines/types'

const kits: Record<string, EngineKit> = { blf, bwa, ccz, r32, r36 }

test('every engine in the menu is checked here', () => {
  expect(Object.keys(kits).sort()).toEqual(engines.map((e) => e.id).sort())
})
for (const entry of engines) {
  const kit = kits[entry.id]!
  const { data } = kit
  describe(entry.code, () => {
    test('the card in the menu shows the documented values', () => {
      for (const c of entry.card) expect(amount(kit.fact(c.fact)), c.label).toBe(c.value)
      expect(kit.title).toContain(entry.name)
      expect(kit.title).toContain(entry.code)
    })
    test('its facts follow the rules', () => {
      expect(factProblems(kit.facts, kit.sources)).toEqual([])
    })
    test('the curves agree with each other within 3 percent, and peak where the facts say', () => {
      if (!data.curves) return
      const { points, start } = data.curves
      for (const [rpm, kw, nm] of points) expect(Math.abs((nm * rpm) / 9549 / kw - 1), `${rpm}`).toBeLessThan(0.03)
      expect(Math.max(...points.map((p) => p[1]))).toBe(kit.fact('engine-power').value)
      expect(Math.max(...points.map((p) => p[2]))).toBe(kit.fact('engine-torque').value)
      expect(points.some((p) => p[0] === start)).toBe(true)
    })
    test('the page only names facts that exist, and no torque with trust C', () => {
      for (const id of [...data.core, ...data.cars, ...data.workshop.flatMap((w) => w.facts), ...(data.compared?.rows.flatMap((r) => r.facts) ?? [])]) if (id) kit.fact(id)
      for (const f of kit.facts) if (f.id.startsWith('torque-')) expect(f.trust, f.id).not.toBe('C')
    })
    test('no column of the comparison shows a fact about another engine code', () => {
      for (const r of data.compared?.rows ?? []) data.compared!.codes.forEach((code, i) => {
        const id = r.facts[i]
        if (id) expect(kit.fact(id).documentedFor as readonly string[], `${id} under ${code}`).toContain(code)
      })
    })
  })
}
