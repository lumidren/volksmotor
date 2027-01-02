import { removal } from '../src/engines/ccz/removal'
import { checkApart } from './checks/apart'
import { checkDetail } from './checks/detail'
import { checkGeometry } from './checks/geometry'

checkGeometry('ccz')
checkApart('ccz', removal, 600)
checkDetail('ccz', removal)
