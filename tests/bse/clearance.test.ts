import { expect, it } from 'vitest'
import { collisions, type Touching } from '../shared/clearance'
import { loadExactModel } from './model'

/** Surfaces that touch on purpose, with the reason. */
const touching: Touching = [
  [/^camshaft$/, /follower/, 'the cam rolls on the roller'],
  [/follower/, /valve-\d/, 'the finger presses on the valve stem'],
  [/follower/, /lifter/, 'the finger rests on the ball of the lifter'],
  [/^toothed-belt$/, /pulley$|wheel$|roller$/, 'the belt runs on its wheels; tested in belt.test.ts'],
  [/^change-over-valve-n156$/, /^(change-over-vacuum-unit|intake-manifold-upper)$/, 'its hoses are pushed on, and it is clipped to the manifold'],
  [/^ribbed-belt$/, /pulley$|roller$|alternator-rotor/, 'the belt runs on its pulleys'],
]
/** Parts of one body never move against each other. */
const body = (id: string) => {
  const number = id.match(/\d$/)?.[0] ?? ''
  if (/^(crankshaft|crank-(sender|sprocket|pulley|belt)|flywheel)/.test(id)) return 'crankshaft'
  if (/^oil-pump-(drive-gear|sprocket)/.test(id)) return 'oil pump shaft'
  if (/^coolant-pump-(impeller|wheel)/.test(id)) return 'coolant pump shaft'
  if (/^(oil-pump-idle-gear|thermostat|thermostat-spring|throttle-plate|change-over-flaps|belt-tensioner-roller|ribbed-belt-roller|alternator-rotor|compressor-pulley|toothed-belt)$/.test(id)) return id
  if (/^rod/.test(id)) return `rod ${number}`
  if (/^(piston|pin|ring)-/.test(id)) return `piston ${number}`
  if (/^(intake|exhaust)-(valve|retainer)/.test(id)) return id.replace('retainer', 'valve')
  if (/^(intake|exhaust)-(spring|follower)/.test(id)) return id
  if (/^camshaft(-pulley.*)?$/.test(id)) return 'camshaft'
  return 'block'
}

it('no two parts pass through each other at any crank angle', { timeout: 60000 }, () => {
  expect(collisions(loadExactModel(), touching, body).join('\n')).toBe('')
})
