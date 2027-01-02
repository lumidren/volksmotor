import { dim } from '../src/engines/r32/facts'
import { layout } from '../src/engines/r32/build/layout'
import { chains } from '../src/engines/r32/build/places'
import { checkGears } from './checks/fours'
import { checkVr } from './checks/vrDrive'

checkVr('r32', layout, chains, dim('adjuster-range-cam'))
checkGears('r32', [['oil-pump-gear-1', 'oil-pump-gear-2'], ['oil-pump-drive-gear', 'oil-pump-drive-shaft']], 7)
