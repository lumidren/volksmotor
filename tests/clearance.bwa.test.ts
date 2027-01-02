import { expect, it } from 'vitest'
import { collisions, type Touching } from './checks/clearance'

const touching: Touching = [
  [/camshaft$/, /follower/, 'the cam rolls on the roller'],
  [/follower/, /valve-\d/, 'the finger presses on the valve stem'],
  [/follower/, /lifter/, 'the finger rests on the ball of the lifter'],
  [/-chain$/, /sprocket$|adjuster-housing$|-rail$|-shoe$/, 'the chains run on their teeth and rails'],
  [/^timing-belt$/, /sprocket$|roller$|impeller$/, 'the belt runs on its wheels'],
  [/^ribbed-belt$/, /pulley$|roller$|alternator-rotor/, 'the belt runs on its wheels'],
  [/^balance-(shaft-\d|drive-shaft)$/, /^balance-(shaft-\d|drive-shaft)$/, 'their gears mesh'],
  [/^fuel-pump-tappet$/, /^inlet-camshaft$/, 'the cam of the pump pushes the tappet'],
  [/^air-intake-hose$/, /^(compressor-housing|engine-cover-base|air-intake-hose-clip)$/, 'the hose is pushed over its ends'],
  [/^charge-air-pipe$/, /^throttle-body$/, 'the hose is pushed over the throttle'],
  [/^catalyst$/, /^lambda-probe-\d$/, 'the probes are screwed in'],
  [/^fuel-rail$/, /^fuel-line$/, 'the line is screwed to the rail'],
  [/^valve-n75$/, /^(compressor-housing|wastegate-unit)$/, 'its hoses are pushed on'],
  [/^coolant-hoses$/, /coolant-(pipe|outlet)$|thermostat-housing$/, 'hoses are pushed over their pipes'],
]
/** What a part moves with. */
const body = (id: string): string => {
  const number = id.match(/\d[ab]?$/)?.[0] ?? ''
  if (/^(crankshaft|belt-crank|diamond|crank-(bolt|pulley)|flywheel|oil-pump-drive|speed-sender)/.test(id)) return 'crankshaft'
  if (/^rod/.test(id)) return `rod ${number}`
  if (/^(piston|pin|ring)-/.test(id)) return `piston ${number}`
  if (/^(intake|exhaust)-(valve|retainer)/.test(id)) return id.replace('retainer', 'valve')
  if (/^(intake|exhaust)-(spring|follower)/.test(id)) return id
  if (/^(inlet-camshaft|cam-adjuster-(rotor|bolt))$/.test(id)) return 'inlet camshaft'
  if (/^(exhaust-camshaft|cam-sprocket.*|cam-chain-sprocket|vacuum-pump-rotor)$/.test(id)) return 'exhaust camshaft'
  if (/^cam-adjuster-/.test(id)) return 'adjuster'
  if (/^(turbine|compressor)-wheel/.test(id)) return 'turbo shaft'
  if (/^oil-pump-(inner|sprocket)/.test(id)) return 'oil pump shaft'
  if (/^balance-drive/.test(id)) return 'balance drive'
  if (/^(balance-shaft-\d|oil-pump-outer-rotor|belt-(tensioner|guide)-roller|alternator-rotor|ribbed-belt-roller|coolant-pump-impeller|thermostat(-spring)?|timing-belt|cam-chain|oil-pump-chain|fuel-pump-(tappet|plunger|spring)|intake-flaps|throttle-plate)$/.test(id)) return id
  return 'block'
}

it('BWA: no two parts pass through each other at any crank angle', { timeout: 60000 }, () => {
  expect(collisions('bwa', touching, body, true).join('\n')).toBe('')
})
