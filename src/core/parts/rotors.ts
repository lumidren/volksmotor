import { BufferGeometry } from 'three'
import { circle, cut, trace, type Point } from '../geometry/outline'
import { combine, extrude, rod } from '../geometry/solid'

/** Rotor set of an oil pump: `lobes` inside one more. */
export interface RotorSize {
  lobes: number
  /** Distance and radius of the round teeth of the outer rotor */
  pitch: number
  arc: number
  /** Between the middles of the two rotors */
  offset: number
  outer: number
  from: number
  to: number
}

/** Seven round teeth inside the outer rotor. Drawn around its own middle. */
export function outerRotor(R: RotorSize): BufferGeometry {
  const n = R.lobes + 1
  const arcs = Array.from({ length: n }, (_, i) => circle(R.pitch * Math.sin((i * 2 * Math.PI) / n), R.pitch * Math.cos((i * 2 * Math.PI) / n), R.arc))
  const hollow = cut(circle(0, 0, R.pitch - R.arc + 2 * R.offset + 0.2), ...arcs)
  return extrude(trace(cut(circle(0, 0, R.outer), hollow), [-30, 30, -30, 30], 0.5, 0.01), 'x', R.from + 0.1, R.to - 0.05, { finish: 1 })
}
/** Inner rotor on its shaft. Its outline is the path of one outer tooth, moved in by the tooth radius. */
export function innerRotor(R: RotorSize, front: number): BufferGeometry {
  const steps = 360
  const path = Array.from({ length: steps }, (_, i): Point => {
    const a = (i / steps) * 2 * Math.PI * R.lobes
    const own = (a * (R.lobes + 1)) / R.lobes
    const z = R.pitch * Math.sin(a)
    const y = R.pitch * Math.cos(a) + R.offset
    return [z * Math.cos(own) - y * Math.sin(own), y * Math.cos(own) + z * Math.sin(own)]
  })
  const loop = path.map((p, i): Point => {
    const a = path[(i + steps - 1) % steps]!
    const b = path[(i + 1) % steps]!
    const l = Math.hypot(b[0] - a[0], b[1] - a[1])
    let nz = (b[1] - a[1]) / l
    let ny = -(b[0] - a[0]) / l
    if (nz * p[0] + ny * p[1] > 0) {
      nz = -nz
      ny = -ny
    }
    return [p[0] + nz * (R.arc + 0.06), p[1] + ny * (R.arc + 0.06)]
  })
  return combine([
    extrude([{ outer: loop, holes: [] }], 'x', R.from + 0.1, R.to - 0.05, { finish: 1 }),
    rod('x', 7, front, R.from + 1, 0.4, 1, 48),
    rod('x', 5.5, R.to - 1, R.to + 6, 0.5, 1, 40),
  ])
}
