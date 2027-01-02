import { BufferGeometry } from 'three'
import { bolt } from '../geometry/bolt'
import { blend, box, circle, cut, grow, halfPlane, overlap, polygon, trace } from '../geometry/outline'
import { combine, set, drill, extrude, moved, revolve, rod as cylinder, type Finish } from '../geometry/solid'

export interface RodSize {
  /** Between the middles of the two bores */
  length: number
  /** Half the width of both ends along the crank */
  half: number
  /** Radius of the big end without its bearing shells */
  bore: number
  pinRadius: number
  /** Distance of the bolts from the middle. The big end must fit through the cylinder */
  boltZ: number
  thread: number
  threadDepth: number
}

/** A conrod with its big end at the origin and its small end up at the rod length. */
export function rodParts({ length, half, bore, pinRadius, boltZ, thread, threadDepth }: RodSize) {
  const plan = [-70, 70, -60, length + 46] as const
  const bigEnd = blend(7, circle(0, 0, bore + 6.6), box(boltZ - 5.5, boltZ + 5.7, -15, 24, 5.5), box(-boltZ - 5.7, 5.5 - boltZ, -15, 24, 5.5))

  /** Machined inside the bores and on the side faces that run against the crank. */
  const machined: Finish = (p, n) => {
    const big = Math.hypot(p.y, p.z)
    const small = Math.hypot(p.y - length, p.z)
    if (Math.abs(n.x) < 0.3 && (big < bore + 0.5 || small < pinRadius + 0.5)) return 1
    return Math.abs(n.x) > 0.9 && Math.abs(p.x) > half - 0.3 ? 1 : 0
  }

  const boltHole = (from: number, to: number) => [-1, 1].map((s) => moved(cylinder('y', thread / 2 + 0.1, from, to, 0, 1, 28), 0, 0, s * boltZ))

  function rod(): BufferGeometry {
    const l = length
    const upper = extrude(trace(cut(overlap(bigEnd, halfPlane(0, -1, -0.01)), circle(0, 0, bore)), plan), 'x', -half, half, {
      chamferStart: 0.7, chamferEnd: 0.7, finish: machined,
    })
    const eye = extrude(trace(cut(circle(0, l, pinRadius + 4.8), circle(0, l, pinRadius + 0.02)), plan, 0.6, 0.006), 'x', -half, half, {
      chamferStart: 0.7, chamferEnd: 0.7, finish: machined,
    })
    // I-section beam: a thin web between two flanges
    const beam = blend(
      12,
      cut(polygon([[-17, 22], [17, 22], [9, l - 8], [-9, l - 8]], 1), circle(0, 0, bore + 1), circle(0, l, pinRadius + 2)),
      cut(circle(0, 0, bore + 5), circle(0, 0, bore + 1), halfPlane(0, 1, 18)),
      cut(circle(0, l, pinRadius + 4.4), circle(0, l, pinRadius + 2)),
    )
    const trimmed = cut(beam, circle(0, 0, bore + 1), circle(0, l, pinRadius + 1.5))
    const pocket = overlap(grow(polygon([[-17, 22], [17, 22], [9, l - 8], [-9, l - 8]], 1), -4.6), cut(box(-60, 60, 0, l), circle(0, 0, bore + 11), circle(0, l, pinRadius + 10)))
    const pocketRound = grow(grow(pocket, -2.5), 2.5)
    const flanges = extrude(trace(cut(trimmed, pocketRound), plan), 'x', -7.5, 7.5, { chamferStart: 1, chamferEnd: 1 })
    const web = extrude(trace(trimmed, plan), 'x', -2.2, 2.2)
    return combine([drill(upper, ...boltHole(-5, threadDepth + 1)), eye, flanges, web])
  }

  function cap(): BufferGeometry {
    const shape = cut(overlap(bigEnd, halfPlane(0, 1, -0.01)), circle(0, 0, bore), box(boltZ - 7.1, 60, -60, -15), box(-60, 7.1 - boltZ, -60, -15))
    const body = extrude(trace(shape, plan), 'x', -half, half, { chamferStart: 0.7, chamferEnd: 0.7, finish: machined })
    return drill(body, ...boltHole(-40, 5))
  }

  function bolts(): BufferGeometry {
    const one = bolt({ thread, length: 15 + threadDepth, head: 8.8, headHeight: 6, flange: 10.8, points: 12 })
    return set([-1, 1].map((s) => moved(one, 0, -15.02, s * boltZ)))
  }
  return { rod, cap, bolts }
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

