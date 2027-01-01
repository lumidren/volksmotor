import { BufferGeometry } from 'three'
import { type Point } from './outline'
import { combine, drill, extrude, revolve, rod } from './solid'

export interface BoltSize {
  /** Thread diameter */
  thread: number
  /** From under the head to the tip */
  length: number
  /** Across the flats of the head */
  head: number
  headHeight: number
  flange: number
  /** 6 for hex, 12 for a double hex head */
  points?: 6 | 12
  /** Diameter of a drilling in the middle of the head */
  drilling?: number
}

/** Flange bolt along +y: the head sits below 0, the thread runs up to `length`. */
export function bolt({ thread, length, head, headHeight, flange, points = 6, drilling = 0 }: BoltSize): BufferGeometry {
  const r = thread / 2
  const collar = Math.max(1.4, headHeight * 0.28)
  const corner = head / 2 / Math.cos(Math.PI / 6)
  const outline: Point[] = Array.from({ length: points }, (_, i): Point => {
    const a = (i / points) * Math.PI * 2
    return [corner * Math.cos(a), corner * Math.sin(a)]
  })
  const star: Point[] =
    points === 12
      ? outline.flatMap((p, i): Point[] => {
          const a = ((i + 0.5) / 12) * Math.PI * 2
          const inner = corner * 0.9
          return [p, [inner * Math.cos(a), inner * Math.sin(a)]]
        })
      : outline
  const top = extrude([{ outer: star, holes: [] }], 'y', -headHeight, -collar + 0.1, { chamferStart: 0.7, finish: 1 })
  return combine([
    drilling > 0 ? drill(top, rod('y', drilling / 2, -headHeight - 5, -collar - 1, 0, 1, 28)) : top,
    revolve(
      [
        [0, -collar], [flange / 2 - 0.6, -collar], [flange / 2, -collar + 0.6], [flange / 2, 0],
        [r, 0], [r, length - 1], [r - 1, length], [0, length],
      ],
      'y',
      { segments: 32, finish: 1 },
    ),
  ])
}
