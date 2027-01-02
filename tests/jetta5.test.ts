import { Vector3 } from 'three'
import { describe, expect, it } from 'vitest'
import { car } from '../src/cars/jetta5'
import { feedEnd } from '../src/cars/jetta5/build/layout'
import { carFacts } from '../src/cars/jetta5/facts'
import { runs } from '../src/cars/jetta5/scene/flows'
import { runs as engineRuns } from '../src/engines/bse/flows'
import { kit } from '../src/engines/bse/kit'
import { describe as about } from '../src/engines/info'
import { factProblems } from '../src/engines/types'
import { strings } from '../src/strings.en'
import { checkFlows } from './checks/flows'
import { checkGeometry } from './checks/geometry'
import { bare, checkTexts, tokens } from './checks/parts'
import { loadCar } from './model'

const { info, sources } = car
const ids = loadCar('jetta5').parts.map((p) => p.id)
checkGeometry('jetta5')
checkFlows('jetta5', runs)
checkTexts('jetta5', info, { faults: {}, sources, fact: (id) => {
  const f = car.fact(id)
  if (!f) throw new Error(`No fact ${id}`)
  return f
} })

describe('Jetta 5', () => {
  const engine = about(kit.partIds, kit.families, { ...strings.sides, ...kit.words })
  it('stands around the 1.6 MPI', () => {
    expect(kit.car).toBe(car)
  })
  it('has a text for every part, and no text without one', () => {
    expect([...info.keys()].sort()).toEqual([...ids].sort())
  })
  it('shares no id and no name with the engine, and every name is unique', () => {
    expect(ids.filter((id) => engine.has(id))).toEqual([])
    const names = [...info.values(), ...engine.values()].map((i) => i.name)
    expect(names.filter((n, i) => names.indexOf(n) !== i)).toEqual([])
  })
  it('shares no id of a fact or a source with the engine', () => {
    expect(kit.facts.filter((f) => carFacts.has(f.id)).map((f) => f.id)).toEqual([])
    expect(kit.sources.filter((s) => sources.some((o) => o.id === s.id)).map((s) => s.id)).toEqual([])
  })
  it('has facts that follow every trust and source rule, and every one is shown somewhere', () => {
    expect(factProblems([...carFacts.values()], sources)).toEqual([])
    const used = new Set([...info.values()].flatMap((i) => [...(i.facts ?? []), ...(i.work ?? []), ...tokens(i.how), ...tokens(i.what)]))
    // The outer sizes belong to no part. They are on the data page
    expect([...carFacts.keys()].filter((id) => !used.has(id))).toEqual(['car-length', 'car-width', 'car-height', 'wheelbase'])
    for (const id of car.data.facts) expect(car.fact(id), id).toBeDefined()
    for (const s of sources) expect(s.url, s.id).toMatch(/^https:\/\/\S+$/)
  })
  it('has no number in a text unless it comes from a fact', () => {
    for (const i of info.values()) for (const s of [i.what, i.how, ...(i.notes ?? []).map((n) => n.text)]) expect(bare(s), i.id).toBeNull()
  })
  it('has a fuel line that ends where the fuel line of the engine begins', () => {
    const starts = engineRuns.filter((r) => r.flow === 'fuel').map((r) => new Vector3(...r.path[0]!).distanceTo(new Vector3(...feedEnd)))
    expect(Math.min(...starts)).toBeLessThan(12)
  })
})
