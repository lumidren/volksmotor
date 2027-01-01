import { BufferGeometry, Matrix4, Vector3 } from 'three'
import { bolt } from '../../../core/geometry/bolt'
import { bar, blend, box, circle, circleLoop, cut, grow, halfPlane, join, overlap, polygon, trace, withHoles, type Outline, type Point } from '../../../core/geometry/outline'
import { combine, drill, extrude, moved, revolve, rod, spring, sweep, tube } from '../../../core/geometry/solid'
import { dim } from '../facts'
import { floorY } from './layout'
import { coverFront, oilPump as P, rotors as R } from './outerLayout'
import { places } from './places'
import { rollerDisc } from './timing'

const toX = new Matrix4().makeRotationZ(-Math.PI / 2)
const ring = (n: number, r: number, hole: number, start = 0) =>
  Array.from({ length: n }, (_, i) => circleLoop(r * Math.sin(start + (i * 2 * Math.PI) / n), r * Math.cos(start + (i * 2 * Math.PI) / n), hole, 32))

// ------------------------------------------------------------ flywheel

const plane = 202.55
export function buildFlywheel(): BufferGeometry {
  const teeth = 124
  const gear: Point[] = Array.from({ length: teeth }, (_, i) => i).flatMap((i): Point[] =>
    [[-0.32, 117.6], [-0.15, 121.8], [0.15, 121.8], [0.32, 117.6]].map(([t, r]): Point => {
      const a = ((i + t!) / teeth) * Math.PI * 2
      return [r! * Math.sin(a), r! * Math.cos(a)]
    }),
  )
  const disc = revolve(
    [[13.5, plane], [113.5, plane], [115, plane + 1.5], [115, plane + 25], [113.5, plane + 26.5], [80, plane + 26.5], [78, plane + 24], [74, plane + 12], [45, plane + 9.5], [13.5, plane + 9.5]],
    'x', { segments: 128, finish: (_, n) => (Math.abs(n.x) > 0.9 ? 1 : 0.3) },
  )
  const holes = Array.from({ length: 6 }, (_, i) => moved(rod('x', 4.9, plane - 3, plane + 14, 0, 1, 28), 0, 30 * Math.cos((i * Math.PI) / 3), 30 * Math.sin((i * Math.PI) / 3)))
  return combine([drill(disc, ...holes), extrude([{ outer: gear.reverse(), holes: [circleLoop(0, 0, 115.02, 128)] }], 'x', plane + 1, plane + 11, { finish: 0.4 })])
}
export function buildFlywheelBolts(): BufferGeometry {
  const one = bolt({ thread: 8.9, length: 27, head: 13, headHeight: 7, flange: 18, points: 12 }).applyMatrix4(new Matrix4().makeRotationZ(Math.PI / 2))
  return combine(Array.from({ length: 6 }, (_, i) => moved(one, plane + 9.55, 30 * Math.cos((i * Math.PI) / 3), 30 * Math.sin((i * Math.PI) / 3))))
}
/** Ring behind the flywheel that holds the crank seal. */
export function buildSealFlange(): BufferGeometry {
  const holes = ring(6, 57.5, 3, Math.PI / 6)
  return combine([
    extrude(withHoles(trace(cut(circle(0, 0, 63), circle(0, 0, 44.5)), [-70, 70, -70, 70]), holes), 'x', 194.05, 198, { chamferEnd: 0.8, finish: 1 }),
    tube('x', 41.1, 45, 195, 201.5, 0.5, 0.4, 96),
  ])
}

// ------------------------------------------------------------ sump

