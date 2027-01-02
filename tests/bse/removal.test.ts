import { expect, test } from 'vitest'
import { removal } from '../../src/engines/bse/removal'
import type { Touching } from '../shared/clearance'
import { blocked } from '../shared/removal'
import { loadModel } from './model'

/** Pairs that slide or press on each other on the way out. */
const sliding: Touching = [
  [/(bolts|nuts|screws)(-\d)?$/, /^(cylinder-(block|head)|exhaust-manifold|intake-manifold-lower|camshaft-frame)$/, 'threads and bolt holes'],
  [/^ribbed-belt$/, /pulley$|^alternator-rotor$|^ribbed-belt-roller$/, 'the belt lies in the grooves'],
  [/^toothed-belt$/, /pulley$|wheel$|roller$/, 'the belt comes off over the teeth'],
  [/hoses?$|^fuel-feed$/, /./, 'hose ends are pushed onto pipes'],
  [/^coolant-(pipe|connection)$/, /^(coolant-(pipe|connection)|cylinder-block)$/, 'pushed in with a seal'],
  [/^(main|rod)-shells-\d$|^crankshaft$|^thrust-washers$/, /^(main|rod)-shells-\d$|^crankshaft$|^thrust-washers$/, 'the shaft lies in its bearings'],
  [/-(retainer|spring|stem-seal)-\d$/, /-valve-\d$/, 'slide along the valve stem'],
  [/^(fuel-rail|injector-\d)$/, /^(injector|intake-manifold-lower)/, 'injectors sit in rail and manifold with a seal'],
  [/^ignition-lead-\d$/, /^(ignition-transformer-n152|spark-plug)/, 'pushed onto plug and transformer'],
  [/^ignition-lead-\d$/, /^intake-manifold-lower$/, 'the leads bend, and are pulled out between the ducts'],
  [/^change-over-valve-n156$/, /^change-over-vacuum-unit$/, 'its hose is pushed on'],
  [/^front-pipe-nuts$/, /^catalyst-core$/, 'the nuts are really turned off beside the catalyst, in the little room that there is'],
  [/^oil-pump-chain-tensioner$/, /^oil-pump-chain$/, 'the blade presses on the chain'],
  [/^oil-pump-(chain|cover|drive-gear|idle-gear)$/, /^(oil-pump-(sprocket|drive-gear|idle-gear)|crank-sprocket)$/, 'teeth and shafts'],
  [/^(ring-|piston|rod)/, /^cylinder-block$/, 'rings touch the bore all the way up'],
]

test('a part that is free to go does not run into anything on its way off', { timeout: 30000 }, () => {
  expect(blocked(loadModel(), removal, sliding, /-[2-5]$/).join('\n')).toBe('')
})
