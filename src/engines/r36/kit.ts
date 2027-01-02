import type { EngineKit } from '../kit'
import { data } from './data'
import { dim, fact, facts, text } from './facts'
import { families, faults } from './parts'
import { partIds } from './partIds'
import { sources } from './sources'
import full from './generated/geometry.bin?url'
import light from './generated/geometry-light.bin?url'
import shade from './generated/shade.bin?url'

export const kit: EngineKit = {
  title: '3.6 VR6 FSI, engine code BWS',
  facts, fact, sources, families, faults, partIds, data,
  basis: {
    training: 'Documented by VW for the V6 FSI. The document describes the version with less power and names no engine codes.',
    manual: 'Documented in VW’s workshop manual for the R32, the engine before this one',
    general: 'How such a part works in any engine. Not taken from a document about this engine.',
  },
  // No source gives the idle speed. This one only shapes the animation
  idle: 700,
  order: text('firing-order').split('-').map(Number),
  maxRpm: 6000,
  model: { light, full, shade },
  mechanics: async () => (await import('./mechanics')).mechanics([dim('barrel-low'), dim('barrel-high')]),
}
