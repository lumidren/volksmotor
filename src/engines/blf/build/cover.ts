import { BufferGeometry, Matrix4, Vector3 } from 'three'
import { bolt } from '../../../core/geometry/bolt'
import { bar, blend, box, circle, circleLoop, cut, grow, halfPlane, join, overlap, polygon, trace, withHoles, type Outline, type Point } from '../../../core/geometry/outline'
import { aim, type Spot } from '../../../core/geometry/pipe'
import { combine, set, drill, extrude, moved, revolve, rod, tube } from '../../../core/geometry/solid'
import { dim } from '../facts'
import { coverEars, top } from './layout'
import { belt, coverFront } from './outerLayout'

const face = [-150, 180, -90, 460] as const
const joint = -dim('block-skirt-depth')
const back = top.front - 0.45
const wall = 4.5

/** Edge of the timing case, as it lies against block, head and camshaft housing. */
const open: Outline = blend(
    10,
    circle(-top.camZ, top.camY - 2, 61),
    circle(top.camZ, top.camY - 2, 61),
    // Room for the chain where it runs straight from one sprocket to the other
    box(-top.camZ, top.camZ, top.camY - 20, top.camY + 57, 4),
    polygon([[-94, 322], [-94, 236], [-62, 200], [-46.8, 184], [-46.8, 114], [-52, 100], [-82, 75], [-87, 46], [-88, joint - 40], [88, joint - 40], [86, 40], [72, 110], [72, 222], [74.5, 240], [74.5, 322]], 4),
)
const edge: Outline = overlap(open, halfPlane(0, -1, -joint))
/** Screws around the edge. The first four go into the camshaft housing, the rest into the block. */
export const coverScrews: Point[] = [...coverEars, [86, 196], [88, 132], [101, 30], [101, -30], [-101, 30], [-101, -30]]

/** Oil filter housing, leaning out on the exhaust side. */
export const filter = { base: [-228, 205, 123] as Spot, towards: [-228, 297, 162] as Spot, length: 96 }
const inFilter = (g: BufferGeometry) => aim(g, filter.base, filter.towards)

export function buildCover(): BufferGeometry {
  const screwEars = coverScrews.map(([z, y]) => circle(z, y, 8.5))
  const outline = blend(6, edge, ...screwEars)
  const clipped = overlap(outline, halfPlane(0, -1, -joint - 0.02))
  const holes = coverScrews.map(([z, y]) => circleLoop(z, y, 3.4, 32))
  const room = grow(open, -wall)
  const skin = overlap(edge, clipped)
  const crankHole = circleLoop(0, 0, 25.05, 72)
  const flat = (p: Vector3, n: Vector3) => (n.x > 0.8 && p.x > back - 1 ? 1 : 0)
  const solids = [
    // Flange, side wall and front
    extrude(withHoles(trace(cut(clipped, grow(room, -0.3)), face), holes), 'x', back - 9, back, { chamferStart: 1, finish: flat }),
    extrude(trace(cut(skin, room), face), 'x', coverFront + 2, back - 4),
    extrude(withHoles(trace(skin, face), [crankHole]), 'x', coverFront, coverFront + 4.5, { chamferStart: 1.5 }),
    // Seat of the crank seal
    tube('x', 25.05, 32, coverFront - 2, coverFront + 12, 1, (_, n) => (Math.abs(n.x) < 0.5 ? 1 : 0), 72),
  ]
  // Ribs across the front
  const ribs = join(...[[-70, 40], [70, 40], [-44, 300], [44, 300], [0, 330], [-60, -48], [60, -48]].map(([z, y]): Outline => {
    const r = Math.hypot(z!, y!)
    return bar([(z! / r) * 33, (y! / r) * 33], [z!, y!], 2.2)
  }))
  solids.push(extrude(trace(overlap(join(ribs, cut(circle(-top.camZ, top.camY, 51), circle(-top.camZ, top.camY, 47))), grow(edge, -5)), face), 'x', coverFront - 3, coverFront + 1, { chamferStart: 1 }))
  // Neck for the oil filler cap
  const neck = moved(tube('y', 15, 19.5, 396, 424, 0.8, (_, n) => (n.y > 0.8 ? 1 : 0), 48), -229, 0, -52)
  solids.push(neck)
  // Filter housing and the webs that carry it
  const length = filter.length
  const pot = inFilter(revolve([[0, -2], [33, -2], [35.5, 1], [35.5, length - 14], [38.5, length - 10], [38.5, length], [31, length], [31, 4], [8, 4], [8, 16], [5, 16], [5, 4], [0, 4]], 'y', { segments: 64, finish: (_, n) => (n.y > 0.8 ? 1 : 0) }))
  const webShape = polygon([[76, 168], [108, 196], [122, 244], [96, 262], [78, 250]], 4)
  const webs = extrude(trace(webShape, face), 'x', -246, -210, { chamferStart: 3, chamferEnd: 3 })
  const filterRoom = inFilter(rod('y', 31, 4.1, length + 30, 0, 1, 64))
  const caseRoom = extrude(trace(room, face), 'x', coverFront + 4.5, back + 5)
  solids.push(pot, drill(webs, filterRoom, caseRoom))
  // Boss for the belt tensioner
  solids.push(moved(rod('x', 11, coverFront + 1, coverFront + 22, 1, 0, 40), 0, 196, 8))
  const arm = moved(rod('x', 4.55, coverFront - 6, coverFront + 19, 0, 1, 28), 0, 196, 8)
  const filler = moved(rod('y', 15, 380, 440, 0, 1, 48), -229, 0, -52)
  return combine(solids.map((g) => drill(g, filler, arm)))
}

