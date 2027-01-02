import { crankThrowOffset, fourLayout } from '../../fours/layout'
import { fourPorts } from '../../fours/ports'
import { dim, text } from '../facts'

export const layout = fourLayout({ dim, text })
export const ports = fourPorts(layout)
export { crankThrowOffset }
