import { BufferGeometry, Matrix4 } from 'three'
import { bolt } from '../../../core/geometry/bolt'
import { bar, blend, box, circle, circleLoop, cut, join, overlap, polygon, trace, withHoles, type Outline, type Point } from '../../../core/geometry/outline'
import { combine, drill, extrude, moved, revolve, rod, tube } from '../../../core/geometry/solid'
import { dim } from '../facts'
import { top } from './layout'
import { timing as T } from './timingLayout'

const X = top.chainX

// ------------------------------------------------------------ chain

/** Toothed plate: its two legs reach inwards (-y) between the sprocket teeth. z runs along the chain. */
const plate: Outline = blend(
  1.2,
  bar([-4, 0.4], [4, 0.4], 3.05),
  polygon([[-7.05, 0.5], [-2.35, 0.5], [-3.5, -3.7], [-4.9, -3.7]], 0.15),
  polygon([[7.05, 0.5], [2.35, 0.5], [3.5, -3.7], [4.9, -3.7]], 0.15),
)
const guide: Outline = bar([-4, 0.2], [4, 0.2], 3.25)
const plates = (shape: Outline, at: readonly number[], thickness: number) => {
  // The pins fill their holes, so the holes are left out of this very small part
  const regions = trace(shape, [-10, 10, -7, 7], 0.3, 0.06)
  return at.map((w) => extrude(regions, 'x', w - thickness / 2, w + thickness / 2, { finish: 0.6 }))
}
/** Every second link is an inner link, the others carry the pins and the outer plates. */
export const buildInnerLink = (): BufferGeometry => combine(plates(plate, [-3.7, 0, 3.7], 1.6))
export const buildOuterLink = (): BufferGeometry =>
  combine([
    ...plates(plate, [-1.85, 1.85], 1.6),
    ...plates(guide, [-6, 6], 1.3),
    ...[-4, 4].map((z) => moved(rod('x', 1.4, -7.3, 7.3, 0.3, 1, 14), 0, 0, z)),
  ])

// ------------------------------------------------------------ sprockets

/** Toothed ring with a tooth pointing up. */
function teethOutline(teeth: number, radius: number): Point[] {
  const out: Point[] = []
  for (let i = 0; i < teeth; i++) {
    const a = (i / teeth) * Math.PI * 2
    // Half width of the tooth at three heights, seen from the pitch circle
    for (const [half, height] of [[3.1, -4.7], [2.05, -4.1], [1.75, -2.2], [1.05, -0.75], [-1.05, -0.75], [-1.75, -2.2], [-2.05, -4.1], [-3.1, -4.7]] as const) {
      const r = radius + height
      const t = a - half / r
      out.push([r * Math.sin(t), r * Math.cos(t)])
    }
  }
  return out
}
const flat = 0.35

function toothedDisc(teeth: number, radius: number, from: number, to: number, holes: Point[][]): BufferGeometry {
  const loop = teethOutline(teeth, radius)
  return extrude(withHoles([{ outer: loop.reverse(), holes: [] }], holes), 'x', from, to, { finish: (_, n) => (Math.abs(n.x) > 0.8 ? 1 : flat) })
}

/** Roller chain sprocket: round seats between the teeth. */
export function rollerDisc(teeth: number, pitch: number, roller: number, from: number, to: number, hole: number, more: Point[][] = []): BufferGeometry {
  const r = pitch / (2 * Math.sin(Math.PI / teeth))
  const seats = Array.from({ length: teeth }, (_, i) => {
    const a = ((i + 0.5) / teeth) * Math.PI * 2
    return bar([r * Math.sin(a), r * Math.cos(a)], [(r + 5) * Math.sin(a), (r + 5) * Math.cos(a)], roller)
  })
  const shape = cut(circle(0, 0, r + pitch * 0.3), ...seats)
  return extrude(withHoles(trace(shape, [-90, 90, -90, 90], 0.5, 0.02), [circleLoop(0, 0, hole, 64), ...more]), 'x', from, to, { chamferStart: 0.4, chamferEnd: 0.4, finish: (_, n) => (Math.abs(n.x) > 0.8 ? 1 : flat) })
}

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

