import { blend, box, circle, cut, overlap, trace, type Point } from '../../core/geometry/outline'
import { combine, extrude, revolve, type Finish } from '../../core/geometry/solid'
import { pinClips, pistonPin, pistonRings, type Groove } from '../../core/parts/piston'
import { clearanceCc } from '../../core/kinematics'
import type { Vr } from './layout'

const grooves: readonly Groove[] = [{ from: 12.5, height: 1.26, depth: 3.9 }, { from: 17.5, height: 1.56, depth: 3.9 }, { from: 22.5, height: 2.06, depth: 3.9 }]
const smooth = (t: number) => {
  const c = Math.min(1, Math.max(0, t))
  return c * c * (3 - 2 * c)
}
const plan = [-50, 50, -50, 50] as const

/**
 * Piston of the intake-side row. Its crown is slanted, because the cylinder leans
 * and the head is level. The other row has the same piston, turned half round.
 */
export function vrPiston(L: Vr) {
  const R = L.pistonRadius
  const crown = L.pinToCrown
  const bottom = crown - L.dim('piston-height')
  const slant = Math.tan(L.half)
  /** Shape of the bowl in the crown, 1 at its deepest */
  const bowl = (x: number, z: number) => smooth((1.15 - Math.hypot(x / 31, z / 27)) / 0.7)
  const pockets = [L.valves.intake[1], L.valves.exhaust[1]].map((v) => ({ v, z: v.faceZ - L.rowZ }))
  /** Shallow pockets that give the valves room */
  const pocket = (x: number, z: number) => Math.max(...pockets.map(({ v, z: at }) => L.dim('valve-pocket') * smooth((v.radius + 3.5 - Math.hypot(Math.abs(x) - v.x, z - at)) / 3)))
  const sink = (x: number, z: number, deep: number) => Math.max(deep * bowl(x, z), pocket(x, z)) * smooth((R - 2 - Math.hypot(x, z)) / 3)
  /** Room above the piston at top dead centre in cubic centimetres */
  const volume = (deep: number) => {
    let sum = 0
    const step = 0.75
    const r = L.boreRadius
    for (let x = -r; x < r; x += step) for (let z = -r; z < r; z += step) if (Math.hypot(x, z) < r) sum += L.gasket + L.dim('crown-below-deck') + Math.max(0, L.roofHeight(1, L.rowZ + z)) + sink(x, z, deep)
    return (sum * step * step) / 1000
  }
  const wanted = clearanceCc(L.dim('bore'), L.stroke, L.dim('compression'))
  let [low, high] = [-6, 16]
  for (let i = 0; i < 24; i++) {
    const middle = (low + high) / 2
    if (volume(middle) < wanted) low = middle
    else high = middle
  }
  const deep = (low + high) / 2
  /** Height of the crown above the pin, along the axis of the cylinder */
  const top = (x: number, z: number) => crown + z * slant - sink(x, z, deep)

  function piston() {
    const rings = 26
    const crownPoints: Point[] = Array.from({ length: rings + 1 }, (_, i): Point => [((R - 0.9) * i) / rings, crown])
    const land = R - 0.24
    const beltEnd = crown - 27
    const floor = Math.min(13, crown - L.pinRadius - 5.9)
    const side: Point[] = [[land, crown - 0.7]]
    for (const g of grooves) side.push([land, crown - g.from], [R - g.depth, crown - g.from], [R - g.depth, crown - g.from - g.height], [land, crown - g.from - g.height])
    const under: Point[] = [[land, beltEnd], [R - 5.4, beltEnd], [R - 5.8, crown - floor - 4], [R - 8.5, crown - floor - 0.6], [0, crown - floor]]
    const finish: Finish = (p, n) => (n.y > 0.4 && p.y > crown - 14 && Math.hypot(p.x, p.z) < R - 1.2 ? 0.55 : Math.hypot(p.x, p.z) > R - 5 && p.y > beltEnd - 0.1 ? 2 : 0)
    const belt = revolve([...crownPoints, ...side, ...under], 'y', {
      segments: 128, finish,
      shape: (p, i) => {
        if (i <= rings) p.y = top(p.x, p.z)
        else if (i === rings + 1) p.y = crown - 0.7 + p.z * slant
      },
    })
    const skirt = overlap(cut(circle(0, 0, R), circle(0, 0, R - 3.5)), (x, z) => Math.max(Math.abs(x) - 28, 12 - Math.abs(z)))
    const skirts = extrude(trace(skirt, plan, 0.6, 0.006), 'y', bottom, beltEnd + 1.5, { chamferStart: 0.8, finish: (p, n) => (Math.hypot(p.x, p.z) > R - 1 && Math.abs(n.y) < 0.5 ? 2 : 0) })
    const hole = circle(0, 0, L.pinRadius + 0.02)
    const wallShape = cut(blend(6, box(-27.5, 27.5, bottom + 4, beltEnd + 1.5, 4), circle(0, 0, L.pinRadius + 5.6)), hole)
    const bossShape = cut(blend(8, circle(0, 0, L.pinRadius + 5.6), box(-10, 10, 0, crown - floor + 1, 2)), hole)
    const parts = [belt, skirts]
    for (const s of [-1, 1]) {
      const at = (a: number, b: number) => [Math.min(s * a, s * b), Math.max(s * a, s * b)] as const
      parts.push(extrude(trace(wallShape, plan, 0.6, 0.006), 'x', ...at(24.5, 28), { chamferStart: 0.5, chamferEnd: 0.5 }))
      parts.push(extrude(trace(bossShape, plan, 0.6, 0.006), 'x', ...at(11.2, 30), { chamferStart: 0.7, chamferEnd: 0.7, finish: (p, n) => (Math.abs(n.x) < 0.3 && Math.hypot(p.y, p.z) < L.pinRadius + 0.4 ? 1 : 0) }))
    }
    return combine(parts)
  }
  return {
    piston, top, volume: () => volume(deep), pin: () => pistonPin(L.pinRadius, L.dim('pin-length')), clips: () => pinClips(L.pinRadius, L.dim('pin-length')), rings: () => pistonRings(L.boreRadius, crown, grooves),
  }
}
