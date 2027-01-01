import { BufferGeometry, Matrix4, type Vector3 } from 'three'
import { bolt } from '../../../core/geometry/bolt'
import { blend, box, circle, circleLoop, cut, grow, halfPlane, overlap, polygon, trace, withHoles, type Outline, type Point } from '../../../core/geometry/outline'
import { combine, set, drill, extrude, moved, revolve, rod, tube, type Finish } from '../../../core/geometry/solid'
import { bearings } from './camshafts'
import { housingBolts } from './head'
import { coverEars, coverStuds, layout as L, pumpCam, pumpFeet, top } from './layout'

const low = top.headTop + 0.03
const { camY: y0, camZ } = top
const face = [-150, 150, 300, 450] as const
const plan = [-260, 260, -150, 150] as const
const bores = L.cylinders.map((c) => L.cylinderX(c))
const tunnel = 21
const skin = 26
const start = -184
const end = 174
export const valveN205 = { x: -160.5, z: -21 }
const housingTop = y0 + skin
const hallAt = { x: 132 }

const above = halfPlane(0, -1, -low)
const arch = blend(7, circle(-camZ, y0, skin), circle(camZ, y0, skin), box(-91, 87, low - 10, low + 11), box(-26, 26, low - 10, low + 16))
const room: Outline = blend(3, circle(-camZ, y0, tunnel), circle(camZ, y0, tunnel), box(-77, -14.5, low - 20, y0 - 9, 2), box(14.5, 72, low - 20, y0 - 9, 2))

const machined = (p: Vector3, n: Vector3): number => (n.y < -0.8 && p.y < low + 0.6 ? 1 : 0)

export function buildCamHousing(): BufferGeometry {
  const solids: BufferGeometry[] = [
    extrude(trace(cut(overlap(arch, above), room), face), 'x', start + 2, end, { chamferEnd: 0.8, finish: machined }),
  ]
  // Bearings, one wall for each journal
  for (const side of ['intake', 'exhaust'] as const) {
    const s = top[side].s
    const half: Outline = (z) => -s * z
    for (const [x, h] of bearings[side]) {
      const wall = overlap(arch, above, half, (z) => s * z - 79)
      solids.push(extrude(trace(cut(wall, circle(s * camZ, y0, 18.04)), face, 1, 0.006), 'x', x - h, x + h, {
        chamferStart: 0.5, chamferEnd: 0.5,
        finish: (p, n) => (Math.abs(n.x) < 0.3 && Math.hypot(p.y - y0, p.z - s * camZ) < 18.5 ? 1 : machined(p, n)),
      }))
    }
  }
  // Wells for the ignition coils
  for (const b of bores) solids.push(moved(tube('y', 11.8, 15.5, low, y0 + 18, 0.8, (p, n) => (n.y > 0.7 || Math.hypot(p.x, p.z) < 12 ? 1 : machined(p, n)), 48), b, 0, 0))
  // Strong points for the bolts
  for (const [x, z] of housingBolts) solids.push(moved(rod('y', 7.6, low, low + 27.01, 0.8, (p, n) => (n.y > 0.7 ? 1 : machined(p, n)), 28), x, 0, z))

  // Plate at the pulley end that closes the top of the timing case
  const hump = overlap(
    blend(26, circle(-camZ, y0 - 2, 61), circle(camZ, y0 - 2, 61), polygon([[-99, low - 20], [-104, y0], [104, y0], [86, low - 20]], 3), ...coverEars.map(([z, y]) => circle(z, y, 8))),
    above,
  )
  const ears = coverEars
  const shape = overlap(blend(8, hump, ...ears.map(([z, y]) => circle(z, y, 8.5))), above)
  const holes = [circleLoop(-camZ, y0, 18.04, 80), circleLoop(camZ, y0, 18.04, 80), ...ears.map(([z, y]) => circleLoop(z, y, 3.3, 28))]
  const edge: Finish = (p, n) => (n.x < -0.8 && p.x < top.front + 0.8 ? 1 : machined(p, n))
  solids.push(extrude(withHoles(trace(shape, face), holes), 'x', top.front + 5, start + 3, { chamferEnd: 1, finish: edge }))
  const rim = overlap(blend(5, cut(shape, grow(shape, -7.5)), ...ears.map(([z, y]) => circle(z, y, 8))), shape, above)
  solids.push(extrude(withHoles(trace(rim, face), ears.map(([z, y]) => circleLoop(z, y, 3.3, 28))), 'x', top.front, top.front + 6, { chamferStart: 0.8, finish: edge }))

  // Ribs across the two tunnels
  const rib = overlap(cut(grow(arch, 3.5), grow(arch, -1.5)), above, (_, y) => low + 9 - y)
  for (const x of [-123, -41, 41, 123]) solids.push(moved(extrude(trace(rib, face), 'x', -2, 2, { chamferStart: 0.8, chamferEnd: 0.8 }), x))

  // Seat of the fuel pump above the double cam, and the barrel of valve N205
  const seat = blend(4, box(pumpCam.x - 22, pumpCam.x + 22, -camZ - 22, -camZ + 22, 6), ...pumpFeet.map(([x, z]) => circle(x, z, 8)))
  const pumpTop = housingTop + 12
  solids.push(extrude(withHoles(trace(seat, plan), pumpFeet.map(([x, z]) => circleLoop(x, z, 3.05, 24))), 'y', y0 + 14, pumpTop, {
    chamferEnd: 1, finish: (p, n) => (n.y > 0.8 && p.y > pumpTop - 1 ? 1 : 0),
  }))
  solids.push(moved(rod('y', 13.2, low, y0 + 32, 1, (p, n) => (n.y > 0.8 && p.y > y0 + 30 ? 1 : machined(p, n)), 44), valveN205.x, 0, valveN205.z))

  // Bosses for the studs of the engine cover
  for (const [x, z] of coverStuds) solids.push(moved(rod('y', 7, y0 + 23, y0 + 33, 0.8, (_, n) => (n.y > 0.8 ? 1 : 0), 32), x, 0, z))
  // Seat of the Hall sender
  solids.push(moved(rod('y', 11, y0 + 16, y0 + 33, 0.8, (_, n) => (n.y > 0.8 ? 1 : 0), 40), hallAt.x, 0, -camZ), moved(rod('y', 6.5, y0 + 20, y0 + 33, 0.8, (_, n) => (n.y > 0.8 ? 1 : 0), 28), hallAt.x + 16, 0, -camZ))

  const tools: BufferGeometry[] = [
    ...coverStuds.map(([x, z]) => moved(rod('y', 3.05, y0 + 22, y0 + 40, 0, 1, 24), x, 0, z)),
    moved(rod('y', 5.95, y0 + 8, y0 + 40, 0, 1, 36), hallAt.x, 0, -camZ),
    // Bolt holes with room for the heads
    ...housingBolts.map(([x, z]) => moved(revolve([[0, low - 3], [3.3, low - 3], [3.3, low + 27], [7.3, low + 27], [7.3, low + 60], [0, low + 60]], 'y', { segments: 32, finish: 1 }), x, 0, z)),
    // Tappet bore of the fuel pump
    moved(rod('y', 14.03, y0 + 8, pumpTop + 5, 0, 2, 64), pumpCam.x, 0, -camZ),
    // Bore of N205, closed below
    moved(rod('y', 10.53, low + 7, y0 + 40, 0, 1, 48), valveN205.x, 0, valveN205.z),
    // Keep the coil wells and the two tunnels free
    ...bores.map((b) => moved(rod('y', 11.8, low - 3, y0 + 40, 0, 1, 48), b, 0, 0)),
  ]
  const clearCams = [-1, 1].flatMap((s) => [moved(rod('x', tunnel, -161, 155.5, 0, 0, 72), 0, y0, s * camZ), moved(rod('x', 18.05, -200, 180, 0, 1, 72), 0, y0, s * camZ)])
  return combine(
    solids.map((g, i) => {
      const isWall = i >= 1 && i <= bearings.intake.length + bearings.exhaust.length
      return drill(g, ...tools, ...(isWall || i === 0 ? [] : clearCams))
    }),
  )
}