const joint = -dim('block-skirt-depth') - 0.05
const bottom = floorY + 2
export const drainPlug = { x: -30, y: bottom + 14, z: 92.5 }
const plan = [-290, 230, -140, 140] as const
export function buildSump(): BufferGeometry {
  const side = polygon([[coverFront + 8, joint - 2], [coverFront + 12, bottom + 14], [coverFront + 26, bottom + 2], [30, bottom + 2], [64, bottom + 20], [96, -124], [178, -112], [180, joint - 2]], 2)
  const bowl = extrude(trace(side, [-280, 220, -200, -40]), 'z', -91.5, 91.5, { chamferStart: 9, chamferEnd: 9 })
  const room = extrude(trace(join(grow(side, -4), box(coverFront + 13, 176, joint - 12, joint + 20, 4)), [-280, 220, -200, -20]), 'z', -87.5, 87.5, { chamferStart: 8, chamferEnd: 8 })
  const holes: Point[][] = [-1, 1].flatMap((s) => Array.from({ length: 7 }, (_, i) => circleLoop(-162 + i * 54, s * (dim('block-half-width-sump') + 4.5), 3.6, 28)))
  const ears = holes.map((h) => circle(h[0]![0] - 3.6, h[0]![1], 8.5))
  const rim = cut(blend(6, box(coverFront + 3, 192, -103, 103, 10), ...ears), box(coverFront + 13, 176, -83, 83, 10))
  const flange = extrude(withHoles(trace(rim, plan), holes), 'y', joint - 7, joint, { chamferStart: 1, finish: (p, n) => (n.y > 0.8 && p.y > joint - 1 ? 1 : 0) })
  const ribs = [-60, -30, 0, 30, 60].map((z) => moved(extrude(trace(box(coverFront + 34, 20, bottom, bottom + 4, 1), [-280, 220, -200, -40]), 'z', -2, 2, { chamferStart: 0.8, chamferEnd: 0.8 }), 0, 0, z))
  const { x, y, z } = drainPlug
  const plugHole = moved(rod('z', 7.05, z - 20, z + 10, 0, 1, 32), x, y, 0)
  const boss = moved(rod('z', 13, z - 9, z + 3, 0.8, (p, n) => (n.z > 0.8 && p.z > z + 2 ? 1 : 0), 40), x, y, 0)
  return combine([drill(bowl, room, plugHole), flange, ...ribs, drill(boss, plugHole)])
}
export function buildSumpBolts(): BufferGeometry {
  const one = bolt({ thread: 6, length: 15, head: 8, headHeight: 5.5, flange: 12 })
  return combine([-1, 1].flatMap((s) => Array.from({ length: 7 }, (_, i) => moved(one, -162 + i * 54, joint - 7.05, s * (dim('block-half-width-sump') + 4.5)))))
}
export function buildDrainPlug(): BufferGeometry {
  const { x, y, z } = drainPlug
  const one = bolt({ thread: 14, length: 14, head: 19, headHeight: 8, flange: 24 }).applyMatrix4(new Matrix4().makeRotationX(-Math.PI / 2))
  return moved(one, x, y, z + 3.05)
}

// ------------------------------------------------------------ oil pump

const [az, ay] = P.axis
const face = [-110, 110, -190, -20] as const
const waves = 12
const bumps = (r: number): Outline => join(circle(0, 0, r - 1.6), ...Array.from({ length: waves }, (_, i) => circle((r - 3) * Math.sin((i * 2 * Math.PI) / waves), (r - 3) * Math.cos((i * 2 * Math.PI) / waves), 4.2)))
const ringShape: Outline = blend(3, bumps(R.ring), polygon([[-4.5, -28], [4.5, -28], [3.6, -45], [-3.6, -45]], 1))
const ringAt = (t: number): Outline => {
  const p = places.ringPlace(t)
  const c = Math.cos(p.turn)
  const s = Math.sin(p.turn)
  return (z, y) => {
    const dz = z - az - p.z
    const dy = y - ay - p.y
    return ringShape(dz * c - dy * s, dy * c + dz * s)
  }
}
/** The tab of the ring rests against the control spring here. */
const springY = ay - 38
const pumpBody = blend(
  9, circle(az, ay, R.ring + 10), bar([az - 40, ay + 26], [-68, -74], 9), bar([az + 40, ay + 26], [68, -74], 9),
  bar([az, springY], [az + 62, springY], 10.5), circle(-34, ay - 34, 7), circle(38, ay + 38, 7),
)
const legHoles: Point[][] = []
const coverBolts: Point[] = [[-34, ay - 34], [az - 42, ay + 12], [az + 44, ay + 10], [az + 64, springY], [-4, ay + 42]]
const clipLegs = halfPlane(0, 1, -64)

