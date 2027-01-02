import { BufferGeometry } from 'three'
import type { Point } from '../geometry/outline'
import { extrude } from '../geometry/solid'
import { withHoles } from '../geometry/outline'

/** Spur gear with straight-sided teeth, one tooth at the top. */
export function gear(teeth: number, module: number, from: number, to: number, holes: Point[][] = [], play = 0.06): BufferGeometry {
  const r = (teeth * module) / 2
  const quarter = (Math.PI * module) / 4
  const out: Point[] = []
  for (let i = 0; i < teeth; i++) {
    const a = (i / teeth) * Math.PI * 2
    for (const [height, half] of [[-1.2, 1.5], [-0.5, 1.2], [0, 1], [0.5, 0.74], [0.95, 0.42], [0.95, -0.42], [0.5, -0.74], [0, -1], [-0.5, -1.2], [-1.2, -1.5]] as const) {
      const own = r + height * module
      const t = a - (half * quarter - Math.sign(half) * play) / own
      out.push([own * Math.sin(t), own * Math.cos(t)])
    }
  }
  return extrude(withHoles([{ outer: out.reverse(), holes: [] }], holes), 'x', from, to, { finish: 1 })
}
