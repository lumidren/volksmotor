import { BufferGeometry } from 'three'
import { blend, bar, box, circle, cut, overlap, trace, type Outline, type Point } from '../geometry/outline'
import { combine, set, drill, extrude, moved, revolve, rod } from '../geometry/solid'
import type { ValveDrive } from '../valvetrain'

/** Valve along +y with the middle of its face at the origin. */
export function valve(v: { radius: number; stem: number; length: number }): BufferGeometry {
  const r = v.radius
  const s = v.stem
  const fillet: Point[] = Array.from({ length: 9 }, (_, i): Point => {
    // From the back of the head up into the stem
    const t = i / 8
    return [s + (r - 2.8 - s) * (1 - t) ** 2.6, 4 + t * 17]
  })
  const end = v.length
  const grooves = [0, 1, 2].flatMap((i): Point[] => {
    const y = end - 10.6 + i * 2
    return [[s, y], [s - 0.5, y + 0.3], [s - 0.5, y + 1], [s, y + 1.3]]
  })
  return revolve(
    [[0, 0.5], [r - 6, 0.5], [r - 5, 0], [r - 0.5, 0], [r, 0.5], [r, 1.45], [r - 2.1, 3.55], ...fillet, ...grooves, [s, end - 0.8], [s - 0.8, end], [0, end]],
    'y',
    { segments: 64, finish: (p) => (Math.hypot(p.x, p.z) > r - 2.3 && p.y < 3.7 ? 2 : p.y > 22 ? 2 : 0.3) },
  )
}

/** Spring plate with the two cotters that hold it on the stem. */
export function retainer(stem: number, y: number): BufferGeometry {
  const s = stem + 0.03
  const cotter: Point[] = [[s, y - 5.6], [s + 1.4, y - 5.6], [s + 2.7, y + 0.5], [s, y + 0.5]]
  const half = (start: number) => revolve(cotter, 'y', { segments: 24, start, sweep: Math.PI - 0.12, finish: 0 })
  return set([
    revolve([[s + 1.5, y - 5.8], [6.9, y - 5.8], [7.1, y - 4.2], [11.2, y - 4.2], [11.5, y - 3.8], [11.5, y - 2], [10.8, y - 1.4], [7.2, y - 0.6], [6.6, y], [s + 2.75, y]], 'y', { segments: 48, finish: 1 }),
    half(0.06),
    half(Math.PI + 0.06),
  ])
}

/** `y` is the middle of its ball, `foot` its lower end. Lifter that the finger rests on. It takes up the clearance with oil pressure. */
export function lifter(y: number, foot: number): BufferGeometry {
  const ball: Point[] = Array.from({ length: 13 }, (_, i): Point => {
    const a = -1.0 + (i / 12) * (Math.PI / 2 + 1.0)
    return [Math.max(0, 4 * Math.cos(a)), y + 4 * Math.sin(a)]
  })
  return revolve([[0, foot], [5.4, foot], [6, foot + 0.6], [6, foot + 10.7], [5.5, foot + 11.1], [5.5, foot + 12.7], [6, foot + 13.1], [6, foot + 24.2], [5.3, foot + 25.1], [2.9, foot + 25.5], [2.2, y - 4], ...ball.slice(0, -1), [0, y + 4]], 'y', { segments: 40, finish: 2 })
}

/** Roller finger, drawn in place for a closed valve at x = 0. */
export function finger(d: ValveDrive): BufferGeometry {
  const pad: Point = [d.tip[0] + d.axis[0] * d.padRadius, d.tip[1] + d.axis[1] * d.padRadius + 0.01]
  const roller: Point = [d.roller[0], d.roller[1]]
  const pivot: Point = [d.pivot[0], d.pivot[1]]
  const face = [Math.min(pivot[0], pad[0]) - 14, Math.max(pivot[0], pad[0]) + 14, d.pivot[1] - 23, Math.max(d.pivot[1] + 21, pad[1] + 12)] as const
  // Two side walls, joined at the ball end and at the pad end
  const shoulder: Point = [pivot[0], pivot[1] + 2.6]
  const sides: Outline = blend(5, bar(shoulder, [roller[0], roller[1] - 2.5], 4.4), bar([roller[0], roller[1] - 2.5], pad, 4.4), circle(roller[0], roller[1], 5.6), circle(...pad, d.padRadius), circle(...shoulder, 5.4))
  const wall = trace(sides, face, 0.5, 0.01)
  const clear = circle(roller[0], roller[1], d.rollerRadius + 0.7)
  const bridge = trace(cut(overlap(sides, box(face[0], face[1], d.pivot[1] - 19, Math.max(d.pivot[1] + 19, pad[1] + 10))), clear), face, 0.5, 0.01)
  const parts = [
    extrude(wall, 'x', -6.6, -4.5, { chamferStart: 0.5 }),
    extrude(wall, 'x', 4.5, 6.6, { chamferEnd: 0.5 }),
    extrude(bridge, 'x', -4.6, 4.6),
  ]
  // Socket for the ball of the lifter
  const socket = revolve(
    [[0, pivot[1] - 12], [6, pivot[1] - 12], [4.6, pivot[1] - 1.2], ...Array.from({ length: 10 }, (_, i): Point => [4.06 * Math.cos((i / 9) * (Math.PI / 2)), pivot[1] + 4.06 * Math.sin((i / 9) * (Math.PI / 2))]).slice(0, -1), [0, pivot[1] + 4.06]],
    'y', { segments: 32, finish: 1 },
  ).translate(0, 0, pivot[0])
  const body = parts.map((p) => drill(p, socket))
  return combine([
    ...body,
    moved(revolve([[3.3, -3.9], [d.rollerRadius - 0.4, -3.9], [d.rollerRadius - 0.01, -3.5], [d.rollerRadius - 0.01, 3.5], [d.rollerRadius - 0.4, 3.9], [3.3, 3.9]], 'x', { segments: 56, finish: 1 }), 0, roller[1], roller[0]),
    moved(rod('x', 3.1, -6.9, 6.9, 0.4, 1, 24), 0, roller[1], roller[0]),
  ])
}
