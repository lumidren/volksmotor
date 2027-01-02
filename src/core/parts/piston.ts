import { BufferGeometry } from 'three'
import { set, revolve, tube } from '../geometry/solid'

export interface Groove {
  /** Distance from the crown to the top of the groove */
  from: number
  height: number
  depth: number
}

export function pistonPin(radius: number, length: number): BufferGeometry {
  const half = length / 2
  return tube('x', radius - 3.4, radius - 0.01, -half, half, 0.6, 1, 64)
}

/** Wire clips that keep the pin in place. */
export function pinClips(radius: number, length: number): BufferGeometry {
  const x = length / 2 + 0.1
  const wire = (from: number) =>
    revolve([[radius - 1.5, from], [radius - 0.03, from], [radius - 0.03, from + 1.4], [radius - 1.5, from + 1.4]], 'x', {
      segments: 48, start: 0.35, sweep: Math.PI * 2 - 0.7, finish: 1,
    })
  return set([wire(x), wire(-x - 1.4)])
}

/** Two compression rings and a three-part oil ring, gaps 120 degrees apart. */
export function pistonRings(boreRadius: number, crown: number, grooves: readonly Groove[]): BufferGeometry[] {
  const outer = boreRadius - 0.02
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
  const [one, two, oil] = grooves as readonly [Groove, Groove, Groove]
  const oilTop = crown - oil.from - 0.03
  return [
    ring(crown - one.from - 0.03, 1.2, 3.1, Math.PI / 4),
    ring(crown - two.from - 0.03, 1.5, 3.1, Math.PI / 4 + third),
    set([
      ring(oilTop, 0.45, 2.6, Math.PI / 4 + 2 * third),
      ring(oilTop - 0.5, 1.0, 2.1, Math.PI / 4 + 2.2 * third),
      ring(oilTop - 1.55, 0.45, 2.6, Math.PI / 4 + 2.4 * third),
    ]),
  ]
}