// ------------------------------------------------------------ vane adjuster

/** Angle of each vane in degrees from the top, and half its width. One is wide, as on the real part. */
const vanes: [number, number][] = [[0, 9], [91, 9.5], [184, 25], [281, 10]]
const travel = 20
const spot = (a: number, r: number): Point => [r * Math.sin((a * Math.PI) / 180), r * Math.cos((a * Math.PI) / 180)]
/** Sector between two radii, edges along the radius. */
const sector = (from: number, to: number, outer: number): Outline => {
  const points: Point[] = [[0, 0]]
  for (let i = 0; i <= 10; i++) points.push(spot(from + ((to - from) * i) / 10, outer * 1.3))
  return overlap(polygon(points), circle(0, 0, outer))
}

export function buildAdjusterHousing(): BufferGeometry {
  const A = T.adjuster
  const bounds = [-60, 60, -60, 60] as const
  const rooms = vanes.map(([a, w]) => sector(a - w - 0.6, a + w + travel + 0.6, A.vane + 0.05))
  const lobes = cut(circle(0, 0, A.outer), circle(0, 0, A.hub + 0.05), ...rooms)
  // Screws that hold the cover, one through each block between the chambers
  const screws = vanes.map(([a, w], i) => {
    const next = vanes[(i + 1) % vanes.length]!
    const end = next[0] + (i === vanes.length - 1 ? 360 : 0) - next[1]
    return circleLoop(...spot((a + w + travel + end) / 2, 29.5), 2.4, 20)
  })
  const back = toothedDisc(T.camTeeth, T.camRadius, X - T.toothHalf, X + T.toothHalf, [circleLoop(0, 0, 13.55, 64), ...screws])
  const ring = extrude(withHoles(trace(lobes, bounds, 0.6, 0.008), screws), 'x', A.front + 0.02, A.rear, { finish: 1 })
  return combine([back, ring])
}

export function buildAdjusterCover(): BufferGeometry {
  const A = T.adjuster
  const plate = tube('x', 13, A.outer, A.cover, A.front, 1, 1, 96)
  const heads = vanes.map(([a, w], i) => {
    const next = vanes[(i + 1) % vanes.length]!
    const end = next[0] + (i === vanes.length - 1 ? 360 : 0) - next[1]
    const [z, y] = spot((a + w + travel + end) / 2, 29.5)
    return moved(revolve([[0, -3.5], [3.6, -3.5], [4.2, -2.9], [4.2, 0.2], [0, 0.2]], 'x', { segments: 28, finish: 0.3 }), A.cover, y, z)
  })
  return combine([plate, ...heads])
}

export function buildAdjusterRotor(): BufferGeometry {
  const A = T.adjuster
  const tip: Outline = join(...vanes.map(([a, w]) => overlap(sector(a - w, a + w, A.vane), (z, y) => 12 - Math.hypot(z, y))))
  const shape = join(circle(0, 0, A.hub), tip)
  const body = extrude(withHoles(trace(shape, [-60, 60, -60, 60], 0.6, 0.008), [circleLoop(0, 0, 5.3, 48)]), 'x', A.front + 0.1, A.rear - 0.06, { finish: 1 })
  // Sleeve that reaches the camshaft, and the recess for the bolt head
  const sleeve = tube('x', 5.3, 13.5, A.rear - 1, -204.95, 0.4, 1, 64)
  return combine([body, sleeve])
}

export function buildAdjusterBolt(): BufferGeometry {
  const one = bolt({ thread: 10, length: 56, head: 14, headHeight: 9, flange: 23 })
  return one.applyMatrix4(new Matrix4().makeRotationZ(-Math.PI / 2)).translate(T.adjuster.front + 0.08, 0, 0)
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
  return combine([T.pivot, ...T.guidePins].map(([z, y]) => moved(pin, 0, y, z)))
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
  return { body: drill(body, bore), piston, bolts: combine(T.tensioner.bolts.map(([z, v]) => moved(one, -219.02, v, z))) }
}
