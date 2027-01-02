import { BufferGeometry, Matrix4 } from 'three'
import { bolt } from '../geometry/bolt'
import { bar, blend, circle, circleLoop, cut, join, overlap, polygon, trace, withHoles, type Outline, type Point } from '../geometry/outline'
import { combine, extrude, moved, revolve, rod, tube } from '../geometry/solid'

// ------------------------------------------------------------ toothed chain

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
export const toothedInnerLink = (): BufferGeometry => combine(plates(plate, [-3.7, 0, 3.7], 1.6))
export const toothedOuterLink = (): BufferGeometry =>
  combine([
    ...plates(plate, [-1.85, 1.85], 1.6),
    ...plates(guide, [-6, 6], 1.3),
    ...[-4, 4].map((z) => moved(rod('x', 1.4, -7.3, 7.3, 0.3, 1, 14), 0, 0, z)),
  ])

/** Links of a toothed chain of another pitch, and narrower. */
export function toothedLinks(pitch: number) {
  const k = pitch / 8
  const small = (shape: Outline): Outline => (u, v) => shape(u / k, v / k) * k
  const set = (shape: Outline, at: readonly number[], thickness: number) => at.map((w) => extrude(trace(small(shape), [-10, 10, -7, 7], 0.25, 0.05), 'x', w - thickness / 2, w + thickness / 2, { finish: 0.6 }))
  return {
    inner: () => combine(set(plate, [-2.7, 0, 2.7], 1.2)),
    outer: () => combine([...set(plate, [-1.35, 1.35], 1.2), ...set(guide, [-4.1, 4.1], 1), ...[-4, 4].map((z) => moved(rod('x', 1.4 * k, -4.9, 4.9, 0.2, 1, 12), 0, 0, z * k))]),
  }
}

// ------------------------------------------------------------ roller chain

/** Roller chain links. */
/** Links of a roller chain of any pitch: an inner link with its two rollers, and an outer link with its pins. */
export function rollerLinks(pitch: number, roller: number, half: number, more = { roller: 14, plate: 0.05 }) {
  const h = pitch / 2
  const plate = (r: number) => trace(bar([-h, 0], [h, 0], r), [-pitch - 2, pitch + 2, -7, 7], 0.3, more.plate)
  return {
    inner: () => combine([
      ...[-half, half].map((w) => extrude(plate(pitch * 0.4), 'x', w - 0.45, w + 0.45, { finish: 0.6 })),
      ...[-h, h].map((z) => moved(rod('x', roller, 0.35 - half + 0.1, half - 0.45, 0, 1, more.roller), 0, 0, z)),
    ]),
    outer: () => combine([
      ...[-half - 0.95, half + 0.95].map((w) => extrude(plate(pitch * 0.4), 'x', w - 0.45, w + 0.45, { finish: 0.6 })),
      ...[-h, h].map((z) => moved(rod('x', roller * 0.6, -half - 1.7, half + 1.7, 0.2, 1, 12), 0, 0, z)),
    ]),
  }
}
export const rollerInnerLink = (): BufferGeometry => {
  const plate = trace(bar([-4, 0], [4, 0], 3.3), [-10, 10, -7, 7], 0.3, 0.05)
  return combine([
    ...[-2.95, 2.95].map((w) => extrude(plate, 'x', w - 0.45, w + 0.45, { finish: 0.6 })),
    ...[-4, 4].map((z) => moved(rod('x', 2.5, -2.55, 2.55, 0, 1, 14), 0, 0, z)),
  ])
}
export const rollerOuterLink = (): BufferGeometry => {
  const plate = trace(bar([-4, 0], [4, 0], 3.2), [-10, 10, -7, 7], 0.3, 0.05)
  return combine([
    ...[-3.95, 3.95].map((w) => extrude(plate, 'x', w - 0.45, w + 0.45, { finish: 0.6 })),
    ...[-4, 4].map((z) => moved(rod('x', 1.5, -4.7, 4.7, 0.2, 1, 12), 0, 0, z)),
  ])
}

// ------------------------------------------------------------ sprockets

/** Toothed ring with a tooth pointing up. */
function teethOutline(teeth: number, radius: number, k = 1): Point[] {
  const out: Point[] = []
  for (let i = 0; i < teeth; i++) {
    const a = (i / teeth) * Math.PI * 2
    // Half width of the tooth at three heights, seen from the pitch circle
    for (const [half, height] of [[3.1, -4.7], [2.05, -4.1], [1.75, -2.2], [1.05, -0.75], [-1.05, -0.75], [-1.75, -2.2], [-2.05, -4.1], [-3.1, -4.7]] as const) {
      const r = radius + height * k
      const t = a - (half * k) / r
      out.push([r * Math.sin(t), r * Math.cos(t)])
    }
  }
  return out
}
const flat = 0.35

