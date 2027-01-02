import { down, gearbox, pulley, up, type Row } from '../fours/removal'
import { vrRemoval } from '../vr6/removal'
import { layout } from './build/layout'
import { drive } from './build/pumpPlaces'

const block = 'cylinder-block'
const along = [0, 0.8, 0.6] as const
const pump = ['oil-pump-housing', 'oil-pump-pickup', 'sump', 'sump-baffle']
/** Down along the slanted drive shaft */
const offShaft: Row[1] = [0, -Math.cos(drive.lean), -Math.sin(drive.lean)]

export const removal = vrRemoval(layout, {
  shaft: 'intermediate-shaft',
  first: [
    ['intake-barrel-motor', gearbox, 'intake-manifold'],
    ['intake-barrel', gearbox, 'intake-manifold', ['intake-barrel-motor', 'intake-manifold']],
  ],
  fuel: [
    ['fuel-rail-valve', pulley, 'fuel-rail', ['intake-manifold']],
    ['fuel-rail', along, 'cylinder-head', ['intake-manifold']],
    ['injector-#', along, 'cylinder-head', ['fuel-rail', 'intake-manifold']],
  ],
  chains: [],
  pump: [
    ['oil-pump-pickup', down, 'oil-pump-housing', ['sump']],
    ['oil-pump-screws', down, 'oil-pump-housing', ['sump']],
    ['oil-pump-cover-screws', up, 'oil-pump-cover', ['oil-pump-housing']],
    ['oil-pump-cover', up, 'oil-pump-housing', ['oil-pump-cover-screws', 'oil-pump-housing']],
    ['oil-pump-gear-2', up, 'oil-pump-housing', ['oil-pump-cover', 'oil-pump-housing']],
    ['oil-pump-gear-1', up, 'oil-pump-housing', ['oil-pump-cover', 'oil-pump-housing']],
    ['oil-pump-housing', offShaft, block, ['oil-pump-screws', 'sump', 'oil-pump-pickup']],
    ['oil-pump-drive-cover', up, block, ['cam-chain', 'cam-chain-guide-rail', 'cylinder-head', 'head-gasket']],
    ['oil-pump-drive-shaft', up, block, ['oil-pump-drive-cover', 'oil-pump-housing', 'cylinder-head', 'head-gasket']],
    ['oil-pump-drive-gear', gearbox, 'intermediate-shaft', ['intermediate-shaft']],
    ['intermediate-shaft', gearbox, block, ['oil-pump-drive-shaft', 'intermediate-sprockets', 'intermediate-shaft-bolt', 'primary-chain']],
  ],
  headNeeds: [],
  blockNeeds: pump,
})
