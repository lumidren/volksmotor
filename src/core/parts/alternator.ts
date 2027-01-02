import { BufferGeometry, Matrix4 } from 'three'
import { bar, blend, box, circle, circleLoop, overlap, trace, withHoles, type Point } from '../geometry/outline'
import { combine, drill, extrude, moved, revolve, rod } from '../geometry/solid'
import { grooves } from './belts'

export interface AlternatorSize {
  /** Front and back of the housing along the crank, and its radius */
  from: number
  to: number
  r: number
  /** Ears for the screws, from the middle of the alternator as [z, y], and where they are along the crank */
  lugs: readonly Point[]
  lugX: readonly [number, number]
  pulley: { radius: number; x: number; half: number }
}

/** Alternator around its own axis, with the rotor that can be seen through its openings. */
export function alternator({ from, to, r, lugs, lugX, pulley }: AlternatorSize) {
  /** Alternator around its own axis: two cast end frames with openings, the laminated core between them. */
  function housing(): BufferGeometry {
    const openings = (x0: number, x1: number, n: number, near: number, far: number) =>
      Array.from({ length: n }, (_, i) => {
        const a = (i / n) * Math.PI * 2
        const at = (d: number): Point => [d * Math.sin(a), d * Math.cos(a)]
        return extrude(trace(bar(at(near), at(far), 3.1), [-66, 66, -66, 66], 0.8), 'x', x0, x1)
      })
    const frame = (x0: number, x1: number, inside: 1 | -1) => {
      const outside = inside > 0 ? x0 : x1
      const open = inside > 0 ? x1 : x0
      const s = inside
      return revolve([[9, outside], [r - 12, outside], [r - 2, outside + s * 7], [r, outside + s * 12], [r, open], [r - 5, open], [r - 5, outside + s * 13], [r - 14, outside + s * 6], [9, outside + s * 6]], 'x', { segments: 80 })
    }
    const front = drill(frame(from, from + 34, 1), ...openings(from - 4, from + 9, 20, 24, 44))
    const rear = drill(frame(to - 36, to, -1), ...openings(to - 9, to + 4, 20, 26, 44))
    const side = Array.from({ length: 24 }, (_, i) => {
      const a = (i / 24) * Math.PI * 2
      return [from + 21, to - 22].map((x) => extrude(trace(box(x - 7, x + 7, -2.6, 2.6, 2.5), [from - 24, to + 26, -6, 6], 0.7), 'y', r - 9, r + 4).applyMatrix4(new Matrix4().makeRotationX(a)))
    }).flat()
    const core = revolve([[36, from + 33], [r + 0.5, from + 33], [r + 0.5, to - 35], [36, to - 35]], 'x', { segments: 80, finish: 0.7 })
    const ears = lugs.map(([z, y]) => {
      const l = Math.hypot(z, y)
      const shape = overlap(blend(6, circle(z, y, 10), bar([(z / l) * (r - 3), (y / l) * (r - 3)], [z, y], 8)), (u, v) => r - 3 - Math.hypot(u, v))
      return extrude(withHoles(trace(shape, [-160, 120, -140, 140]), [circleLoop(z, y, 4.3, 28)]), 'x', lugX[0], lugX[1], {
        chamferStart: 1, chamferEnd: 1, finish: (_, n) => (Math.abs(n.x) > 0.8 ? 1 : 0),
      })
    })
    const terminal = moved(rod('x', 4, to - 1, to + 14, 0.6, 1, 20), 0, 34, -24)
    const cap = extrude(trace(box(-22, 26, -48, -14, 6), [-40, 40, -60, 0], 0.7), 'x', to - 0.5, to + 9, { chamferEnd: 1.5 })
    return combine([drill(front, ...side), drill(rear, ...side), core, ...ears, terminal, cap])
  }
  /** Rotor with its claw poles, fan and pulley, seen through the openings. */
  function rotor(): BufferGeometry {
    const r = pulley.radius
    const claws = [0, 1].flatMap((k) =>
      Array.from({ length: 6 }, (_, i) => {
        const a = ((i + k / 2) / 6) * Math.PI * 2
        return extrude(trace(blend(2, bar([-3, 0], [3, 0], 7), bar([-4, 2], [4, 2], 5)), [-16, 16, -12, 12], 0.8), 'x', from + 38 + k * 6, to - 46 + k * 6).translate(0, 26, 0).applyMatrix4(new Matrix4().makeRotationX(a))
      }),
    )
    const blades = Array.from({ length: 11 }, (_, i) => extrude(trace(bar([0, 16], [6, 40], 1), [-4, 12, 8, 46], 0.7), 'x', from + 14, from + 26).applyMatrix4(new Matrix4().makeRotationX((i * 2 * Math.PI) / 11)))
    const x0 = pulley.x - pulley.half
    const x1 = pulley.x + pulley.half
    return combine([
      rod('x', 8.5, x0 - 6, to - 8, 0.8, 1, 40),
      rod('x', 21, from + 36, to - 38, 1, 0.3, 48),
      revolve([[0, from + 25], [40, from + 25], [40, from + 26.5], [0, from + 26.5]], 'x', { segments: 48, finish: 0.4 }),
      revolve([[8, x0], [r - 7, x0], ...grooves(r, x0, x1), [r - 7, x1], [12, x1], [12, from - 1], [8, from - 1]], 'x', { segments: 72, finish: 1 }),
      extrude([{ outer: circleLoop(0, 0, 11, 6), holes: [] }], 'x', x0 - 9, x0 + 0.5, { chamferStart: 1, finish: 1 }),
      ...claws, ...blades,
    ])
  }
  return { housing, rotor }
}
