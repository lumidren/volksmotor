import { car } from '../../cars/jetta5'
import type { EngineKit } from '../kit'
import { amount } from '../types'
import { data } from './data'
import { fact, facts, text } from './facts'
import { families, faults } from './parts'
import { partIds } from './partIds'
import { sources } from './sources'
import full from './generated/geometry.bin?url'
import light from './generated/geometry-light.bin?url'

/** Middle of a range such as "620 to 750". */
const middle = (range: string) => range.split(' to ').map(Number).reduce((a, b) => a + b, 0) / 2

export const kit: EngineKit = {
  title: '1.6 MPI, engine codes BSE, BSF',
  facts, fact, sources, families, faults, partIds, data, car,
  basis: {
    training: 'Documented for the Golf 5, which stands on the same platform as the Jetta 5',
    manual: 'Documented for the BGU, BSE, BSF, CCSA and CMXA',
    general: 'How such a part works in any engine. Not taken from a document about this engine.',
  },
  idle: middle(text('idle-speed')),
  order: text('firing-order').split('-').map(Number),
  maxRpm: 6000,
  model: { light, full },
  mechanics: async () => (await import('./mechanics')).mechanics(amount(fact('thermostat-opens'))),
}
