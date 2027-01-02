import { blend, box, circle, cut, overlap, trace, type Point } from '../../core/geometry/outline'
import { combine, extrude, revolve, type Finish } from '../../core/geometry/solid'
import { clearanceCc } from '../../core/kinematics'
import { pinClips, pistonPin, pistonRings, type Groove } from '../../core/parts/piston'
import type { Four } from './layout'

const smooth = (t: number) => {
  const c = Math.min(1, Math.max(0, t))
  return c * c * (3 - 2 * c)
}
const grooves: Groove[] = [
  { from: 6.4, height: 1.26, depth: 4.1 },
  { from: 12.2, height: 1.56, depth: 4.1 },
  { from: 17.4, height: 2.06, depth: 3.8 },
]

/** Pistons are built around the pin centre. The crown has a bowl under the spray and pockets for the valves. */
export function pistonParts(L: Four) {
  const R = L.pistonRadius
  const crown = L.pinToCrown
  const bottom = crown - L.dim('piston-height')
  /** Thickness under the middle of the crown. The small end of the rod needs its room below */
  const floor = Math.min(12, crown - L.pinRadius - 5.9)
  const plan = [-60, 60, -60, 60] as const

  /** Depth of the bowl. It lies towards the intake side, where the injector is. */
  const bowl = (x: number, z: number) => 5.2 * smooth((1.15 - Math.hypot(x / 30, (z - 3) / 25)) / 0.62)
  const pocket = (x: number, z: number) => {
    let depth = 0
    for (const v of [L.intake, L.exhaust]) {
      const c = Math.cos(v.tilt)
      if (Math.hypot(Math.abs(x) - v.x, (z - v.faceZ) / c) > v.radius + 1.8) continue
      // Level with the valve when it is open a little at top dead centre
      depth = Math.max(depth, 3.4 - v.s * (v.faceZ - z + (v.s * v.radius * c)) * Math.tan(v.tilt))
    }
    return Math.max(0, depth)
  }
  /** How far the crown lies below its flat rim. Outside the bowl it rises towards the roof of the chamber, up to a gap. */
  const sink = (x: number, z: number, gap: number) => {
    const edge = smooth((R - 2.5 - Math.hypot(x, z)) / 4)
    return Math.max(bowl(x, z), pocket(x, z)) * edge - Math.max(0, L.roofHeight(z) + L.gasket - gap) * edge
  }
  /** Room above the piston at top dead centre in cubic centimetres. */
  const volume = (gap: number) => {
    let sum = 0
    const step = 0.75
    const r = L.boreRadius
    for (let x = -r; x < r; x += step) for (let z = -r; z < r; z += step) if (Math.hypot(x, z) < r) sum += L.gasket + Math.max(0, L.roofHeight(z)) + sink(x, z, gap)
    return (sum * step * step) / 1000
  }
  /** The gap that gives the documented compression ratio */
  const wanted = clearanceCc(L.dim('bore'), L.stroke, L.dim('compression'))
  let [low, high] = [1, 22]
  for (let i = 0; i < 22; i++) {
    const middle = (low + high) / 2
    if (volume(middle) < wanted) low = middle
    else high = middle
  }
  const gap = (low + high) / 2

  function piston() {
    const rings = 26
    const crownPoints: Point[] = Array.from({ length: rings + 1 }, (_, i): Point => [((R - 0.9) * i) / rings, crown])
    const land = R - 0.22
    const beltEnd = crown - 23
    const side: Point[] = [[land, crown - 0.7]]
    for (const g of grooves) side.push([land, crown - g.from], [R - g.depth, crown - g.from], [R - g.depth, crown - g.from - g.height], [land, crown - g.from - g.height])
    const under: Point[] = [[land, beltEnd], [R - 5.4, beltEnd], [R - 5.8, crown - floor - 3], [R - 8.5, crown - floor - 0.6], [0, crown - floor]]
    const finish: Finish = (p, n) => (n.y > 0.4 && p.y > crown - 12 && Math.hypot(p.x, p.z) < R - 1.2 ? 0.55 : Math.hypot(p.x, p.z) > R - 5 && p.y > beltEnd - 0.1 ? 2 : 0)
    const belt = revolve([...crownPoints, ...side, ...under], 'y', {
      segments: 128, finish,
      shape: (p, i) => {
        if (i <= rings) p.y -= sink(p.x, p.z, gap)
      },
    })
    const skirt = overlap(cut(circle(0, 0, R), circle(0, 0, R - 3.5)), (x, z) => Math.max(Math.abs(x) - 28, 12 - Math.abs(z)))
    const skirts = extrude(trace(skirt, plan, 0.6, 0.006), 'y', bottom, beltEnd + 1.5, { chamferStart: 0.8, finish: (p, n) => (Math.hypot(p.x, p.z) > R - 1 && Math.abs(n.y) < 0.5 ? 2 : 0) })
    const pinHole = circle(0, 0, L.pinRadius + 0.02)
    const wallShape = cut(blend(6, box(-27.5, 27.5, bottom + 4, beltEnd + 1.5, 4), circle(0, 0, L.pinRadius + 5.6)), pinHole)
    const bossShape = cut(blend(8, circle(0, 0, L.pinRadius + 5.6), box(-10, 10, 0, crown - floor + 1, 2)), pinHole)
    const parts = [belt, skirts]
    for (const s of [-1, 1]) {
      const at = (a: number, b: number) => [Math.min(s * a, s * b), Math.max(s * a, s * b)] as const
      parts.push(extrude(trace(wallShape, plan, 0.6, 0.006), 'x', ...at(24.5, 28), { chamferStart: 0.5, chamferEnd: 0.5 }))
      parts.push(extrude(trace(bossShape, plan, 0.6, 0.006), 'x', ...at(12.9, 30.5), { chamferStart: 0.7, chamferEnd: 0.7, finish: (p, n) => (Math.abs(n.x) < 0.3 && Math.hypot(p.y, p.z) < L.pinRadius + 0.4 ? 1 : 0) }))
    }
    return combine(parts)
  }
  return {
    piston, volume: () => volume(gap), sinkAt: (x: number, z: number) => sink(x, z, gap),
    pin: () => pistonPin(L.pinRadius, L.dim('pin-length')),
    clips: () => pinClips(L.pinRadius, L.dim('pin-length')),
    rings: () => pistonRings(L.boreRadius, crown, grooves),
  }
}