/** Sprocket for a toothed chain. */
export function toothedDisc(teeth: number, radius: number, from: number, to: number, holes: Point[][], pitch = 8): BufferGeometry {
  const loop = teethOutline(teeth, radius, pitch / 8)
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

// ------------------------------------------------------------ vane adjuster

/** Angle of each vane in degrees from the top, and half its width. One is wide, as on the real part. */
const vanes: [number, number][] = [[0, 9], [91, 9.5], [184, 25], [281, 10]]
const spot = (a: number, r: number): Point => [r * Math.sin((a * Math.PI) / 180), r * Math.cos((a * Math.PI) / 180)]
/** Sector between two radii, edges along the radius. */
const sector = (from: number, to: number, outer: number): Outline => {
  const points: Point[] = [[0, 0]]
  for (let i = 0; i <= 10; i++) points.push(spot(from + ((to - from) * i) / 10, outer * 1.3))
  return overlap(polygon(points), circle(0, 0, outer))
}

export interface AdjusterSize {
  teeth: number
  radius: number
  /** Middle of the timing chain */
  chainX: number
  /** Rear and front of the ring, and front of its cover */
  rear: number
  front: number
  cover: number
  hub: number
  vane: number
  outer: number
  /** End of the camshaft that the rotor sits against */
  face: number
  /** How far the rotor can turn, in degrees. Negative for the other direction */
  travel?: number
  /** Another kind of sprocket than one for a toothed chain, with holes for the screws */
  sprocket?: (holes: Point[][]) => BufferGeometry
}
/** Cam adjuster that turns the inlet camshaft against its sprocket with oil pressure. The sprocket is behind the ring. */
export function adjuster({ teeth, radius, chainX, sprocket, travel = 20, ...A }: AdjusterSize) {
  function housing(): BufferGeometry {
    const bounds = [-60, 60, -60, 60] as const
    const rooms = vanes.map(([a, w]) => sector(a - w - 0.6 + Math.min(0, travel), a + w + 0.6 + Math.max(0, travel), A.vane + 0.05))
    const lobes = cut(circle(0, 0, A.outer), circle(0, 0, A.hub + 0.05), ...rooms)
    // Screws that hold the cover, one through each block between the chambers
    const screws = vanes.map(([a, w], i) => {
      const next = vanes[(i + 1) % vanes.length]!
      const end = next[0] + (i === vanes.length - 1 ? 360 : 0) - next[1]
      return circleLoop(...spot((a + w + travel + end) / 2, (A.hub + A.vane) / 2 + 1), 2.4, 20)
    })
    const holes = [circleLoop(0, 0, 13.55, 64), ...screws]
    const back = sprocket ? sprocket(holes) : toothedDisc(teeth, radius, chainX - 5, chainX + 5, holes)
    const ring = extrude(withHoles(trace(lobes, bounds, 0.6, 0.008), screws), 'x', A.front + 0.02, A.rear, { finish: 1 })
    return combine([back, ring])
  }

  function cover(): BufferGeometry {
    const plate = tube('x', 13, A.outer, A.cover, A.front, 1, 1, 96)
    const heads = vanes.map(([a, w], i) => {
      const next = vanes[(i + 1) % vanes.length]!
      const end = next[0] + (i === vanes.length - 1 ? 360 : 0) - next[1]
      const [z, y] = spot((a + w + travel + end) / 2, (A.hub + A.vane) / 2 + 1)
      return moved(revolve([[0, -3.5], [3.6, -3.5], [4.2, -2.9], [4.2, 0.2], [0, 0.2]], 'x', { segments: 28, finish: 0.3 }), A.cover, y, z)
    })
    return combine([plate, ...heads])
  }

  function rotor(): BufferGeometry {
    const tip: Outline = join(...vanes.map(([a, w]) => overlap(sector(a - w, a + w, A.vane), (z, y) => 12 - Math.hypot(z, y))))
    const shape = join(circle(0, 0, A.hub), tip)
    const body = extrude(withHoles(trace(shape, [-60, 60, -60, 60], 0.6, 0.008), [circleLoop(0, 0, 5.3, 48)]), 'x', A.front + 0.1, A.rear - 0.06, { finish: 1 })
    // Sleeve that reaches the camshaft, and the recess for the bolt head
    const sleeve = tube('x', 5.3, 13.5, A.rear - 1, A.face, 0.4, 1, 64)
    return combine([body, sleeve])
  }

  function bolt10(): BufferGeometry {
    const one = bolt({ thread: 10, length: 56, head: 14, headHeight: 9, flange: 23 })
    return one.applyMatrix4(new Matrix4().makeRotationZ(-Math.PI / 2)).translate(A.front + 0.08, 0, 0)
  }
  return { housing, cover, rotor, bolt: bolt10 }
}
