import { removal } from '../src/engines/r32/removal'
import { checkApart } from './checks/apart'
import { checkDetail } from './checks/detail'
import { checkGeometry } from './checks/geometry'

checkGeometry('r32')
checkApart('r32', removal, 750)
checkDetail('r32', removal)
