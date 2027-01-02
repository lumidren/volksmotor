import { removal } from '../src/engines/r36/removal'
import { checkApart } from './checks/apart'
import { checkDetail } from './checks/detail'
import { checkGeometry } from './checks/geometry'

checkGeometry('r36')
checkApart('r36', removal, 750)
checkDetail('r36', removal)
