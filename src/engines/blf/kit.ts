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

/** Middle of a range such as "630 to 730". */
const middle = (range: string) => range.split(' to ').map(Number).reduce((a, b) => a + b, 0) / 2

export const kit: EngineKit = {
  title: '1.6 FSI, engine code BLF',
  facts, fact, sources, families, faults, partIds, data,
  basis: {
    training: 'Documented for the BAG',
    manual: 'Documented for the BAG, BLP and BLF',
    general: 'How such a part works in any engine. Not taken from a document about this engine.',
  },
  idle: middle(text('idle-speed')),
  order: text('firing-order').split('-').map(Number),
  maxRpm: 6000,
  model: { light, full, shade },
  mechanics: async () => (await import('./mechanics')).mechanics([amount(fact('thermostat-1-opens')), amount(fact('thermostat-2-opens')), amount(fact('oil-pressure'))]),
}
