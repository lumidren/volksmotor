import { dim } from '../src/engines/r36/facts'
import { layout } from '../src/engines/r36/build/layout'
import { chains } from '../src/engines/r36/build/places'
import { checkVr } from './checks/vrDrive'

checkVr('r36', layout, chains, dim('adjuster-range-cam'))

