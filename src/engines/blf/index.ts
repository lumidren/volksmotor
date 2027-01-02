import type { Engine } from '../engine'
import { compared, cars, codes, core, curves, workshop } from './data'
import { fact, text } from './facts'
import full from './generated/geometry.bin?url'
import light from './generated/geometry-light.bin?url'
import { families, faults } from './parts'
import { partIds } from './partIds'
import { sources } from './sources'

/** 1.6 FSI with the engine code BLF. */
export const engine: Engine = {
  id: 'blf', fact, text, families, faults, partIds, sources,
  data: { core, cars, workshop, codes, compared, curves },
  model: { full, light },
  scene: async () => (await import('./scene')).scene,
}
