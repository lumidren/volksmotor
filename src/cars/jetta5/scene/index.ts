import { buildBay } from '../../../engines/bse/bay'
import type { CarScene } from '../../car'
import type { Shapes } from '../build/shapes'
import { assemble } from './assemble'

export const scene: CarScene = {
  assemble: (shapes) => assemble(shapes as Shapes),
  buildBay: () => buildBay(true),
  // Left out of the published page: see the note in body.ts
  loadBody: async () => (import.meta.env.DEV ? (await import('./body')).readBody(new URL('local/jetta.glb', document.baseURI).href) : null),
}
