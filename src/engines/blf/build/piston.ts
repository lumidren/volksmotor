import { BufferGeometry } from 'three'
import { blend, box, circle, cut, overlap, trace, type Point } from '../../../core/geometry/outline'
import { combine, extrude, revolve, tube, type Finish } from '../../../core/geometry/solid'
import { dim } from '../facts'
import { clearanceCc } from '../../../core/kinematics'
import { roofHeight } from './chamber'
import { layout as L, top } from './layout'

/** Pistons are built around the pin centre. The crown is at the pin-to-crown height. */
const R = L.pistonRadius
const crown = L.pinToCrown
const bottom = crown - dim('piston-height')
const plan = [-60, 60, -60, 60] as const

interface Groove {
  /** Distance from the crown to the top of the groove */
  from: number
  height: number
  depth: number
}
export const grooves: Groove[] = [
  { from: 6.2, height: 1.26, depth: 3.9 },
  { from: 11.6, height: 1.56, depth: 3.9 },
  { from: 16.4, height: 2.06, depth: 3.6 },
]
const beltEnd = crown - 22

const smooth = (t: number) => {
  const c = Math.min(1, Math.max(0, t))
  return c * c * (3 - 2 * c)
}
/** Depth of the two hollows in the crown: fuel side towards the intake (-z), air side towards the exhaust. */
function hollow(x: number, z: number): number {
  const fuel = Math.hypot(x / 23, (z + 13) / 12.5)
  const air = Math.hypot(x / 20, (z - 12) / 11)
  return 5.6 * smooth((1.05 - fuel) / 0.5) + 3.4 * smooth((1.05 - air) / 0.5)
}
/** Shallow pockets that give the valves room around top dead centre. */
function pocket(x: number, z: number): number {
  let depth = 0
  for (const v of [top.intake, top.exhaust]) {
    if (Math.hypot(Math.abs(x) - v.x, (z - v.faceZ) / Math.cos(top.tilt)) > v.radius + 1.6) continue
    const edge = v.s * v.faceZ + v.radius * Math.cos(top.tilt)
    depth = Math.max(depth, 1.7 - (edge - v.s * z) * Math.tan(top.tilt))
  }
  return depth
}
/** Height of the crown above its flat rim. `gap` is the space left under the roof of the chamber. */
export function crownHeight(x: number, z: number, gap: number): number {
  const edge = smooth((R - 3 - Math.hypot(x, z)) / 5)
  const dome = Math.max(0, roofHeight(z) + top.gasket - gap) * edge
  return dome - Math.max(hollow(x, z), pocket(x, z))
}
/** Volume above the piston at top dead centre in cubic centimetres. */
export function chamberVolume(gap: number): number {
  let sum = 0
  const step = 0.5
  const r = L.boreRadius
  for (let x = -r; x < r; x += step) {
    for (let z = -r; z < r; z += step) {
      if (Math.hypot(x, z) < r) sum += top.gasket + Math.max(0, roofHeight(z)) - crownHeight(x, z, gap)
    }
  }
  return (sum * step * step) / 1000
}
/** The gap that gives the documented compression ratio. */
export const crownGap = (() => {
  const wanted = clearanceCc(dim('bore'), dim('stroke'), dim('compression'))
  let low = 2
  let high = 20
  for (let i = 0; i < 22; i++) {
    const middle = (low + high) / 2
    if (chamberVolume(middle) > wanted) high = middle
    else low = middle
  }
  return (low + high) / 2
})()

