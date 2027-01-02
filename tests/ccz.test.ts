import { kit } from '../src/engines/ccz/kit'
import { runs } from '../src/engines/ccz/flows'
import { removal } from '../src/engines/ccz/removal'
import { checkApart } from './checks/apart'
import { checkDetail } from './checks/detail'
import { checkFlows } from './checks/flows'
import { checkParts } from './checks/parts'
import { checkGeometry } from './checks/geometry'

checkGeometry('ccz')
checkApart('ccz', removal, 600)
checkDetail('ccz', removal)
checkFlows('ccz', runs)
checkParts('ccz', kit)
