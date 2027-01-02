import { removal } from '../src/engines/bwa/removal'
import { checkApart } from './checks/apart'
import { checkDetail } from './checks/detail'
import { checkGeometry } from './checks/geometry'

checkGeometry('bwa')
checkApart('bwa', removal, 600)
checkDetail('bwa', removal)
