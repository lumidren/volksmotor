import { BufferGeometry, Matrix4 } from 'three'
import { bolt } from '../../../core/geometry/bolt'
import { bar, blend, box, circle, circleLoop, cut, join, overlap, trace, withHoles, type Outline } from '../../../core/geometry/outline'
import { combine, set, drill, extrude, moved, revolve, rod, tube } from '../../../core/geometry/solid'
import { adjuster, rollerDisc, toothedDisc } from '../../../core/parts/chains'
import { dim } from '../facts'
import { top } from './layout'
import { timing as T } from './timingLayout'

const X = top.chainX

// ------------------------------------------------------------ chain and sprockets

export { toothedInnerLink as buildInnerLink, toothedOuterLink as buildOuterLink } from '../../../core/parts/chains'
export const { housing: buildAdjusterHousing, cover: buildAdjusterCover, rotor: buildAdjusterRotor, bolt: buildAdjusterBolt } = adjuster({
  teeth: T.camTeeth, radius: T.camRadius, chainX: X, ...T.adjuster, face: -204.95,
})

/** Oil pump drive on the crankshaft. Its chain and pump follow the same numbers. */
export const pumpDrive = { teeth: dim('pump-drive-teeth'), pitch: dim('pump-chain-pitch'), roller: 2.55 }

/** Double sprocket: oil pump chain behind, timing chain in front. */
export function buildCrankSprocket(): BufferGeometry {
  const bore = 14.53
  const roller = pumpDrive
  return combine([
    toothedDisc(T.crankTeeth, T.crankRadius, X - T.toothHalf, X + T.toothHalf, [circleLoop(0, 0, bore, 64)]),
    rollerDisc(roller.teeth, roller.pitch, roller.roller, top.pumpChainX - 2.2, top.pumpChainX + 2.2, bore),
    tube('x', bore, 17.3, -219, -187.5, 0.6, 1, 64),
  ])
}

export function buildExhaustSprocket(): BufferGeometry {
  const ring = Array.from({ length: 8 }, (_, i) => circleLoop(28.5 * Math.sin((i * Math.PI) / 4), 28.5 * Math.cos((i * Math.PI) / 4), i % 2 ? 5 : 3.4, 32))
  const disc = toothedDisc(T.camTeeth, T.camRadius, X - T.toothHalf, X + T.toothHalf, [circleLoop(0, 0, 5.3, 40), ...ring])
  return combine([disc, tube('x', 5.3, 16, -219, -205, 0.6, 1, 56)])
}

export function buildExhaustSprocketBolt(): BufferGeometry {
  const one = bolt({ thread: 10, length: 34, head: 14, headHeight: 9, flange: 24 })
  return one.applyMatrix4(new Matrix4().makeRotationZ(-Math.PI / 2)).translate(-219.02, 0, 0)
}

// ------------------------------------------------------------ rails

