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
  title: '2.0 TFSI, engine code BWA',
  facts, fact, sources, families, faults, partIds, data,
  words: { 'belt-guard-top': 'top', 'belt-guard-bottom': 'bottom', 'belt-guard-rear': 'rear', 'belt-guard-top-screws': 'top', 'belt-guard-bottom-screws': 'bottom', 'sensor-g61': 'G61', 'sensor-g66': 'G66' },
  basis: {
    training: 'Documented for the AXX, the forerunner with the same size and output',
    manual: 'Documented for the BWA',
    general: 'How such a part works in any engine. Not taken from a document about this engine.',
  },
  // No source gives the idle speed. This one only shapes the animation
  idle: 750,
  order: text('firing-order').split('-').map(Number),
  maxRpm: 6000,
  model: { light, full, shade },
  mechanics: async () => (await import('./mechanics')).mechanics(amount(fact('thermostat-opens'))),
}
