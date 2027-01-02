import { vrLayout } from '../../vr6/layout'
import { vrPorts } from '../../vr6/ports'
import { dim, text } from '../facts'

export const layout = vrLayout({ dim, text })
export const ports = vrPorts(layout)
