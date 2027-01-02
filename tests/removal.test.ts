import { expect, test } from 'vitest'
import { removal } from '../src/engines/blf/removal'
import { loadModel } from './model'
import type { Touching } from './shared/clearance'
import { blocked } from './shared/removal'

/** Pairs that slide or press on each other on the way out. */
const sliding: Touching = [
  [/(bolts|nuts|screws)(-\d)?$/, /^(cylinder-(block|head)|exhaust-manifold)$/, 'threads and bolt holes'],
  [/^belt$/, /pulley$|^alternator-rotor$/, 'the belt lies in the grooves'],
  [/^cam-adjuster-(housing|rotor)$/, /^cam-adjuster-(housing|rotor)$/, 'vanes in their chambers'],
  [/^coolant-hoses$/, /./, 'hose ends are pushed onto pipes'],
  [/^coolant-pipe$/, /^coolant-distribution-housing$/, 'pushed in with a seal'],
  [/^oil-cooler-pipes$/, /^oil-cooler$/, 'pushed in with a seal'],
  [/^(main|rod)-shells-\d$|^crankshaft$/, /^(main|rod)-shells-\d$|^crankshaft$/, 'the shaft lies in its bearings'],
  [/-(retainer|spring)-\d[ab]$/, /-valve-\d[ab]$/, 'slide along the valve stem'],
  [/^flap-va/, /^(intake-flaps|flap-vacuum-unit)$/, 'rod and hose connection'],
  [/^fuel-line$/, /^fuel-(pump|rail)$/, 'screwed connections'],
  [/^fuel-rail$/, /^injector/, 'injectors sit in the rail with a seal'],
  [/^oil-pump-(chain|cover|outer-rotor|control-ring)$/, /^(oil-pump-(sprocket|inner-rotor|outer-rotor|control-ring)|crank-sprocket)$/, 'teeth, shafts and rotors'],
  [/^timing-chain$/, /sprocket$|^cam-adjuster-(housing|cover)$/, 'the chain comes off over the teeth'],
  [/^(ring-|piston|rod)/, /^cylinder-block$/, 'rings touch the bore all the way up'],
  [/^rail-pins$/, /-rail$/, 'pins in their holes'],
]

test('a part that is free to go does not run into anything on its way off', { timeout: 30000 }, () => {
  expect(blocked(loadModel(), removal, sliding, /^(?!thermostat).*(-[2-5][ab]?|-1b)$/).join('\n')).toBe('')
})
