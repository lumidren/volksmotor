import { BufferGeometry } from 'three'
import { bolt } from '../../../core/geometry/bolt'
import { blend, box, circle, cut, grow, halfPlane, overlap, polygon, trace } from '../../../core/geometry/outline'
import { combine, set, drill, extrude, moved, revolve, rod, type Finish } from '../../../core/geometry/solid'
import { dim } from '../facts'
import { bigEndBore, layout as L } from './layout'

/** Rods are built with the big end at the origin and the small end up at the rod length. */
const half = dim('rod-big-end-width') / 2
/** The big end must fit through the bore, because the rod goes in from above */
const boltZ = 30.5
const threadDepth = 21
const plan = [-70, 70, -60, 190] as const

const bigEnd = blend(7, circle(0, 0, bigEndBore + 6.6), box(25, 36.2, -15, 24, 5.5), box(-36.2, -25, -15, 24, 5.5))

/** Machined inside the bores and on the side faces that run against the crank. */
const machined: Finish = (p, n) => {
  const big = Math.hypot(p.y, p.z)
  const small = Math.hypot(p.y - L.rodLength, p.z)
  if (Math.abs(n.x) < 0.3 && (big < bigEndBore + 0.5 || small < L.pinRadius + 0.5)) return 1
  return Math.abs(n.x) > 0.9 && Math.abs(p.x) > half - 0.3 ? 1 : 0
}

const boltHole = (from: number, to: number) => [-1, 1].map((s) => moved(rod('y', 3.6, from, to, 0, 1, 28), 0, 0, s * boltZ))

export function buildRod(): BufferGeometry {
  const l = L.rodLength
  const upper = extrude(trace(cut(overlap(bigEnd, halfPlane(0, -1, -0.01)), circle(0, 0, bigEndBore)), plan), 'x', -half, half, {
    chamferStart: 0.7, chamferEnd: 0.7, finish: machined,
  })
  const eye = extrude(trace(cut(circle(0, l, L.pinRadius + 4.8), circle(0, l, L.pinRadius + 0.02)), plan, 0.6, 0.006), 'x', -half, half, {
    chamferStart: 0.7, chamferEnd: 0.7, finish: machined,
  })
  // I-section beam: a thin web between two flanges
  const beam = blend(
    12,
    cut(polygon([[-17, 22], [17, 22], [9, l - 8], [-9, l - 8]], 1), circle(0, 0, bigEndBore + 1), circle(0, l, L.pinRadius + 2)),
    cut(circle(0, 0, bigEndBore + 5), circle(0, 0, bigEndBore + 1), halfPlane(0, 1, 18)),
    cut(circle(0, l, L.pinRadius + 4.4), circle(0, l, L.pinRadius + 2)),
  )
  const trimmed = cut(beam, circle(0, 0, bigEndBore + 1), circle(0, l, L.pinRadius + 1.5))
  const pocket = overlap(grow(polygon([[-17, 22], [17, 22], [9, l - 8], [-9, l - 8]], 1), -4.6), cut(box(-60, 60, 0, l), circle(0, 0, bigEndBore + 11), circle(0, l, L.pinRadius + 10)))
  const pocketRound = grow(grow(pocket, -2.5), 2.5)
  const flanges = extrude(trace(cut(trimmed, pocketRound), plan), 'x', -7.5, 7.5, { chamferStart: 1, chamferEnd: 1 })
  const web = extrude(trace(trimmed, plan), 'x', -2.2, 2.2)
  return combine([drill(upper, ...boltHole(-5, threadDepth + 1)), eye, flanges, web])
}

export function buildRodCap(): BufferGeometry {
  const shape = cut(overlap(bigEnd, halfPlane(0, 1, -0.01)), circle(0, 0, bigEndBore), box(23.4, 60, -60, -15), box(-60, -23.4, -60, -15))
  const body = extrude(trace(shape, plan), 'x', -half, half, { chamferStart: 0.7, chamferEnd: 0.7, finish: machined })
  return drill(body, ...boltHole(-40, 5))
}

export function buildRodBolts(): BufferGeometry {
  const one = bolt({ thread: 7, length: 15 + threadDepth, head: 8.8, headHeight: 6, flange: 10.8, points: 12 })
  return set([-1, 1].map((s) => moved(one, 0, -15.02, s * boltZ)))
}

/** Two half shells with a small gap where they meet. */
export function shellPair(inner: number, outer: number, width: number): BufferGeometry {
  const c = 0.4
  const w = width / 2
  return set(
    [0, Math.PI].map((turn) =>
      revolve(
        [[inner + c, -w], [outer, -w], [outer, w], [inner + c, w], [inner, w - c], [inner, -w + c]],
        'x',
        { segments: 64, start: turn - Math.PI / 2 + 0.003, sweep: Math.PI - 0.006, finish: (p, n) => (n.y * p.y + n.z * p.z < 0 ? 1 : 0) },
      ),
    ),
  )
}

export const buildRodShells = () => shellPair(L.crankpinRadius + L.oilGap, bigEndBore - 0.02, 17)
export const buildMainShells = () => shellPair(L.mainRadius + L.oilGap, L.mainRadius + L.oilGap + L.shell - 0.02, 17)
