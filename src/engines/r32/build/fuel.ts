import { Matrix4, Vector3 } from 'three'
import { aim, bore, plug, solidPipe, type Spot } from '../../../core/geometry/pipe'
import { combine, drill, moved, revolve, rod, weld } from '../../../core/geometry/solid'
import { layout as L, ports as P } from './layout'

/** Injectors in the head above the inlet ports. They spray onto the inlet valves, not into the cylinder. */
const dir = new Vector3(0, 0.8, 0.6)
const tip = new Vector3(0, P.flange.intake.y + 10, P.flange.intake.z - 31)
export const onInjector = (x: number, d: number): Spot => [x, tip.y + dir.y * d, tip.z + dir.z * d]
const turn = new Matrix4().makeTranslation(0, tip.y, tip.z).multiply(new Matrix4().makeRotationX(Math.atan2(dir.z, dir.y)))
export const injectorHole = () => rod('y', 7.05, -6, 70, 0, 1, 36).applyMatrix4(turn)
export const injectorBoss = () => rod('y', 11.5, 10, 40, 0.8, (_, n) => (n.y > 0.5 ? 1 : 0), 40).applyMatrix4(turn)
export const injector = () => combine([
  revolve([[0, 0], [3.6, 0], [3.9, 0.5], [3.9, 9], [6.3, 10], [6.3, 12], [5.2, 12.2], [5.2, 15], [6.3, 15.2], [6.3, 17], [7, 18], [7, 40.05], [9.5, 41], [9.5, 56], [7, 58], [7, 68], [6.2, 69], [6.2, 78], [0, 78]], 'y', { segments: 40, finish: 0.5 }), aim(plug(12, 9, 16), [0, 50, 8], [0, 62, 40]),
]).applyMatrix4(turn)
export const rail = { from: -196, to: 186, r: 9.5, at: onInjector(0, 84) }
export const railFeed: Spot[] = [[rail.to - 2, rail.at[1], rail.at[2]], [rail.to + 16, rail.at[1], rail.at[2]], [rail.to + 28, rail.at[1] + 10, rail.at[2] + 2]]
export const railBody = () => drill(weld([moved(rod('x', rail.r, rail.from, rail.to, 1, 0.3, 40), 0, rail.at[1], rail.at[2]), ...L.cylinders.map((c) => solidPipe([onInjector(L.cylinderX(c), 84), onInjector(L.cylinderX(c), 66)], 9.4, 32, 0.3)), solidPipe(railFeed, 5.5, 24, 0.6), moved(rod('x', 6, rail.from - 14, rail.from + 2, 0.5, 0.6, 28), 0, rail.at[1], rail.at[2])]),
  moved(rod('x', rail.r - 2, rail.from + 3, rail.to - 3, 1, 0, 36), 0, rail.at[1], rail.at[2]), ...L.cylinders.map((c) => bore([onInjector(L.cylinderX(c), 82), onInjector(L.cylinderX(c), 66)], 7.05, 3, 32)), bore(railFeed, 3.8, 5, 20), moved(rod('x', 3, rail.from - 20, rail.from + 8, 0, 1, 20), 0, rail.at[1], rail.at[2]))
/** Valve for bleeding the rail, with its cap */
export const bleedValve = () => moved(combine([rod('x', 2.9, rail.from - 16, rail.from - 2, 0.3, 1, 20), revolve([[0, rail.from - 25], [6.4, rail.from - 25], [7.4, rail.from - 24], [7.4, rail.from - 14.05], [0, rail.from - 14.05]], 'x', { segments: 32 })]), 0, rail.at[1], rail.at[2])
