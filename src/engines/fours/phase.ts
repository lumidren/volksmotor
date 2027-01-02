import type { BeltPath } from '../../core/belt'
import type { Point } from '../../core/geometry/outline'

/** Turn of a wheel, from +y towards +z, that puts its teeth between the pins of a chain or the teeth of a belt at crank angle 0. */
export function phase(path: BeltPath, count: number, pitch: number, centre: Point, radius: number, teeth: number, offset = 0): number {
  let best = 0
  let depth = Infinity
  for (let i = 0; i < count; i++) {
    const { point } = path.at((i + offset) * pitch)
    const away = Math.abs(Math.hypot(point[0] - centre[0], point[1] - centre[1]) - radius)
    if (away < depth - 1e-6) {
      depth = away
      best = Math.atan2(point[0] - centre[0], point[1] - centre[1])
    }
  }
  return best + (offset === 0 ? Math.PI / teeth : 0)
}