export const housingBoltSeat = low + 27
export function buildCamHousingBolts(): BufferGeometry {
  const one = bolt({ thread: 6, length: 27 + 20, head: 8, headHeight: 5.5, flange: 12.5 }).applyMatrix4(new Matrix4().makeRotationX(Math.PI))
  return set(housingBolts.map(([x, z]) => moved(one, x, housingBoltSeat + 0.02, z)))
}

/** Cover at the flywheel end of a camshaft, with its seal. */
export function buildCamCap(): BufferGeometry {
  return revolve([[0, end + 8], [17.7, end + 8], [17.7, end + 0.05], [21.6, end + 0.05], [21.6, end + 10], [20.6, end + 11], [0, end + 11]], 'x', { segments: 64, finish: (_, n) => (n.x > 0.8 ? 1 : 0) })
}

/** Cam adjuster valve: a plunger valve below, a coil with its plug above. */
export function buildN205(): { valve: BufferGeometry; coil: BufferGeometry } {
  const y = y0 + 32.03
  const grooves = [-34, -22, -10].flatMap((d): Point[] => [[10.5, y + d], [9, y + d + 1], [9, y + d + 5], [10.5, y + d + 6]])
  const valve = revolve([[0, low + 8], [9, low + 8], [10.5, low + 9.5], ...grooves, [10.5, y], [12.6, y], [13, y + 0.5], [13, y + 5], [0, y + 5]], 'y', { segments: 48, finish: 1 })
  const coil = combine([
    revolve([[0, y + 5.02], [13, y + 5.02], [14, y + 6], [14, y + 30], [12.5, y + 32], [0, y + 32]], 'y', { segments: 48 }),
    extrude(trace(box(8, 30, -7, 7, 3), [-10, 40, -20, 20]), 'y', y + 20, y + 32, { chamferStart: 1, chamferEnd: 1 }).applyMatrix4(new Matrix4().makeRotationY(Math.PI / 2)),
  ])
  return { valve: moved(valve, valveN205.x, 0, valveN205.z), coil: moved(coil, valveN205.x, 0, valveN205.z) }
}
