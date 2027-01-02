import { expect, test } from 'vitest'
import { removal } from '../src/engines/bwa/removal'
import { blocked, type Sliding } from './checks/removal'

const sliding: Sliding = [
  [/^wiring-/, /./, 'cables bend, and each connector is pulled off its own plug'],
  [/(bolts?|nuts?|screws|screws-\d)(-\d)?$/, /^(cylinder-(block|head)|camshaft-frame|sump|exhaust-manifold|front-flange)$/, 'threads and bolt holes'],
  [/^(timing|ribbed)-belt$/, /(sprocket|pulley|roller|rotor|impeller)$/, 'the belts lie on their wheels'],
  [/-roller$/, /^(timing|ribbed)-belt$/, 'the belts lie on their wheels'],
  [/^cam-adjuster-(housing|rotor)$/, /^cam-adjuster-(housing|rotor)$/, 'vanes in their chambers'],
  [/-chain$/, /sprocket$|^cam-adjuster-housing$|-rail$|-shoe$/, 'the chain comes off over the teeth'],
  [/^coolant-hoses$|^air-intake-hose$|^charge-air-pipe$/, /./, 'hose ends are pushed onto pipes'],
  [/^(main|rod)-shells-\d$|^crankshaft$/, /^(main|rod)-shells-\d$|^crankshaft$/, 'the shaft lies in its bearings'],
  [/-(retainer|spring)-\d[ab]$/, /-valve-\d[ab]$/, 'slide along the valve stem'],
  [/^(ring-|piston|rod)/, /^cylinder-block$/, 'rings touch the bore all the way up'],
  [/^oil-pump-(outer|inner)-rotor$/, /^oil-pump-(outer|inner)-rotor$/, 'rotors run in each other'],
  [/^(cam-sprocket|camshaft-seal)$/, /^exhaust-camshaft$/, 'pushed onto the shaft'],
  [/^balance-drive-sprocket(-bolt)?$/, /^balance-drive-shaft$/, 'pushed onto the shaft'],
  [/^crank-pulley-bolts$/, /^belt-crank-sprocket$/, 'threads'],
  [/^(fuel-line|fuel-rail)$/, /^(fuel-rail|injector-\d)$/, 'pushed or screwed together with a seal'],
  [/^(engine-cover-base|valve-n75|thermostat-spring|thermostat-housing)$/, /^(air-intake-hose|wastegate-unit|thermostat|coolant-hoses)$/, 'hoses, and a spring on its valve'],
  [/^balance-(drive-shaft|shaft-\d)$/, /^balance-(drive-shaft|shaft-\d)$/, 'their gears mesh'],
]

test('BWA: a part that is free to go does not run into anything on its way off', () => {
  expect(blocked('bwa', removal, sliding).join('\n')).toBe('')
})
