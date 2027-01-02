import { BufferGeometry, Matrix4 } from 'three'
import { bolt } from '../../../core/geometry/bolt'
import { bar, blend, circle, circleLoop, overlap, trace, withHoles, type Point } from '../../../core/geometry/outline'
import { combine, set, extrude, moved, revolve, tube } from '../../../core/geometry/solid'
import { alternator } from '../../../core/parts/alternator'
import { bracketFace, screws } from './layout'
import { belt, beltRun, coverFront } from './outerLayout'

const toX = new Matrix4().makeRotationZ(-Math.PI / 2)
const [gz, gy] = belt.alternator.centre
const body = { from: coverFront + 6, to: -146, r: 60 }

/** Bolts that hold the alternator, as [z, y] in the engine. */
export const alternatorBolts: Point[] = [[126, 46], [124, 172]]
const parts = alternator({ ...body, lugs: alternatorBolts.map(([z, y]): Point => [z - gz, y - gy]), lugX: [-206, -176], pulley: { radius: belt.alternator.radius, x: belt.x, half: belt.half } })
export const buildAlternator = parts.housing
export const buildAlternatorRotor = parts.rotor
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