export function buildPumpHousing(): BufferGeometry {
  const body = overlap(blend(6, pumpBody, ...coverBolts.map(([z, y]) => circle(z, y, 7))), clipLegs)
  const chamber = join(...[0, 0.25, 0.5, 0.75, 1].map((t) => grow(ringAt(t), 0.35)), box(az - 9, az + 12, springY - 8, springY + 6, 2))
  const bolts = coverBolts.map(([z, y]) => circleLoop(z, y, 2.6, 24))
  const wall = extrude(withHoles(trace(body, face), [circleLoop(az, ay, 7.05, 48), ...legHoles]), 'x', R.from - 6, R.from, { chamferStart: 1 })
  const main = extrude(withHoles(trace(cut(body, chamber), face, 0.7, 0.01), bolts), 'x', R.from, R.to, { finish: (p, n) => (Math.abs(n.x) > 0.8 || Math.hypot(p.z - az, p.y - ay) < R.ring + 4 ? 1 : 0) })
  const tools = [
    ...[-1, 1].map((s) => moved(revolve([[0, -110], [8.2, -110], [8.2, -78.96], [0, -78.96]], 'y', { segments: 28 }), -164, 0, s * 68)),
    ...[-1, 1].map((s) => moved(rod('y', 4.2, -85, -30, 0, 1, 24), -164, 0, s * 68)),
    moved(rod('z', 6.4, az + 8, az + 58, 0, 1, 32), (R.from + R.to) / 2, springY, 0),
  ]
  // Wide feet under the bearing wall of the block
  const feet = [-1, 1].map((s) => moved(rod('y', 10, -79, -34.1, 1, (_, n) => (Math.abs(n.y) > 0.8 ? 1 : 0), 40), -164, 0, s * 68))
  return combine([wall, main, ...feet].map((g) => drill(g, ...tools)))
}
export function buildPumpLegBolts(): BufferGeometry {
  const one = bolt({ thread: 8, length: 66, head: 10.5, headHeight: 7, flange: 15 })
  return combine([-1, 1].map((s) => moved(one, -164, -79.05, s * 68)))
}
export function buildPumpCover(): BufferGeometry {
  const shape = blend(6, circle(az, ay, R.ring + 9), bar([az, springY], [az + 62, springY], 10), ...coverBolts.map(([z, y]) => circle(z, y, 7)))
  const suction = overlap(cut(circle(az, ay, 19), circle(az, ay, 10)), (z) => 3 - (z - az))
  const plate = extrude(withHoles(trace(cut(shape, suction), face), [...coverBolts.map(([z, y]) => circleLoop(z, y, 2.9, 24)), circleLoop(az, ay, 5.55, 40)]), 'x', R.to + 0.03, R.to + 7, { chamferEnd: 1, finish: (p, n) => (n.x < -0.8 && p.x < R.to + 1 ? 1 : 0) })
  return plate
}
export function buildPumpCoverBolts(): BufferGeometry {
  const one = bolt({ thread: 5, length: 20, head: 7, headHeight: 4.5, flange: 9.5 }).applyMatrix4(new Matrix4().makeRotationZ(Math.PI / 2))
  return combine(coverBolts.map(([z, y]) => moved(one, R.to + 7.05, y, z)))
}
/** Suction pipe that reaches down into the oil. */
export function buildPickup(): BufferGeometry {
  const x = R.to + 7.05
  const foot = extrude(trace(cut(blend(5, circle(az + 12, ay, 15), circle(az + 14, ay + 19, 6.5), circle(az + 14, ay - 19, 6.5)), circle(az + 12, ay, 9)), face), 'x', x, x + 5, { chamferEnd: 0.8 })
  const path = [[1.5, 0, 0], [12, 0, 1], [26, -6, 8], [40, -17, 15], [52, -26, 18]].map(([a, b, c]) => new Vector3(x + 1 + a!, ay + b!, az + 12 + c!))
  const pipe = drill(sweep(path, 11, 28), sweep([path[0]!.clone().setX(x - 5), ...path, path[4]!.clone().add(new Vector3(6, -6, 1))], 8.8, 28))
  const mouth = revolve([[9, 0], [11.5, 0], [24, -16], [24, -21], [22.4, -21], [22.4, -16.6], [9, -2.4]], 'y', { segments: 56 })
  const strainer = extrude(withHoles([{ outer: circleLoop(0, 0, 22.3, 56), holes: [] }], ring(8, 15, 3).concat(ring(4, 6, 2.6))), 'y', -20.5, -19, { finish: 1 })
  const at = (g: BufferGeometry) => moved(g, path[4]!.x + 2, path[4]!.y + 1, path[4]!.z)
  return combine([foot, pipe, at(mouth), at(strainer)])
}

