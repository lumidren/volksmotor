import { kit } from '../src/engines/r36/kit'
import { runs } from '../src/engines/r36/flows'
import { removal } from '../src/engines/r36/removal'
import { checkApart } from './checks/apart'
import { checkDetail } from './checks/detail'
import { checkFlows } from './checks/flows'
import { checkParts } from './checks/parts'
import { checkGeometry } from './checks/geometry'

checkGeometry('r36')
checkApart('r36', removal, 750)
checkDetail('r36', removal)
checkFlows('r36', runs)
checkParts('r36', kit)
