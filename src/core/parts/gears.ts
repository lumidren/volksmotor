import { BufferGeometry } from 'three'
import type { Point } from '../geometry/outline'
import { extrude } from '../geometry/solid'
import { withHoles } from '../geometry/outline'

const PRESSURE = (20 * Math.PI) / 180
const involute = (a: number) => Math.tan(a) - a
/** Spur gear with involute teeth, one tooth at the top. `play` is the room on each side of a tooth, in millimetres. */
export function gear(teeth: number, module: number, from: number, to: number, holes: Point[][] = [], play = 0.05): BufferGeometry {
  const r = (teeth * module) / 2
  const base = r * Math.cos(PRESSURE)
  const [root, tip] = [r - 1.25 * module, r + 0.96 * module]
  /** Half the angle that a tooth fills at a radius */
  const half = (own: number) => Math.PI / (2 * teeth) + involute(PRESSURE) - (own > base ? involute(Math.acos(base / own)) : 0) - play / own
  const radii = [root, Math.max(root + 0.2, base), ...[0.25, 0.5, 0.75, 1].map((t) => Math.max(root + 0.3, base) + t * (tip - Math.max(root + 0.3, base)))]
  const out: Point[] = []
  for (let i = 0; i < teeth; i++) {
    const a = (i / teeth) * Math.PI * 2
    for (const own of radii) out.push([own * Math.sin(a - half(own)), own * Math.cos(a - half(own))])
    for (const own of [...radii].reverse()) out.push([own * Math.sin(a + half(own)), own * Math.cos(a + half(own))])
  }
  return extrude(withHoles([{ outer: out, holes: [] }], holes), 'x', from, to, { finish: 1 })
}