export function buildPiston(): BufferGeometry {
  // Crown points run from the centre to the edge, then down the side through the grooves
  const rings = 26
  const crownPoints: Point[] = Array.from({ length: rings + 1 }, (_, i): Point => [((R - 0.9) * i) / rings, crown])
  const land = R - 0.22
  const side: Point[] = [[land, crown - 0.7]]
  for (const g of grooves) {
    side.push([land, crown - g.from], [R - g.depth, crown - g.from], [R - g.depth, crown - g.from - g.height], [land, crown - g.from - g.height])
  }
  const under: Point[] = [[land, beltEnd], [R - 5.2, beltEnd], [R - 5.6, crown - 16], [R - 8.5, crown - 14], [0, crown - 13.6]]
  const finish: Finish = (p, n) => (n.y > 0.4 && p.y > crown - 8 && Math.hypot(p.x, p.z) < R - 1.2 ? 0.55 : Math.hypot(p.x, p.z) > R - 5 && p.y > beltEnd - 0.1 ? 2 : 0)
  const belt = revolve([...crownPoints, ...side, ...under], 'y', {
    segments: 128,
    finish,
    shape: (p, i) => {
      if (i <= rings) p.y += crownHeight(p.x, p.z, crownGap)
    },
  })

  // Two skirts on the thrust sides, tied together by flat walls that carry the pin
  const skirt = overlap(cut(circle(0, 0, R), circle(0, 0, R - 3.3)), (x, z) => Math.max(Math.abs(x) - 27, 12 - Math.abs(z)))
  const skirts = extrude(trace(skirt, plan, 0.6, 0.006), 'y', bottom, beltEnd + 1.5, {
    chamferStart: 0.8,
    finish: (p, n) => (Math.hypot(p.x, p.z) > R - 1 && Math.abs(n.y) < 0.5 ? 2 : 0),
  })
  const pinHole = circle(0, 0, L.pinRadius + 0.02)
  const wallShape = cut(blend(6, box(-26.4, 26.4, bottom + 4, beltEnd + 1.5, 4), circle(0, 0, L.pinRadius + 5.6)), pinHole)
  const bossShape = cut(blend(8, circle(0, 0, L.pinRadius + 5.6), box(-10, 10, 0, crown - 12.6, 2)), pinHole)
  const parts = [belt, skirts]
  for (const s of [-1, 1]) {
    const at = (a: number, b: number) => [Math.min(s * a, s * b), Math.max(s * a, s * b)] as const
    parts.push(extrude(trace(wallShape, plan, 0.6, 0.006), 'x', ...at(23.5, 27), { chamferStart: 0.5, chamferEnd: 0.5 }))
    parts.push(
      extrude(trace(bossShape, plan, 0.6, 0.006), 'x', ...at(11.2, 28.8), {
        chamferStart: 0.7,
        chamferEnd: 0.7,
        finish: (p, n) => (Math.abs(n.x) < 0.3 && Math.hypot(p.y, p.z) < L.pinRadius + 0.4) || Math.abs(p.x) > 28.5 ? 1 : 0,
      }),
    )
  }
  return combine(parts)
}

export function buildPin(): BufferGeometry {
  const half = dim('pin-length') / 2
  return tube('x', L.pinRadius - 3.4, L.pinRadius - 0.01, -half, half, 0.6, 1, 64)
}

/** Wire clips that keep the pin in place. */
export function buildCirclips(): BufferGeometry {
  const x = dim('pin-length') / 2 + 0.1
  const wire = (from: number) =>
    revolve([[L.pinRadius - 1.5, from], [L.pinRadius - 0.03, from], [L.pinRadius - 0.03, from + 1.4], [L.pinRadius - 1.5, from + 1.4]], 'x', {
      segments: 48, start: 0.35, sweep: Math.PI * 2 - 0.7, finish: 1,
    })
  return combine([wire(x), wire(-x - 1.4)])
}

/** Two compression rings and a three-part oil ring, gaps 120 degrees apart. */
export function buildRings(): BufferGeometry[] {
  const outer = L.boreRadius - 0.02
  const ring = (top: number, height: number, width: number, turn: number, gap = 0.35) => {
    const c = 0.15
    const a = gap / outer
    return revolve(
      [[outer - width, top - height], [outer - c, top - height], [outer, top - height + c], [outer, top - c], [outer - c, top], [outer - width, top]],
      'y',
      { segments: 128, start: turn + a / 2, sweep: Math.PI * 2 - a, finish: (p) => (Math.hypot(p.x, p.z) > outer - 0.3 ? 2 : 0.6) },
    )
  }
  const third = (Math.PI * 2) / 3
  const [one, two, oil] = grooves as [Groove, Groove, Groove]
  const oilTop = crown - oil.from - 0.03
  return [
    ring(crown - one.from - 0.03, 1.2, 3.1, Math.PI / 4),
    ring(crown - two.from - 0.03, 1.5, 3.1, Math.PI / 4 + third),
    combine([
      ring(oilTop, 0.45, 2.6, Math.PI / 4 + 2 * third),
      ring(oilTop - 0.5, 1.0, 2.1, Math.PI / 4 + 2.2 * third),
      ring(oilTop - 1.55, 0.45, 2.6, Math.PI / 4 + 2.4 * third),
    ]),
  ]
}
