import { Matrix4 } from 'three'
import { bolt } from '../../core/geometry/bolt'
import { blend, circle, trace, type Point } from '../../core/geometry/outline'
import { aim, bore, clip, pipe, plug, solidPipe, type Spot } from '../../core/geometry/pipe'
import { combine, drill, extrude, moved, revolve, rod, set, spring, weld } from '../../core/geometry/solid'
import type { Vr } from './layout'
import { X } from './places'
import { housingAt, thermostatWay } from './thermostat'

/** Thermostat housing on the front face of the head, and the pipe down to the pump. */
export function vrCooling(L: Vr) {
  const at = housingAt(L)
  const y = at.y
  const x = X.front - 0.05
  const screws: Point[] = [[0, y - 25], [54, y - 14]]
  /** Coolant leaves the head, goes to the radiator and comes back to the cold side of the thermostat */
  const ways = {
    out: [[X.front + 14, y, at.z], [x - 18, y, at.z], [x - 24, y + 6, -4], [x - 24, y + 12, -34], [x - 30, y + 14, -62]] as Spot[],
    back: thermostatWay(L),
    down: [[x - 20, y, at.z + 12], [x - 24, y + 6, 64], [x - 24, y + 14, 104], [-238, y + 6, 136], [-224, 246, 149], [-213, 208, 144], [-213, 180, 128]] as Spot[],
  }
  const inlet: Spot[] = [[-213, 178, 88], [-213, 178, 122]]
  const thermostatAt = { x: x - 30, y: y + 12, z: at.z + 6 }
  const housing = () => drill(weld([
    extrude(trace(blend(6, circle(at.z, y, at.r), ...screws.map((p) => circle(...p, 8))), [-60, 90, y - 50, y + 50]), 'x', x - 8, x, { chamferStart: 0.8, finish: (p, n) => (n.x > 0.8 && p.x > x - 1 ? 1 : 0) }), moved(rod('x', at.r, x - 42, x - 6, 2, 0, 56), 0, y, at.z),
    solidPipe(ways.out.slice(1), 14, 32), solidPipe(ways.back, 15, 32), solidPipe(ways.down.slice(0, 2).concat([[x - 24, y + 8, 74]]), 11.5, 28), solidPipe([[x - 28, y - 10, at.z - 4], [x - 30, y - 30, at.z - 12]], 11, 28),
  ]), moved(rod('x', at.r - 3, x - 39, x + 4, 0, 0, 56), 0, y, at.z), bore(ways.out.slice(1), 11, 5, 30), bore(ways.back, 12, 5, 30), bore(ways.down.slice(0, 2).concat([[x - 24, y + 8, 74]]), 8.5, 6, 26), bore([[x - 28, y - 10, at.z - 4], [x - 30, y - 30, at.z - 12]], 7.05, 3, 26), ...screws.map(([z, h]) => moved(rod('x', 3.3, x - 60, x + 4, 0, 1, 24), 0, h, z)))
  const housingScrews = () => set(screws.map(([z, h]) => bolt({ thread: 6, length: 16, head: 8, headHeight: 5.5, flange: 13 }).applyMatrix4(new Matrix4().makeRotationZ(-Math.PI / 2)).translate(x - 8.05, h, z)))
  /** Steel pipe with its two hose pieces, from the housing down to the pump */
  const downPipe = () => pipe(ways.down.slice(2, 6), 10, 8.5, 28, 0.6)
  const hoses = () => combine([[ways.down[1]!, ways.down[2]!], [ways.down[5]!, [-213, 178, 116] as Spot]].flatMap(([a, b]) => {
    const t = (k: number): Spot => [a![0] + (b![0] - a![0]) * k, a![1] + (b![1] - a![1]) * k, a![2] + (b![2] - a![2]) * k]
    return [pipe([t(0), t(0.35), t(0.7), t(1.08)], 14.5, 11.6, 28), aim(clip(14.5), t(0.12), t(1)), aim(clip(14.5), t(0.9), t(1.2))]
  }))
  /** Thermostat across the way from the radiator, drawn closed around its own place */
  const element = () => revolve([[0, -12], [3, -12], [4, -10], [4, -4], [11.4, -3], [11.4, -1], [5, 0], [5, 12], [3, 14], [0, 14]], 'y', { segments: 44, finish: 0.6 })
  const elementSpring = () => spring(8.6, 1.3, 4, 12).translate(0, 0.6, 0)
  const sender = () => aim(combine([revolve([[0, -14], [4, -14], [5, -13], [5, -4], [6.9, -3.5], [6.9, 0.05], [11, 0.05], [11, 3], [9, 5], [9, 11], [0, 11]], 'y', { segments: 36, finish: 0.4 }), moved(plug(13, 10, 15), 0, 10.5, 0)]), [x - 30, y - 30, at.z - 12], [x - 32, y - 50, at.z - 20])
  return { at, screws, ways, inlet, thermostatAt, housing, housingScrews, downPipe, hoses, element, elementSpring, sender }
}
