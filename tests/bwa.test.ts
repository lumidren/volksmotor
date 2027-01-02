import { kit } from '../src/engines/bwa/kit'
import { runs } from '../src/engines/bwa/flows'
import { removal } from '../src/engines/bwa/removal'
import { checkApart } from './checks/apart'
import { checkDetail } from './checks/detail'
import { checkFlows } from './checks/flows'
import { checkParts } from './checks/parts'
import { checkGeometry } from './checks/geometry'

checkGeometry('bwa')
checkApart('bwa', removal, 600)
checkDetail('bwa', removal)
checkFlows('bwa', runs)
checkParts('bwa', kit)
