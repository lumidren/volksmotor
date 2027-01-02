import { vrLayout } from '../../vr6/layout'
import { vrPorts } from '../../vr6/ports'
import { dim, text } from '../facts'

export const layout = vrLayout({ dim, text })
/** The two ducts of a cylinder stand further apart than on the R32, because an injector passes between them */
export const ports = vrPorts(layout, 12.5)
