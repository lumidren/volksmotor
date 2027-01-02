import type { EngineKit } from '../kit'
import { amount } from '../types'
import { data } from './data'
import { fact, facts, text } from './facts'
import { families, faults } from './parts'
import { partIds } from './partIds'
import { sources } from './sources'
import full from './generated/geometry.bin?url'
import light from './generated/geometry-light.bin?url'
import shade from './generated/shade.bin?url'

export const kit: EngineKit = {
  title: '2.0 TSI, engine codes CCZA, CCZB',
  facts, fact, sources, families, faults, partIds, data,
  basis: {
    training: 'Documented for the CCTA and CBFA, sister engines with the same size',
    manual: 'Documented for the CCZA and CCZB',
    general: 'How such a part works in any engine. Not taken from a document about this engine.',
  },
  // No source gives the idle speed. This one only shapes the animation
  idle: 750,
  order: text('firing-order').split('-').map(Number),
  maxRpm: 6000,
  model: { light, full, shade },
  mechanics: async () => (await import('./mechanics')).mechanics(amount(fact('thermostat-opens'))),
}
