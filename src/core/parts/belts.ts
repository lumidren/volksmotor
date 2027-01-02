import { BufferGeometry } from 'three'
import type { BeltPath } from '../belt'
import { circleLoop, trace, bar, blend, box, type Point } from '../geometry/outline'
import { combine, extrude, revolve } from '../geometry/solid'

// ------------------------------------------------------------ toothed belt

/** Depth of the pitch line below the lands of a toothed pulley */
const PLD = 0.7
/** One pitch of a toothed belt. z runs along the belt, the tooth points inwards (-y). */
export function toothedBeltPiece(pitch: number, half: number): BufferGeometry {
  const back = trace(box(-pitch / 2 - 0.06, pitch / 2 + 0.06, -PLD, 1.5), [-pitch, pitch, -6, 4], 0.25, 0.01)
  const tooth = trace(blend(0.6, box(-pitch / 2 - 0.05, pitch / 2 + 0.05, -PLD - 0.05, 0.4), bar([0, -1.6], [0, -2.1], pitch * 0.24)), [-pitch, pitch, -6, 4], 0.25, 0.02)
  return combine([extrude(back, 'x', -half, half), extrude(tooth, 'x', -half + 0.05, half - 0.05)])
}
export const pitchCircle = (teeth: number, pitch: number) => (teeth * pitch) / (2 * Math.PI)
/** Outline of a pulley for a toothed belt, with a groove at the top. `oval` makes it longer in one direction. */
export function toothedPulley(teeth: number, pitch: number, oval = 0): Point[] {
  const r = pitchCircle(teeth, pitch)
  const out: Point[] = []
  for (let i = 0; i < teeth; i++) {
    const a = (i / teeth) * Math.PI * 2
    for (const [half, depth] of [[pitch * 0.3, PLD], [pitch * 0.27, 1.9], [pitch * 0.15, 4.1], [-pitch * 0.15, 4.1], [-pitch * 0.27, 1.9], [-pitch * 0.3, PLD]] as const) {
      const t = a - half / (r - depth)
      const own = r - depth + oval * Math.cos(2 * t + Math.PI)
      out.push([own * Math.sin(t), own * Math.cos(t)])
    }
  }
  return out.reverse()
}

// ------------------------------------------------------------ ribbed belt

const RIB = 3.56
/** Grooved rim for a ribbed belt. */
export function grooves(radius: number, from: number, to: number, count = 6): Point[] {
  const edgeWidth = 1.6
  const pitch = (to - from - 2 * edgeWidth) / count
  const out: Point[] = [[radius + 2, from], [radius + 2, from + edgeWidth * 0.6], [radius, from + edgeWidth]]
  for (let i = 0; i < count; i++) {
    const a = from + edgeWidth + i * pitch
    out.push([radius, a + pitch * 0.12], [radius - 2.4, a + pitch * 0.42], [radius - 2.4, a + pitch * 0.58], [radius, a + pitch * 0.88])
  }
  out.push([radius, to - edgeWidth], [radius + 2, to - edgeWidth * 0.6], [radius + 2, to])
  return out
}
/** Ribbed belt along its path. */
export function ribbedBelt(path: BeltPath, x: number, count: number): BufferGeometry {
  const half = (count * RIB) / 2
  const outer = path.loop(1.5, 3)
  return combine([
    extrude([{ outer, holes: [path.loop(0, 3)] }], 'x', x - half, x + half, { finish: 0 }),
    ...Array.from({ length: count }, (_, i) => {
      const m = x - half + (i + 0.5) * RIB
      return extrude([{ outer: path.loop(0.1, 3), holes: [path.loop(-1.5, 3)] }], 'x', m - 0.75, m + 0.75, { finish: 0 })
    }),
  ])
}
/** Flat roller on a ball bearing that presses on the back of a belt. */
export function roller(radius: number, hole: number, x: number, half: number): BufferGeometry {
  return revolve([[hole, x - half + 2], [radius - 4, x - half + 2], [radius - 3, x - half], [radius - 0.5, x - half], [radius, x - half + 0.5], [radius, x + half - 0.5], [radius - 0.5, x + half], [radius - 3, x + half], [radius - 4, x + half - 2], [hole, x + half - 2]], 'x', { segments: 72, finish: 1 })
}
export const ringHoles = (n: number, r: number, hole: number, start = 0): Point[][] =>
  Array.from({ length: n }, (_, i) => circleLoop(r * Math.sin(start + (i * 2 * Math.PI) / n), r * Math.cos(start + (i * 2 * Math.PI) / n), hole, 32))
