import type { Car } from '../car'
import { carFacts } from './facts'
import full from './generated/geometry.bin?url'
import light from './generated/geometry-light.bin?url'
import { info } from './parts'
import { sources } from './sources'

/** Jetta 5 of 2009, the car around the 1.6 MPI. */
export const car: Car = {
  info, sources,
  fact: (id) => carFacts.get(id),
  data: {
    title: 'The car in this model: Jetta 5',
    facts: ['car-length', 'car-width', 'car-height', 'wheelbase', 'track-front', 'track-rear', 'rim-size', 'tyre-size', 'disc-front', 'disc-rear'],
  },
  model: { full, light },
  scene: async () => (await import('./scene')).scene,
}
