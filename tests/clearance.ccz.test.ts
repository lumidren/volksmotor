import { expect, it } from 'vitest'
import { collisions, type Touching } from './checks/clearance'

const touching: Touching = [
  [/camshaft$/, /follower/, 'the cam rolls on the roller'],
  [/follower/, /valve-\d/, 'the finger presses on the valve stem'],
  [/follower/, /lifter/, 'the finger rests on the ball of the lifter'],
  [/-chain$/, /sprocket$|adjuster-housing$|-rail$|balance-idler$/, 'the chains run on their teeth and rails'],
  [/^coolant-belt$/, /^coolant-(belt-sprocket|pump-pulley)$/, 'the belt runs on its wheels'],
  [/^ribbed-belt$/, /pulley$|roller$|alternator-rotor/, 'the belt runs on its wheels'],
  [/^balance-(idler|shaft-gear)$/, /^balance-(idler|shaft-gear)$/, 'their gears mesh'],
  [/^oil-pump-gear-\d$/, /^oil-pump-gear-\d$/, 'their gears mesh'],
  [/^oil-pump-chain-rail-spring$/, /^(oil-pump-chain-rail|balance-chain-slide-rail-screws)$/, 'the spring presses on them'],
  [/^fuel-pump-tappet$/, /^inlet-camshaft$/, 'the cam of the pump pushes the tappet'],
  [/^air-intake-hose$/, /^compressor-housing$/, 'the hose is pushed over its end'],
  [/^charge-air-pipe$/, /^throttle-body$/, 'the hose is pushed over the throttle'],
  [/^catalyst$/, /^lambda-probe-\d$/, 'the probes are screwed in'],
  [/^fuel-rail$/, /^fuel-line$/, 'the line is screwed to the rail'],
  [/^valve-n75$/, /^(compressor-housing|wastegate-unit)$/, 'its hoses are pushed on'],
]
/** What a part moves with. */
const body = (id: string): string => {
  const number = id.match(/\d[ab]?$/)?.[0] ?? ''
  if (/^(crankshaft|crank-(bolt|pulley|chain)|flywheel|speed-sender)/.test(id)) return 'crankshaft'
  if (/^rod/.test(id)) return `rod ${number}`
  if (/^(piston|pin|ring)-/.test(id)) return `piston ${number}`
  if (/^(intake|exhaust)-(valve|retainer)/.test(id)) return id.replace('retainer', 'valve')
  if (/^(intake|exhaust)-(spring|follower)/.test(id)) return id
  if (/^(inlet-camshaft|cam-adjuster-(rotor|bolt))$/.test(id)) return 'inlet camshaft'
  if (/^(exhaust-camshaft|cam-sprocket|vacuum-pump-rotor)$/.test(id)) return 'exhaust camshaft'
  if (/^cam-adjuster-(housing|cover)/.test(id)) return 'adjuster'
  if (/^(turbine|compressor)-wheel/.test(id)) return 'turbo shaft'
  if (/^balance-shaft-(1|sprocket)$/.test(id)) return 'balance shaft 1'
  if (/^(balance-shaft-(2|gear|gear-screw)|coolant-belt-sprocket(-screw)?)$/.test(id)) return 'balance shaft 2'
  if (/^oil-pump-(gear-1|sprocket|sprocket-nut)$/.test(id)) return 'oil pump shaft'
  if (/^coolant-pump-/.test(id)) return 'coolant pump shaft'
  if (/^(balance-idler|oil-pump-gear-2|alternator-rotor|ribbed-belt-roller|thermostat(-spring)?|cam-chain|balance-chain|oil-pump-chain|coolant-belt|fuel-pump-(tappet|plunger|spring)|intake-flaps|throttle-plate)$/.test(id)) return id
  return 'block'
}

it('CCZ: no two parts pass through each other at any crank angle', { timeout: 60000 }, () => {
  expect(collisions('ccz', touching, body, true).join('\n')).toBe('')
})
