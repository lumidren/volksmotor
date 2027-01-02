import { BufferGeometry, Matrix4 } from 'three'
import { bolt } from '../../../core/geometry/bolt'
import { blend, box, circle, circleLoop, trace, withHoles, type Point } from '../../../core/geometry/outline'
import { aim, plug, type Spot } from '../../../core/geometry/pipe'
import { combine, drill, extrude, moved, revolve, rod, set } from '../../../core/geometry/solid'
import { ignitionCoil, sparkPlug } from '../../../core/parts/plug'
import { layout as L } from './layout'
import { frameTop, n205, vacuumScrews, water, X } from './places'

const plugLow = L.headBottom + 4
export const spark = () => sparkPlug(plugLow)
/** Coils sit on the cover and seal its openings. */
export const coil = () => ignitionCoil(plugLow + 31.05, L.camY + frameTop + 21.1)

/** Cam adjustment valve N205: a plunger valve below, a coil with its plug above. */
export function n205Parts(): { valve: BufferGeometry; coil: BufferGeometry } {
  const y = L.camY + 44.03
  const grooves = [-34, -22, -10].flatMap((d): Point[] => [[10.5, y + d], [9, y + d + 1], [9, y + d + 5], [10.5, y + d + 6]])
  return {
    valve: moved(revolve([[0, L.camY + 9], [9, L.camY + 9], ...grooves.slice(0), [10.5, y], [12.6, y], [13, y + 0.5], [13, y + 4], [0, y + 4]], 'y', { segments: 48, finish: 1 }), n205.x, 0, n205.z),
    coil: moved(combine([revolve([[0, y + 4.02], [13, y + 4.02], [14, y + 5], [14, y + 19], [12.5, y + 21], [0, y + 21]], 'y', { segments: 48 }), aim(plug(12, 9, 15), [-12, y + 13, 0], [-50, y + 13, 0])]), n205.x, 0, n205.z),
  }
}
/** Hall sender G40 at the end of the inlet camshaft. */
export const g40 = () => {
  const x = X.headFront - 0.05
  return combine([
    moved(revolve([[0, x - 14], [9, x - 14], [10, x - 12], [10, x], [5.9, x], [5.9, x + 5.5], [0, x + 5.5]], 'x', { segments: 36 }), 0, L.camY + 2, L.camZ),
    extrude(withHoles(trace(blend(5, circle(L.camZ, L.camY + 2, 11), circle(L.camZ + 17, L.camY - 6, 6)), [20, 110, 330, 400], 0.8), [circleLoop(L.camZ + 17, L.camY - 6, 2.8, 24)]), 'x', x - 4, x, { chamferStart: 0.8 }),
    aim(plug(13, 9, 15), [x - 8, L.camY + 11, L.camZ], [x - 8, L.camY + 40, L.camZ]),
  ])
}
/** Knock sensor with its screw on a boss of the intake side. */
export const knock = (x: number, y: number, face: number) => combine([
  revolve([[4.3, 0.05], [13.5, 0.05], [14, 1], [14, 13], [12, 14], [4.3, 14]], 'z', { segments: 44 }), aim(plug(16, 11, 20), [0, 12, 7], [0, 60, 9]),
  moved(bolt({ thread: 8, length: 30, head: 13, headHeight: 8, flange: 17 }).applyMatrix4(new Matrix4().makeRotationX(-Math.PI / 2)), 0, 0, 14.05),
]).translate(x, y, face)
/** Ring with 60 teeth less two on the crankshaft, for the speed sender. */
export const senderRing = () => {
  const loop: Point[] = []
  for (let i = 0; i < 60; i++) for (const [t, r] of i > 57 ? ([[0, 49.5], [0.5, 49.5]] as const) : ([[0, 49.5], [0.02, 52.4], [0.5, 52.4], [0.52, 49.5]] as const)) loop.push([r * Math.sin(((i + t) / 60) * 2 * Math.PI), r * Math.cos(((i + t) / 60) * 2 * Math.PI)])
  return extrude([{ outer: loop.reverse(), holes: [circleLoop(0, 0, 42.03, 96)] }], 'x', 207, 209.5, { finish: 1 })
}
/** Engine speed sender G28, pointing at the ring. */
export function g28(): BufferGeometry {
  const a = 2.1
  const out = (r: number): Spot => [208.5, r * Math.cos(a), r * Math.sin(a)]
  return combine([
    aim(revolve([[0, 0], [2.3, 0], [2.3, 40], [0, 40]], 'y', { segments: 24 }), out(53.2), out(120)),
    aim(extrude(trace(box(-2.3, 2.3, -10, 10, 1.2), [-8, 8, -14, 14], 0.5), 'y', 0, 12, { chamferStart: 0.5, chamferEnd: 0.5 }), out(100), out(140)),
  ])
}
/** Coolant temperature sender G62 in the outlet on the head. */
export const g62 = () => aim(combine([
  revolve([[0, 4], [4, 4], [5, 5], [5, 20], [6.9, 20.5], [6.9, 32.5], [11, 32.6], [11, 35], [9, 37], [9, 44], [0, 44]], 'y', { segments: 36, finish: 0.4 }), moved(plug(13, 10, 16), 0, 43.5, 0),
]), water.sender[0], water.sender[1])
/** Vacuum pump for the brakes, driven by the exhaust camshaft. Its room lies a little off the middle of the shaft. */
const px = X.headRear + 0.05
export function vacuumBody(): BufferGeometry {
  return drill(extrude(withHoles(trace(blend(7, circle(-L.camZ, L.camY - 4, 29), ...vacuumScrews.map(([z, y]) => circle(z, y, 8))), [-120, 10, 300, 430]), vacuumScrews.map(([z, y]) => circleLoop(z, y, 3.3, 24))), 'x', px, px + 30, { chamferEnd: 2 }),
    moved(rod('x', 19, px - 5, px + 26, 0, 1, 56), 0, L.camY - 4, -L.camZ))
}
/** Rotor with its vane, drawn around the camshaft. */
export const vacuumRotor = () => combine([rod('x', 13, px + 1, px + 25, 0.6, 1, 48), extrude(trace(box(-14.6, 14.6, -2, 2, 0.5), [-24, 24, -8, 8], 0.5), 'x', px + 2, px + 24, { finish: 1 }), rod('x', 8, X.camChain + 6.5, px + 2, 0.5, 1, 32)])
export const vacuumBolts = () => set(vacuumScrews.map(([z, y]) => bolt({ thread: 6, length: 41, head: 8, headHeight: 5.5, flange: 13 }).applyMatrix4(new Matrix4().makeRotationZ(Math.PI / 2)).translate(px + 30.05, y, z)))
