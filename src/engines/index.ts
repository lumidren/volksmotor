import type { EngineId } from '../route'
import type { Engine } from './engine'

/** Every engine on the site. Each one is loaded only when it is looked at. */
export const engines: Readonly<Record<EngineId, () => Promise<Engine>>> = {
  blf: async () => (await import('./blf')).engine,
  bse: async () => (await import('./bse')).engine,
}
