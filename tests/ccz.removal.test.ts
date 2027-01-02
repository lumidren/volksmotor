import { expect, test } from 'vitest'
import { removal } from '../src/engines/ccz/removal'
import { blocked, type Sliding } from './checks/removal'

const sliding: Sliding = [
  [/^wiring-/, /./, 'cables bend, and each connector is pulled off its own plug'],
  [/(bolts?|nuts?|nut|screws?|pin|plug)(-\d)?$/, /^(cylinder-(block|head)|camshaft-frame|sump-(upper|lower)|exhaust-manifold|oil-pump-housing|balance-shaft-2|crankshaft|oil-pump-gear-1)$/, 'threads and bolt holes'],
  [/^(coolant|ribbed)-belt$/, /(sprocket|pulley|roller|rotor)$/, 'the belts lie on their wheels'],
  [/-(roller|pulley|belt-sprocket)$/, /^(coolant|ribbed)-belt$/, 'the belts lie on their wheels'],
  [/^cam-adjuster-(housing|rotor)$/, /^cam-adjuster-(housing|rotor)$/, 'vanes in their chambers'],
  [/-chain$/, /sprocket$|^cam-adjuster-housing$|-rail$|^balance-idler$/, 'the chain comes off over the teeth'],
  [/^bearing-bridge$/, /^cam-adjuster-bolt$/, 'the bolt runs in the bridge'],
  [/^(cam|balance|oil-pump)-chain-(slide-|guide-)?rail$/, /-chain$/, 'rails lie against their chain'],
  [/^oil-pump-cover$/, /^oil-pump-gear-\d$/, 'the shafts run in the cover'],
  [/^balance-idler$/, /^balance-chain$/, 'the chain comes off over the teeth'],
  [/^air-intake-hose$|^charge-air-pipe$/, /./, 'hose ends are pushed onto pipes'],
  [/^(main|rod)-shells-\d$|^crankshaft$/, /^(main|rod)-shells-\d$|^crankshaft$/, 'the shaft lies in its bearings'],
  [/-(retainer|spring)-\d[ab]$/, /-valve-\d[ab]$/, 'slide along the valve stem'],
  [/^(ring-|piston|rod)/, /^cylinder-block$/, 'rings touch the bore all the way up'],
  [/^oil-pump-gear-\d$/, /^oil-pump-gear-\d$/, 'gears run in each other'],
  [/^balance-shaft-gear$/, /^balance-idler$/, 'gears run in each other'],
  [/^(cam-sprocket|balance-shaft-(sprocket|gear)|oil-pump-sprocket|coolant-belt-sprocket)$/, /^(exhaust-camshaft|balance-shaft-\d|oil-pump-gear-1)$/, 'pushed onto the shaft'],
  [/^(fuel-line|fuel-rail)$/, /^(fuel-rail|injector-\d)$/, 'pushed or screwed together with a seal'],
  [/^(valve-n75|thermostat-spring|oil-pump-chain-rail-spring)$/, /^(wastegate-unit|thermostat|oil-pump-chain-rail|balance-chain-slide-rail-screws)$/, 'hoses, and springs on what they press'],
  [/^oil-pump-chain-rail$/, /^oil-pump-chain-rail-spring$/, 'springs on what they press'],
]

test('CCZ: a part that is free to go does not run into anything on its way off', () => {
  expect(blocked('ccz', removal, sliding).join('\n')).toBe('')
})
