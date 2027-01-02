import { BufferGeometry, Matrix4, Vector3 } from 'three'
import { bolt } from '../../../core/geometry/bolt'
import { bar, blend, circle, circleLoop, cut, grow, halfPlane, join, overlap, trace, withHoles, type Outline, type Point } from '../../../core/geometry/outline'
import { combine, drill, extrude, moved, revolve, rod, set, sweep, tube, weld } from '../../../core/geometry/solid'
import { ringHoles } from '../../../core/parts/belts'
import { rollerDisc, rollerLinks } from '../../../core/parts/chains'
import { gear } from '../../../core/parts/gears'
import { innerRotor, outerRotor, type RotorSize } from '../../../core/parts/rotors'
import { unit as U, unitChain as C } from './drives'
import { X } from './places'

/**
 * Balance shafts and oil pump in the sump. One chain from the crankshaft drives
 * both. Shaft places are [z, y].
 */
const face = [-110, 110, -210, 20] as const
const toPulley = new Matrix4().makeRotationZ(-Math.PI / 2)
const G = U.gear
const chain = X.balanceChain
export const rotors: RotorSize = { lobes: 6, pitch: 18, arc: 5.4, offset: 1.8, outer: 24, from: -188, to: -168 }
/** Radius of the bearings, wider than the weights, so that the shafts slide out to the front */
const bearing = 18.6
const weight = 17.6
/** Ends of the housing behind the pump, and its bearing walls */
const body = { from: -140, to: -18 }
const walls: [number, number][] = [[-140, -130], [-84, -74], [-30, -20]]
/** Screws that hold pump and housing together, and the legs at the bearing walls of the block */
const through: Point[] = [[-50, -111], [0, -91], [-10, -165], [58, -108]]
const coverScrews: Point[] = [0.4, 1.9, 3.3, 4.9].map((a) => [U.pump[0] + 30.5 * Math.sin(a), U.pump[1] + 30.5 * Math.cos(a)])
const legX = [-174.3, -88, 0]
/** The legs at the pulley end stand further out, so that their screws pass the oil pump */
const legsAt = (x: number): [number, number] => (x < -100 ? [-76, 77] : [-66, 66])

const front: Outline = blend(8, circle(...U.pump, 32), circle(...U.input, 17), bar(U.a, U.b, 15), bar(U.pump, U.input, 9), bar(U.input, U.a, 9), ...through.map(([z, y]) => circle(z, y, 7)))
const shafts = blend(8, circle(...U.a, bearing + 5), circle(...U.b, bearing + 5), circle(...U.input, 15), bar(U.input, U.a, 8), ...through.map(([z, y]) => circle(z, y, 7)), bar([58, -108], U.b, 5), bar([-10, -165], [0, -130], 5))

/** Front half: oil pump and the front bearings of the shafts. */
export function pumpHousing(): BufferGeometry {
  const holes = [circleLoop(...U.input, 9.03, 48), ...through.map(([z, y]) => circleLoop(z, y, 3.3, 28))]
  const plate = extrude(withHoles(trace(front, face), holes), 'x', -188.1, rotors.to, { finish: 1 })
  const floor = extrude(withHoles(trace(front, face), holes), 'x', rotors.to - 0.1, -160)
  const foot = legsAt(legX[0]!).map((z) => moved(rod('y', 8.4, -100, -36.07, 1, (_, n) => (Math.abs(n.y) > 0.8 ? 1 : 0), 40), legX[0]!, 0, z))
  const arms = legsAt(legX[0]!).map((z) => extrude(trace(bar([z, -96], z > 0 ? U.pump : U.input, 8.6), face), 'x', -186, -166, { chamferStart: 1, chamferEnd: 1 }))
  return drill(weld([plate, floor, ...foot, ...arms]),
    ...legsAt(legX[0]!).map((z) => moved(revolve([[0, -220], [6.9, -220], [6.9, -86], [4.3, -86], [4.3, 5], [0, 5]], 'y', { segments: 28, finish: 1 }), legX[0]!, 0, z)),
    moved(rod('x', rotors.outer + 0.06, -200, rotors.to, 0, 1, 72), 0, U.pump[1] + rotors.offset, U.pump[0]),
    moved(rod('x', 5.56, -172, -150, 0, 1, 32), 0, U.pump[1], U.pump[0]),
    ...coverScrews.map(([z, y]) => moved(rod('x', 2.55, -192, -181, 0, 1, 20), 0, y, z)),
    moved(rod('x', 9.03, -200, -150, 0, 1, 48), 0, U.input[1], U.input[0]),
    ...through.map(([z, y]) => moved(rod('x', 3.3, -200, -150, 0, 1, 28), 0, y, z)),
    // The oil comes in from the back on one side
    moved(rod('x', 6.5, -172, -150, 0, 1, 32), 0, U.pump[1], U.pump[0] + 15),
    // and leaves towards the block through a drilling above the pump
    moved(rod('x', 5, -172, -150, 0, 1, 28), 0, U.pump[1] + 14, U.pump[0]),
    ...[U.a, U.b].map(([z, y]) => moved(rod('x', 8.03, -172, -150, 0, 1, 40), 0, y, z)))
}
export function pumpCover(): BufferGeometry {
  const [z, y] = U.pump
  const screws = coverScrews.map(([a, b]) => circleLoop(a, b, 2.7, 24))
  const shape = blend(5, circle(z, y, 31), ...coverScrews.map(([a, b]) => circle(a, b, 6)))
  return extrude(withHoles(trace(shape, face), [circleLoop(z, y, 10.15, 48), ...screws]), 'x', -194, -188.13, { chamferStart: 0.8, finish: 1 })
}
export const pumpCoverBolts = () => set(coverScrews.map(([z, y]) => bolt({ thread: 5, length: 12, head: 7, headHeight: 4, flange: 9 }).applyMatrix4(toPulley).translate(-194.05, y, z)))
export const pumpOuterRotor = () => outerRotor(rotors)
/** Inner rotor on the shaft that carries the sprocket. */
export const pumpInnerRotor = () => combine([innerRotor(rotors, -206), tube('x', 7.01, 10, -206, -194.3, 0.4, 1, 48)])

