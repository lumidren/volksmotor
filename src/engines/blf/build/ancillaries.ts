import { BufferGeometry, Matrix4 } from 'three'
import { bolt } from '../../../core/geometry/bolt'
import { bar, blend, box, circle, circleLoop, overlap, trace, withHoles, type Point } from '../../../core/geometry/outline'
import { combine, set, drill, extrude, moved, revolve, rod, tube } from '../../../core/geometry/solid'
import { grooves } from './cover'
import { bracketFace, screws } from './layout'
import { belt, beltRun, coverFront } from './outerLayout'

const toX = new Matrix4().makeRotationZ(-Math.PI / 2)
const [gz, gy] = belt.alternator.centre
const body = { from: coverFront + 6, to: -146, r: 60 }

/** Alternator around its own axis: two cast end frames with openings, the laminated core between them. */
export function buildAlternator(lugs: readonly Point[]): BufferGeometry {
  const { from, to, r } = body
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
    return [from + 21, to - 22].map((x) => extrude(trace(box(x - 7, x + 7, -2.6, 2.6, 2.5), [-280, -120, -6, 6], 0.7), 'y', r - 9, r + 4).applyMatrix4(new Matrix4().makeRotationX(a)))
  }).flat()
  const core = revolve([[36, from + 33], [r + 0.5, from + 33], [r + 0.5, to - 35], [36, to - 35]], 'x', { segments: 80, finish: 0.7 })
  const ears = lugs.map(([z, y]) => {
    const l = Math.hypot(z, y)
    const shape = overlap(blend(6, circle(z, y, 10), bar([(z / l) * (r - 3), (y / l) * (r - 3)], [z, y], 8)), (u, v) => r - 3 - Math.hypot(u, v))
    return extrude(withHoles(trace(shape, [-160, 120, -140, 140]), [circleLoop(z, y, 4.3, 28)]), 'x', -206, -176, {
      chamferStart: 1, chamferEnd: 1, finish: (_, n) => (Math.abs(n.x) > 0.8 ? 1 : 0),
    })
  })
  const terminal = moved(rod('x', 4, to - 1, to + 14, 0.6, 1, 20), 0, 34, -24)
  const cap = extrude(trace(box(-22, 26, -48, -14, 6), [-40, 40, -60, 0], 0.7), 'x', to - 0.5, to + 9, { chamferEnd: 1.5 })
  return combine([drill(front, ...side), drill(rear, ...side), core, ...ears, terminal, cap])
}
/** Rotor with its claw poles, fan and pulley, seen through the openings. */
export function buildAlternatorRotor(): BufferGeometry {
  const { from, to } = body
  const r = belt.alternator.radius
  const claws = [0, 1].flatMap((k) =>
    Array.from({ length: 6 }, (_, i) => {
      const a = ((i + k / 2) / 6) * Math.PI * 2
      return extrude(trace(blend(2, bar([-3, 0], [3, 0], 7), bar([-4, 2], [4, 2], 5)), [-16, 16, -12, 12], 0.8), 'x', from + 38 + k * 6, to - 46 + k * 6).translate(0, 26, 0).applyMatrix4(new Matrix4().makeRotationX(a))
    }),
  )
  const blades = Array.from({ length: 11 }, (_, i) => extrude(trace(bar([0, 16], [6, 40], 1), [-4, 12, 8, 46], 0.7), 'x', from + 14, from + 26).applyMatrix4(new Matrix4().makeRotationX((i * 2 * Math.PI) / 11)))
  const x0 = belt.x - belt.half
  const x1 = belt.x + belt.half
  return combine([
    rod('x', 8.5, x0 - 6, to - 8, 0.8, 1, 40),
    rod('x', 21, from + 36, to - 38, 1, 0.3, 48),
    revolve([[0, from + 25], [40, from + 25], [40, from + 26.5], [0, from + 26.5]], 'x', { segments: 48, finish: 0.4 }),
    revolve([[8, x0], [r - 7, x0], ...grooves(r, x0, x1), [r - 7, x1], [12, x1], [12, from - 1], [8, from - 1]], 'x', { segments: 72, finish: 1 }),
    extrude([{ outer: circleLoop(0, 0, 11, 6), holes: [] }], 'x', x0 - 9, x0 + 0.5, { chamferStart: 1, finish: 1 }),
    ...claws, ...blades,
  ])
}
export const alternatorAt = { y: gy, z: gz }

