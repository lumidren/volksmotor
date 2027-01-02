import type { BufferGeometry } from 'three'
import { Matrix4 } from 'three'
import { bar, blend, join, trace } from '../../../core/geometry/outline'
import { combine, drill, extrude, moved, revolve, rod } from '../../../core/geometry/solid'
import { wheel as W } from './layout'

const wide = W.width / 2
/** Tyre of the left wheel: +x points away from the car. The middle of the wheel is at 0. */
export function buildTyre(): BufferGeometry {
  const r = W.radius
  const grooves = [-52, -18, 18, 52].flatMap((g): [number, number][] => [[r - 1, g - 5], [r - 8, g - 4], [r - 8, g + 4], [r - 1, g + 5]])
  return revolve([
    [W.rim + 2, -wide + 16], [W.rim + 14, -wide + 4], [W.rim + 40, -wide - 3], [W.rim + 70, -wide + 1], [r - 22, -wide + 10], [r - 8, -wide + 19], [r - 2, -wide + 32],
    ...grooves, [r - 2, wide - 32], [r - 8, wide - 19], [r - 22, wide - 10], [W.rim + 70, wide - 1], [W.rim + 40, wide + 3], [W.rim + 14, wide - 4], [W.rim + 2, wide - 16], [W.rim - 4, 0],
  ], 'x', { segments: 88 })
}

/** Spokes leave the hub in pairs and reach the lip evenly spread */
const PAIRS = 7
/** Alloy rim after photos of the owner's car: seven V-shaped pairs of slim spokes, a round hub and a narrow lip */
export function buildRim(): BufferGeometry {
  const r = W.rim
  const face = W.offset
  const barrel = revolve([[r - 4, -wide + 18], [r + 11, -wide + 15], [r + 11, -wide + 22], [r - 1, -wide + 26], [r - 2, -20], [r - 12, 10], [r - 2, wide - 30], [r + 10, wide - 20], [r + 10, wide - 11], [r + 3, wide - 9], [r - 7, wide - 12], [r - 9, 36], [r - 19, 8], [r - 11, -24], [r - 10, -wide + 24]], 'x', { segments: 88, finish: 1 })
  const end = r - 5
  const turn = Math.PI / (PAIRS * 2)
  const way = (a: number, k: number, d: number): [number, number] => [d * Math.cos(a) , d * Math.sin(a) * k]
  // One pair, seen from outside. Each spoke bends away from the middle of the pair near the hub
  const pair = join(...[1, -1].flatMap((k) => [
    bar(way(0.13, k, 40), way(0.15, k, 88), 15), bar(way(0.15, k, 88), way(0.187, k, 128), 13), bar(way(0.187, k, 128), way(turn, k, end - 20), 11), bar(way(turn, k, end - 20), way(turn, k, end - 2), 12),
  ]))
  const outline = blend(9, pair)
  const spokes = Array.from({ length: PAIRS }, (_, i) => {
    const solid = extrude(trace(outline, [20, r + 10, -80, 80], 1.5, 0.05), 'x', 0, 26, { chamferStart: 2, chamferEnd: 5, finish: 1 })
    const p = solid.getAttribute('position')
    // Seen from the side: the face is dished, so the hub lies deeper than the lip
    for (let k = 0; k < p.count; k++) p.setX(k, p.getX(k) + face - 4 + 22 * Math.min(1, Math.max(0, (Math.hypot(p.getY(k), p.getZ(k)) - 62) / 120)) ** 1.5)
    return moved(solid, 0, 0, 0, new Matrix4().makeRotationX((i / PAIRS) * Math.PI * 2))
  })
  const hub = revolve([[0, face], [68, face], [72, face + 5], [71, face + 18], [66, face + 23], [59, face + 24], [57, face + 21.5], [55, face + 24], [37, face + 25], [35.5, face + 22], [0, face + 22]], 'x', { segments: 72, finish: 1 })
  return combine([barrel, ...spokes, hub, revolve([[0, face + 21], [34, face + 21], [34, face + 25], [30, face + 27.5], [0, face + 29]], 'x', { segments: 48 })])
}

/** Brake disc with its bell. The side that the wheel stands on is at x = 0. */
export function buildDisc(radius: number, thick: number, vented: boolean): BufferGeometry {
  const ring = (from: number, to: number) => revolve([[radius - 58, from], [radius, from], [radius, to], [radius - 58, to]], 'x', { segments: 80, finish: 1 })
  const outer = -24
  const faces = vented
    ? [ring(outer - 7, outer), ring(outer - thick, outer - thick + 7), ...Array.from({ length: 30 }, (_, i) => moved(rod('y', 3.4, radius - 54, radius - 3, 0, 0, 8), outer - thick / 2, 0, 0, new Matrix4().makeRotationX((i / 30) * Math.PI * 2)))]
    : [ring(outer - thick, outer)]
  const bell = revolve([[34, -7], [radius - 62, -7], [radius - 62, outer - thick / 2 - 4], [radius - 54, outer - thick / 2 - 4], [radius - 54, 0], [34, 0]], 'x', { segments: 72 })
  return combine([...faces, drill(bell, ...Array.from({ length: 5 }, (_, k) => moved(rod('x', 8, -20, 10, 0, 0, 20), 0, 56 * Math.sin(k * 1.2566 + 0.3), 56 * Math.cos(k * 1.2566 + 0.3))))])
}