/** Rear half with the weights of the balance shafts. */
export function balanceHousing(): BufferGeometry {
  const solids: BufferGeometry[] = []
  const holes = through.map(([z, y]) => circleLoop(z, y, 3.3, 28))
  for (const [a, b] of walls) solids.push(extrude(trace(shafts, face), 'x', a, b, { chamferStart: 0.8, chamferEnd: 0.8 }))
  // Trough around the weights, open on top
  const trough = overlap(cut(join(circle(...U.a, bearing + 4), circle(...U.b, bearing + 4)), join(circle(...U.a, bearing + 0.5), circle(...U.b, bearing + 0.5))), halfPlane(0, 1, -106))
  solids.push(extrude(trace(trough, face), 'x', body.from + 2, body.to - 4))
  // Walls around the gears, and the joint with the pump
  const gears = join(circle(...U.input, 32.6), circle(...U.a, 22.6), circle(...U.b, 22.6))
  solids.push(extrude(withHoles(trace(overlap(cut(grow(gears, 3), gears), halfPlane(0, 1, -100)), face), []), 'x', -159.95, body.from + 1))
  solids.push(...through.map(([z, y]) => moved(tube('x', 3.3, 6.6, -159.95, body.from + 1, 0, 1, 32), 0, y, z)))
  for (const x of legX.slice(1)) for (const z of legsAt(x)) {
    const s = Math.sign(z)
    const pad = x + (x === 0 ? -25 : 9)
    solids.push(moved(rod('y', 10, -102, -36.07, 1, (_, n) => (Math.abs(n.y) > 0.8 ? 1 : 0), 40), x, 0, z))
    solids.push(sweep([new Vector3(x, -96, z), new Vector3((x + pad) / 2, -98, s * 54), new Vector3(pad, -100, s * 36)], 8, 24))
  }
  return drill(weld(solids),
    ...[U.a, U.b].map(([z, y]) => moved(rod('x', bearing + 0.03, body.from - 4, body.to + 4, 0, 1, 64), 0, y, z)),
    moved(rod('x', 9.03, body.from - 4, -130.5, 0, 1, 48), 0, U.input[1], U.input[0]),
    ...holes.length ? through.map(([z, y]) => moved(rod('x', 3.3, -170, -132, 0, 1, 28), 0, y, z)) : [],
    ...legX.slice(1).flatMap((x) => legsAt(x).map((z) => moved(revolve([[0, -220], [8.2, -220], [8.2, -88], [4.3, -88], [4.3, 5], [0, 5]], 'y', { segments: 28, finish: 1 }), x, 0, z))))
}
export const housingBolts = () => set(through.map(([z, y]) => bolt({ thread: 6, length: 46, head: 8, headHeight: 5, flange: 12 }).applyMatrix4(toPulley).translate(-188.15, y, z)))
/** Long screws into the bearing walls of the block. */
export const unitBolts = () => set(legX.flatMap((x) => legsAt(x).map((z) => moved(bolt({ thread: 8, length: x < -100 ? 76 : 78, head: 9, headHeight: 7, flange: 13 }), x, x < -100 ? -86.05 : -88.05, z))))
/** Threads in the block for these screws, as [x, z]. */
export const unitThreads: Point[] = legX.flatMap((x) => legsAt(x).map((z): Point => [x, z]))

