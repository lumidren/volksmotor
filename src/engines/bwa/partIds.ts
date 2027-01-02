import { removal } from './removal'

/** Every part of the model. Known without loading the 3D view. */
export const partIds: readonly string[] = ['cylinder-block', ...removal.map((s) => s.id)]