/** Ribbed belt: a flat back with six ribs on the inside. */
export function buildBelt(): BufferGeometry {
  const ribs = 6
  const pitch = (belt.half * 2 - 3.2) / ribs
  const band = (outer: number, inner: number, from: number, to: number) =>
    extrude([{ outer: beltRun.loop(outer, 5), holes: [beltRun.loop(inner, 5)] }], 'x', from, to)
  const left = belt.x - belt.half + 1.6
  return combine([
    band(1.5, -1.4, left + 0.2, left + ribs * pitch - 0.2),
    ...Array.from({ length: ribs }, (_, i) => band(-1.3, -2.9, left + (i + 0.3) * pitch, left + (i + 0.7) * pitch)),
  ])
}
/** Sprung arm on the timing cover with its roller. */
export function buildBeltTensioner(): { arm: BufferGeometry; roller: BufferGeometry; bolt: BufferGeometry } {
  const [z, y] = belt.roller.centre
  const pivot: Point = [8, 196]
  const base = coverFront - 3.1
  const arm = combine([
    moved(tube('x', 5.1, 21, base - 9, base, 1, 0, 56), 0, pivot[1], pivot[0]),
    extrude(withHoles(trace(blend(8, circle(pivot[0], pivot[1], 15), bar(pivot, [z, y], 9), circle(z, y, 12)), [-40, 80, 90, 240]), [circleLoop(pivot[0], pivot[1], 5.1, 32), circleLoop(z, y, 4.6, 28)]), 'x', belt.x - belt.half - 9, belt.x - belt.half - 2, { chamferStart: 1, chamferEnd: 1 }),
    moved(tube('x', 5.1, 13, belt.x - belt.half - 3, base - 8, 0, 0, 40), 0, pivot[1], pivot[0]),
    moved(tube('x', 4.6, 9, belt.x - belt.half - 3, belt.x + 9, 0.5, 1, 32), 0, y, z),
  ])
  const r = belt.roller.radius
  const roller = revolve([[9.1, belt.x - 8], [14, belt.x - 8], [16, belt.x - 4], [r - 4, belt.x - 4], [r - 4, belt.x - belt.half], [r, belt.x - belt.half + 1], [r, belt.x + belt.half - 1], [r - 4, belt.x + belt.half], [r - 4, belt.x - 1], [16, belt.x - 1], [14, belt.x + 8], [9.1, belt.x + 8]], 'x', { segments: 72 })
  const one = bolt({ thread: 9, length: 34, head: 13, headHeight: 8, flange: 20 }).applyMatrix4(toX)
  return { arm, roller, bolt: moved(one, belt.x - belt.half - 9.05, pivot[1], pivot[0]) }
}

/** Bolts that hold the alternator, as [z, y] in the engine. */
export const alternatorBolts: Point[] = [[126, 46], [124, 172]]
export const alternatorLugs = alternatorBolts.map(([z, y]): Point => [z - gz, y - gy])
/** Bracket between the block and the alternator. */
export function buildAlternatorBracket(): BufferGeometry {
  const z = bracketFace + 0.05
  const plan = [-200, -70, -30, 130] as const
  const bosses: Point[] = screws.bracket
  const plate = blend(10, ...bosses.map(([x, y]) => circle(x, y, 12)), bar(bosses[0]!, bosses[1]!, 7), bar(bosses[2]!, bosses[3]!, 7), bar(bosses[0]!, bosses[3]!, 5), bar(bosses[1]!, bosses[2]!, 5), bar(bosses[0]!, bosses[2]!, 6), bar(bosses[1]!, bosses[3]!, 6))
  const ear = blend(8, ...alternatorBolts.map(([u, v]) => circle(u, v, 11)), bar([114.5, 2], [114.5, 92], 4), bar([114.5, 46], alternatorBolts[0]!, 8), bar([114.5, 92], alternatorBolts[1]!, 8))
  return combine([
    extrude(withHoles(trace(plate, plan), bosses.map(([x, y]) => circleLoop(x, y, 4.5, 28))), 'z', z, z + 8, { chamferEnd: 1, finish: (p, n) => (n.z < -0.8 && p.z < z + 1 ? 1 : 0) }),
    extrude(withHoles(trace(overlap(ear, (u) => z - u), [90, 150, -30, 200]), alternatorBolts.map(([u, v]) => circleLoop(u, v, 4.3, 28))), 'x', -175.9, -165, { chamferStart: 0.8, chamferEnd: 0.8, finish: (_, n) => (Math.abs(n.x) > 0.8 ? 1 : 0) }),
  ])
}
export function buildAlternatorBolts(): BufferGeometry {
  const long = bolt({ thread: 8, length: 42, head: 13, headHeight: 7, flange: 17 }).applyMatrix4(toX)
  const short = bolt({ thread: 8, length: 19, head: 13, headHeight: 7, flange: 17 }).applyMatrix4(new Matrix4().makeRotationX(-Math.PI / 2))
  return set([
    ...alternatorBolts.map(([z, y]) => moved(long, -206.05, y, z)),
    ...screws.bracket.map(([x, y]) => moved(short, x, y, bracketFace + 8.1)),
  ])
}