/** Seven round teeth inside the outer rotor. Drawn around its own middle. */
export function buildOuterRotor(): BufferGeometry {
  const n = R.lobes + 1
  const arcs = Array.from({ length: n }, (_, i) => circle(R.pitch * Math.sin((i * 2 * Math.PI) / n), R.pitch * Math.cos((i * 2 * Math.PI) / n), R.arc))
  const hollow = cut(circle(0, 0, R.pitch - R.arc + 2 * R.offset + 0.2), ...arcs)
  return extrude(trace(cut(circle(0, 0, R.outer), hollow), [-30, 30, -30, 30], 0.5, 0.01), 'x', R.from + 0.1, R.to - 0.05, { finish: 1 })
}
/** Inner rotor on its shaft. Its outline is the path of one outer tooth, moved in by the tooth radius. */
export function buildInnerRotor(): BufferGeometry {
  const steps = 360
  const path = Array.from({ length: steps }, (_, i): Point => {
    const a = (i / steps) * 2 * Math.PI * R.lobes
    const own = (a * (R.lobes + 1)) / R.lobes
    const z = R.pitch * Math.sin(a)
    const y = R.pitch * Math.cos(a) + R.offset
    return [z * Math.cos(own) - y * Math.sin(own), y * Math.cos(own) + z * Math.sin(own)]
  })
  const loop = path.map((p, i): Point => {
    const a = path[(i + steps - 1) % steps]!
    const b = path[(i + 1) % steps]!
    const l = Math.hypot(b[0] - a[0], b[1] - a[1])
    let nz = (b[1] - a[1]) / l
    let ny = -(b[0] - a[0]) / l
    if (nz * p[0] + ny * p[1] > 0) {
      nz = -nz
      ny = -ny
    }
    return [p[0] + nz * (R.arc + 0.06), p[1] + ny * (R.arc + 0.06)]
  })
  return combine([
    extrude([{ outer: loop, holes: [] }], 'x', R.from + 0.1, R.to - 0.05, { finish: 1 }),
    rod('x', 7, P.x + 2.5, R.from + 1, 0.4, 1, 48),
    rod('x', 5.5, R.to - 1, R.to + 6, 0.5, 1, 40),
  ])
}
export const buildControlRing = (): BufferGeometry =>
  extrude(trace(cut(ringShape, circle(0, 0, R.outer + 0.05)), [-50, 50, -60, 50], 0.5, 0.01), 'x', R.from + 0.1, R.to - 0.05, { finish: 1 })
export const buildControlSpring = (): BufferGeometry =>
  spring(4.7, 1.9, 11, places.springRoomAt(0) - 1).applyMatrix4(new Matrix4().makeRotationX(-Math.PI / 2)).translate((R.from + R.to) / 2, springY, places.springFoot)

export function buildPumpSprocket(): BufferGeometry {
  const teeth = dim('pump-teeth')
  const disc = rollerDisc(teeth, P.pitch, 2.55, P.x - 2.2, P.x + 2.2, 5.1, ring(4, 17, 4))
  return combine([disc, tube('x', 5.1, 11, P.x - 4, P.x + 2.45, 0.4, 1, 48)])
}
export function buildPumpSprocketBolt(): BufferGeometry {
  return moved(bolt({ thread: 7, length: 6, head: 11, headHeight: 6, flange: 17 }).applyMatrix4(toX), P.x - 4.05, 0, 0)
}
/** Roller chain links. */
export const buildPumpInnerLink = (): BufferGeometry => {
  const plate = trace(bar([-4, 0], [4, 0], 3.3), [-10, 10, -7, 7], 0.3, 0.05)
  return combine([
    ...[-2.95, 2.95].map((w) => extrude(plate, 'x', w - 0.45, w + 0.45, { finish: 0.6 })),
    ...[-4, 4].map((z) => moved(rod('x', 2.5, -2.55, 2.55, 0, 1, 14), 0, 0, z)),
  ])
}
export const buildPumpOuterLink = (): BufferGeometry => {
  const plate = trace(bar([-4, 0], [4, 0], 3.2), [-10, 10, -7, 7], 0.3, 0.05)
  return combine([
    ...[-3.95, 3.95].map((w) => extrude(plate, 'x', w - 0.45, w + 0.45, { finish: 0.6 })),
    ...[-4, 4].map((z) => moved(rod('x', 1.5, -4.7, 4.7, 0.2, 1, 12), 0, 0, z)),
  ])
}
/** Blade with its steel spring that presses on the slack run. */
export function buildPumpTensioner(): BufferGeometry {
  const [cz, cy] = P.shoeCentre
  const r = P.shoe - 3.4
  const pivot: Point = [44, -22]
  const shoe = overlap(circle(cz, cy, r), (z, y) => Math.max(-88 - y, y + 20, z - 34 - (y + 88) * 0.16))
  const body = withHoles(trace(blend(4, shoe, circle(pivot[0], pivot[1], 7)), [0, 70, -110, 0]), [circleLoop(pivot[0], pivot[1], 3.6, 28)])
  return extrude(body, 'x', P.x - 3, P.x + 3, { chamferStart: 0.6, chamferEnd: 0.6 })
}
export function buildPumpTensionerSpring(): BufferGeometry {
  const coil = spring(8.6, 1.7, 3, 7).applyMatrix4(toX).translate(P.x - 11, -22, 44)
  const pin = moved(revolve([[0, -3.5], [9.5, -3.5], [10.5, -2.5], [10.5, 0], [6.6, 0], [6.6, 7.6], [3.5, 7.6], [3.5, 24], [0, 24]], 'x', { segments: 32, finish: 1 }), P.x - 11.2, -22, 44)
  const arm = sweep([[-22.5, 52.5], [-40, 50], [-62, 43]].map(([y, z]) => new Vector3(P.x - 5, y!, z!)), 0.9, 10, 0.5)
  return combine([coil, pin, arm])
}
