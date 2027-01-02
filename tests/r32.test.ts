import { kit } from '../src/engines/r32/kit'
import { runs } from '../src/engines/r32/flows'
import { removal } from '../src/engines/r32/removal'
import { checkApart } from './checks/apart'
import { checkDetail } from './checks/detail'
import { checkFlows } from './checks/flows'
import { checkParts } from './checks/parts'
import { checkGeometry } from './checks/geometry'

checkGeometry('r32')
checkApart('r32', removal, 750)
checkDetail('r32', removal)
checkFlows('r32', runs)
checkParts('r32', kit)
