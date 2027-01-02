import { expect, it } from 'vitest'
import { loadExactModel } from './model'
import { collisions, type Touching } from './shared/clearance'

/** Surfaces that touch on purpose, with the reason. */
const touching: Touching = [
  [/camshaft$/, /follower/, 'the cam rolls on the roller'],
  [/follower/, /valve-\d/, 'the finger presses on the valve stem'],
  [/follower/, /lifter/, 'the finger rests on the ball of the lifter'],
  [/fuel-pump-tappet/, /inlet-camshaft$/, 'the double cam pushes the tappet'],
  [/^belt$/, /pulley$|roller$|alternator-rotor/, 'the belt runs on its pulleys'],
  [/cylinder-block/, /oil-pump-tensioner-spring/, 'the pin of the spring is pressed into the block'],
  [/coolant-hoses/, /distribution-housing|oil-cooler-pipes|egr-valve/, 'hoses are pushed over their spigots'],
  [/^oil-cooler$/, /oil-cooler-pipes/, 'the pipes are soldered into the cooler'],
  [/intake-flaps/, /flap-vacuum-unit/, 'the rod of the vacuum unit holds the lever of the flaps'],
  [/flap-valve-n316/, /flap-vacuum-unit|intake-manifold-upper/, 'its hoses are pushed on, and it is clipped to the manifold'],
  [/engine-cover-base/, /sensor-g299/, 'the sender is pushed into the wall of the filter housing'],
  [/^catalyst$/, /lambda-probe/, 'the probe is screwed into the catalyst'],
  [/timing-chain/, /sprocket$|adjuster-housing|rail$/, 'the chain runs on its teeth and rails; tested in timing.test.ts'],
]

/** Parts of one body never move against each other. */
const body = (id: string) => {
  const number = id.match(/\d[ab]?$/)?.[0] ?? ''
  if (/^(crankshaft|crank-sprocket|crank-pulley|flywheel)/.test(id)) return 'crankshaft'
  if (/^oil-pump-(inner-rotor|sprocket)/.test(id)) return 'oil pump shaft'
  if (/^(oil-pump-(outer-rotor|control-)|thermostat-\d|throttle-plate|intake-flaps|belt-tensioner-roller|alternator-rotor|fuel-pump-(tappet|plunger|spring)|coolant-pump-(impeller|pulley))/.test(id)) return id
  if (/^rod/.test(id)) return `rod ${number}`
  if (/^(piston|pin|ring)-/.test(id)) return `piston ${number}`
  if (/^(intake|exhaust)-(valve|retainer)/.test(id)) return id.replace('retainer', 'valve')
  if (/^(intake|exhaust)-(spring|follower)/.test(id)) return id
  if (/^(inlet-camshaft|cam-adjuster-rotor|cam-adjuster-bolt)$/.test(id)) return 'inlet camshaft'
  if (/^(exhaust-camshaft|exhaust-sprocket.*)$/.test(id)) return 'exhaust camshaft'
  if (/^cam-adjuster-(housing|cover)$/.test(id)) return 'adjuster'
  return 'block'
}

it('no two parts pass through each other at any crank angle', { timeout: 60000 }, () => {
  expect(collisions(loadExactModel(), touching, body).join('\n')).toBe('')
})
