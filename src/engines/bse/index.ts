import type { Engine } from '../engine'
import { data } from './data'
import { fact, text } from './facts'
import full from './generated/geometry.bin?url'
import light from './generated/geometry-light.bin?url'
import { families, faults } from './parts'
import { partIds } from './partIds'
import { sources } from './sources'

/** 1.6 MPI with two valves for each cylinder, engine codes BSE and BSF. */
export const engine: Engine = {
  id: 'bse', fact, text, families, faults, partIds, sources, data,
  model: { full, light },
  car: async () => (await import('../../cars/jetta5')).car,
  scene: async () => (await import('./scene')).scene,
}
