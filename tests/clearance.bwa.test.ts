import { expect, it } from 'vitest'
import { collisions, type Touching } from './clearance'

const touching: Touching = [
  [/camshaft$/, /follower/, 'the cam rolls on the roller'],
  [/follower/, /valve-\d/, 'the finger presses on the valve stem'],
  [/follower/, /lifter/, 'the finger rests on the ball of the lifter'],
]
/** What a part moves with. */
const body = (id: string): string => {
  const number = id.match(/\d[ab]?$/)?.[0] ?? ''
  if (/^crankshaft/.test(id)) return 'crankshaft'
  if (/^rod/.test(id)) return `rod ${number}`
  if (/^(piston|pin|ring)-/.test(id)) return `piston ${number}`
  if (/^(intake|exhaust)-(valve|retainer)/.test(id)) return id.replace('retainer', 'valve')
  if (/^(intake|exhaust)-(spring|follower)/.test(id)) return id
  if (/^inlet-camshaft$/.test(id)) return 'inlet camshaft'
  if (/^exhaust-camshaft$/.test(id)) return 'exhaust camshaft'
  return 'block'
}

it('BWA: no two parts pass through each other at any crank angle', { timeout: 60000 }, () => {
  expect(collisions('bwa', touching, body).join('\n')).toBe('')
})