function rail(side: 0 | 1, from: number, to: number, depth: number, holes: readonly (readonly [number, number])[]): BufferGeometry {
  // The run on the exhaust side is 0, the one on the intake side 1
  const [cz, cy] = T.path.railCentres[side]
  const R = T.path.railRadius
  const s = side === 0 ? 1 : -1
  const bounds = [-130, 130, 20, 320] as const
  const surface = R - T.back - 0.08
  const at = (y: number) => cz - s * Math.sqrt(surface ** 2 - (y - cy) ** 2)
  const level: Outline = (_, y) => Math.max(from - y, y - to)
  const band = (near: number, far: number): Outline => (z, y) => {
    const r = Math.hypot(z - cz, y - cy)
    return Math.max(r - (surface - near), surface - far - r)
  }
  const pads = holes.map(([z, y]) => bar([z, y], [at(y) + s * 5, y], 7.5))
  const keep: Outline = (z, y) => Math.hypot(z - cz, y - cy) - (surface - 2)
  // Sliding face for the chain, a spine along the back and cross ribs between them
  const shoe = overlap(band(0, 4.2), level)
  const spine = overlap(band(depth - 3.4, depth), level)
  const ribs = Array.from({ length: 12 }, (_, i) => {
    const y = from + 3 + ((to - from - 6) * i) / 11
    return bar([at(y), y], [at(y) + s * depth * 0.96, y + (i % 2 ? 9 : -9)], 1.4)
  })
  const open = holes.map(([z, y]) => circle(z, y, 5))
  const lattice = overlap(join(...ribs), band(1, depth - 0.5), level)
  const web = overlap(blend(4, overlap(band(1, depth - 0.5), level), ...pads), keep)
  const loops = holes.map(([z, y]) => circleLoop(z, y, 4.05, 36))
  return combine([
    extrude(trace(shoe, bounds), 'x', X - 8.4, X + 8.4, { chamferStart: 0.8, chamferEnd: 0.8 }),
    extrude(withHoles(trace(web, bounds), loops), 'x', X - 1.8, X + 1.8),
    extrude(trace(cut(join(overlap(spine, keep), lattice), ...open), bounds), 'x', X - 6.5, X + 6.5, { chamferStart: 0.5, chamferEnd: 0.5 }),
    ...holes.map(([z, y]) => moved(tube('x', 4.05, 6.6, X - 6.5, X + 9, 0.5, 0, 40), 0, y, z)),
  ])
}
export const railDepth = 15
/** Rail that the tensioner pushes against the slack run. It turns on its upper end. */
export const buildTensionRail = () => rail(1, 50, 274, railDepth, [T.pivot])
export const buildGuideRail = () => rail(0, 62, 262, 12, T.guidePins)

/** Shouldered pins that carry the rails. */
export function buildRailPins(): BufferGeometry {
  const pin = revolve([[0, -220.5], [4.3, -220.5], [4.9, -219.9], [4.9, X - 6.7], [4, X - 6.7], [4, -202.3], [6.2, -202.3], [6.2, -194.03], [3.3, -194.03], [3.3, -184], [0, -184]], 'x', { segments: 32, finish: 1 })
  return set([T.pivot, ...T.guidePins].map(([z, y]) => moved(pin, 0, y, z)))
}

// ------------------------------------------------------------ tensioner

/** Where the piston meets the back of the rail. */
const railBack = () => {
  const [cz, cy] = T.path.railCentres[1]
  const r = T.path.railRadius - T.back - 0.08 - railDepth
  return cz + Math.sqrt(r * r - (T.tensioner.y - cy) ** 2)
}
export function buildTensioner(): { body: BufferGeometry; piston: BufferGeometry; bolts: BufferGeometry } {
  const y = T.tensioner.y
  const reach = railBack() - 0.6
  const mouth = reach - 9
  const shape = blend(5, box(mouth - 32, mouth, y - 11, y + 11, 3), ...T.tensioner.bolts.map(([z, v]) => circle(z, v, 8)))
  const body = extrude(withHoles(trace(shape, [-130, 20, 20, 140]), T.tensioner.bolts.map(([z, v]) => circleLoop(z, v, 3.3, 28))), 'x', -219, -194.03, {
    chamferStart: 1.2, finish: (p, n) => (Math.abs(n.x) > 0.8 && p.x > -195 ? 1 : 0),
  })
  const bore = moved(rod('z', 6.55, mouth - 28, mouth + 2, 0, 1, 40), X + 0.5, y, 0)
  const piston = moved(
    revolve([[0, reach - 24], [4, reach - 24], [4, reach - 35], [5, reach - 35], [6.5, reach - 34], [6.5, reach - 1], [5.5, reach], [0, reach]], 'z', { segments: 40, finish: 1 }),
    X + 0.5, y, 0,
  )
  const one = bolt({ thread: 6, length: 34, head: 8, headHeight: 5.5, flange: 13 }).applyMatrix4(new Matrix4().makeRotationZ(-Math.PI / 2))
  return { body: drill(body, bore), piston, bolts: set(T.tensioner.bolts.map(([z, v]) => moved(one, -219.02, v, z))) }
}