/** Rubber and steel gasket between cover and engine. */
export function buildCoverGasket(): BufferGeometry {
  const shape = overlap(blend(6, edge, ...coverScrews.map(([z, y]) => circle(z, y, 7.5))), halfPlane(0, -1, -joint - 0.1))
  const holes = coverScrews.map(([z, y]) => circleLoop(z, y, 3.6, 28))
  return extrude(withHoles(trace(cut(shape, grow(open, -4.9)), face), holes), 'x', back + 0.04, top.front - 0.04, { finish: 0.2 })
}
export function buildCoverBolts(): BufferGeometry {
  const one = bolt({ thread: 6, length: 20, head: 8, headHeight: 5.5, flange: 13 }).applyMatrix4(new Matrix4().makeRotationZ(-Math.PI / 2))
  return set(coverScrews.map(([z, y]) => moved(one, back - 9.05, y, z)))
}
export function buildFillerCap(): BufferGeometry {
  return moved(
    combine([
      revolve([[0, 424.1], [14.6, 410], [14.8, 424.1], [24, 424.1], [25, 425], [25, 433], [23, 435], [0, 435]].slice(0) as Point[], 'y', { segments: 48 }),
      extrude(trace(box(-20, 20, -4, 4, 2), [-25, 25, -10, 10], 0.6), 'y', 434, 442, { chamferEnd: 1 }),
    ]),
    -229, 0, -52,
  )
}
export function buildOilFilter(): BufferGeometry {
  // Pleated paper between two end plates
  const pleats = 42
  const loop = Array.from({ length: pleats * 2 }, (_, i): Point => {
    const r = i % 2 ? 27.5 : 15
    const a = (i / (pleats * 2)) * Math.PI * 2
    return [r * Math.sin(a), r * Math.cos(a)]
  })
  return inFilter(combine([
    extrude([{ outer: loop, holes: [circleLoop(0, 0, 11, 40)] }], 'y', 19.9, 82.1),
    tube('y', 9, 28.5, 17, 20, 0.5, 0.5, 48),
    tube('y', 9, 28.5, 82, 85, 0.5, 0.5, 48),
  ]))
}
export function buildFilterCap(): BufferGeometry {
  const length = filter.length
  return inFilter(combine([
    revolve([[0, length - 3], [24, length - 3], [24, length - 9], [30.8, length - 9], [30.8, length + 0.1], [39, length + 0.1], [40, length + 1], [40, length + 14], [36, length + 20], [20, length + 26], [0, length + 26]], 'y', { segments: 64 }),
    extrude([{ outer: circleLoop(0, 0, 16, 6), holes: [] }], 'y', length + 25, length + 36, { chamferEnd: 1.4 }),
    ...Array.from({ length: 16 }, (_, i) => {
      const a = (i / 16) * Math.PI * 2
      return moved(rod('y', 2, length + 2, length + 15, 0.6, 0, 12), 39.6 * Math.sin(a), 0, 39.6 * Math.cos(a))
    }),
  ]))
}