// ------------------------------------------------------------ shafts
/** Balance shaft with its weights hanging down at crank angle 0. It turns twice as fast as the crankshaft. */
export function balanceShaft(): BufferGeometry {
  const half = (from: number, to: number) => extrude(trace(blend(4, overlap(circle(0, 0, weight), halfPlane(0, 1, -2)), circle(0, 0, 9)), [-25, 25, -25, 25], 0.6), 'x', from, to, { chamferStart: 1, chamferEnd: 1, finish: 0.4 })
  return combine([
    rod('x', 8, -171, -19, 0.6, 1, 40),
    ...walls.map(([a, b]) => rod('x', bearing, a, b, 0.6, 1, 72)),
    half(-129, -85), half(-73, -31),
    gear(G.driven, G.module, G.from, G.to, []),
  ])
}
export const inputShaft = () => combine([
  revolve([[0, chain + 10], [3.05, chain + 9], [3.05, chain - 3.9], [7, chain - 3.9], [7, chain + 3.6], [9, chain + 3.6], [9, -131], [0, -131]], 'x', { segments: 48, finish: 1 }),
  gear(G.drive, G.module, G.from + 1, G.to - 1, [], 0.06),
])
const links = rollerLinks(C.pitch, 2.5, 2.6)
export const unitLinkInner = links.inner
export const unitLinkOuter = links.outer
export const crankChainSprocket = () => combine([rollerDisc(C.teeth.crank, C.pitch, 2.55, chain - 2, chain + 2, 24.03), tube('x', 24.03, 27, chain - 4.4, chain + 7, 0.5, 1, 64)])
export const pumpSprocket = () => combine([rollerDisc(C.teeth.pump, C.pitch, 2.55, chain - 2, chain + 2, 5.1, ringHoles(4, 15.5, 3.4)), tube('x', 5.1, 11, chain - 3.2, chain + 2.95, 0.4, 1, 48)])
export const pumpSprocketBolt = () => bolt({ thread: 6.5, length: 2.8, head: 10, headHeight: 5, flange: 17 }).applyMatrix4(toPulley).translate(chain - 3.25, 0, 0)
/** Sprocket with two curved springs inside that swallow the swings of the crankshaft. */
export function balanceSprocket(): BufferGeometry {
  const spring = [0, 1].map((k) => overlap(cut(circle(0, 0, 17), circle(0, 0, 13.6)), (z) => (k ? z : -z) + 3, (_, y) => Math.abs(y) - 13))
  return combine([
    rollerDisc(C.teeth.input, C.pitch, 2.55, chain - 2, chain + 2, 7.02),
    extrude(trace(cut(circle(0, 0, 18), circle(0, 0, 7.02), ...spring), [-20, 20, -20, 20], 0.5), 'x', chain - 3.9, chain - 1.9, { chamferStart: 0.6, finish: 0.7 }),
  ])
}
export const balanceSprocketBolt = () => bolt({ thread: 6, length: 12, head: 10, headHeight: 3.4, flange: 17 }).applyMatrix4(toPulley).translate(chain - 3.95, 0, 0)

/** Rail with its spring-loaded body that keeps the chain tight. */
export function unitRail(): BufferGeometry {
  const [cz, cy] = C.shoeCentre
  const r = C.shoe - 3.5
  const pivot: Point = [54, -28]
  const shoe = overlap(circle(cz, cy, r), (z, y) => Math.max(cy - 30 - y, y - cy - 30, z - 40))
  return extrude(withHoles(trace(blend(4, shoe, circle(...pivot, 7.5), bar(pivot, [36, -46], 5)), face), [circleLoop(...pivot, 4.1, 32)]), 'x', chain - 4, chain + 4, { chamferStart: 0.6, chamferEnd: 0.6 })
}
export const railPivot: Point = [54, -28]
export const unitRailPin = () => combine([bolt({ thread: 8, length: 22, head: 11, headHeight: 5.5, flange: 16 }).applyMatrix4(toPulley).translate(chain - 4.1, railPivot[1], railPivot[0]), moved(tube('x', 4.1, 7, chain + 4.1, X.blockFront - 10.05, 0.3, 1, 32), 0, railPivot[1], railPivot[0])])

/** Suction pipe behind the pump, down to the lowest place of the sump. */
export function pickup(): BufferGeometry {
  const [z, y] = U.pump
  const path = [[-157, 0, 15], [-149, -2, 15], [-142, -10, 14], [-138, -18, 12], [-136, -22, 11]].map(([x, dy, dz]) => new Vector3(x, y + dy!, z + dz!))
  const at = path[4]!
  return combine([
    extrude(trace(cut(blend(4, circle(z + 15, y, 10), circle(z + 15, y + 13, 5), circle(z + 15, y - 13, 5)), circle(z + 15, y, 6.5)), face), 'x', -159.95, -156.5, { chamferEnd: 0.6 }),
    drill(sweep(path, 7.8, 24), sweep([path[0]!.clone().setX(-162), ...path, at.clone().add(new Vector3(1, -5, -1))], 6.2, 24)),
    revolve([[5, 0], [8, 0], [20, -7], [20, -11], [18.6, -11], [18.6, -7.8], [5, -1.4]], 'y', { segments: 48 }).translate(at.x, at.y + 1, at.z),
    extrude(withHoles([{ outer: circleLoop(0, 0, 18.5, 48), holes: [] }], [...ringHoles(8, 12.5, 2.4), ...ringHoles(4, 5.5, 2)]), 'y', -10.8, -9.6, { finish: 1 }).translate(at.x, at.y + 1, at.z),
  ])
}