// ------------------------------------------------------------ crank pulley

export const buildCrankBush = (): BufferGeometry => revolve([[8.4, coverFront - 1.9], [17, coverFront - 1.9], [17, -219.05], [14.6, -219.05], [14.6, -221.6], [8.4, -221.6]], 'x', { segments: 64, finish: 1 })
export const buildCrankSeal = (): BufferGeometry =>
  revolve([[17.05, coverFront + 2], [18.5, coverFront - 1], [25, coverFront - 1], [25, coverFront + 8], [20, coverFront + 8], [17.05, coverFront + 5]], 'x', { segments: 64 })

/** Grooved rim for a ribbed belt. */
export function grooves(radius: number, from: number, to: number, count = 6): Point[] {
  const edgeWidth = 1.6
  const pitch = (to - from - 2 * edgeWidth) / count
  const out: Point[] = [[radius + 2, from], [radius + 2, from + edgeWidth * 0.6], [radius, from + edgeWidth]]
  for (let i = 0; i < count; i++) {
    const a = from + edgeWidth + i * pitch
    out.push([radius, a + pitch * 0.12], [radius - 2.4, a + pitch * 0.42], [radius - 2.4, a + pitch * 0.58], [radius, a + pitch * 0.88])
  }
  out.push([radius, to - edgeWidth], [radius + 2, to - edgeWidth * 0.6], [radius + 2, to])
  return out
}
export function buildCrankPulley(): BufferGeometry {
  const r = belt.crank.radius
  const from = belt.x - belt.half
  const to = belt.x + belt.half
  const hub = coverFront - 2.05
  const body = revolve([[8.4, hub - 9], [8.4, hub], [24, hub], [26, hub - 2], [26, hub - 5], [r - 12, hub - 5], [r - 10, to], ...grooves(r, from, to).reverse(), [r - 10, from], [r - 12, from + 8], [26, from + 8], [24, hub - 9]], 'x', { segments: 96, finish: (p) => (Math.hypot(p.y, p.z) > r - 4 || Math.hypot(p.y, p.z) < 26 ? 1 : 0) })
  // Eight long holes, as in VW's drawing
  const slots = extrude(Array.from({ length: 8 }, (_, i) => {
    const at = (a: number): Point => [41 * Math.sin(a), 41 * Math.cos(a)]
    const a = (i * Math.PI) / 4
    return trace(bar(at(a - 0.17), at(a + 0.17), 5), [-60, 60, -60, 60], 0.7)[0]!
  }), 'x', from - 5, hub + 5)
  return drill(body, slots)
}
/** Later bolt with the drilling in its head. The early one has a solid head. */
export function buildCrankBolt(): BufferGeometry {
  const one = bolt({ thread: 15.9, length: 78, head: 24, headHeight: 12, flange: 34, points: 12, drilling: 8 })
  return one.applyMatrix4(new Matrix4().makeRotationZ(-Math.PI / 2)).translate(coverFront - 2.05 - 9.05, 0, 0)
}
