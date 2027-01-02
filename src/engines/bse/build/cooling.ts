import { BufferGeometry, Matrix4, Vector3 } from 'three'
import { bolt } from '../../../core/geometry/bolt'
import { bar, blend, box, circle, circleLoop, trace, withHoles, type Point } from '../../../core/geometry/outline'
import { aim, bore, clip, pipe, plug, solidPipe, type Spot } from '../../../core/geometry/pipe'
import { combine, drill, extrude, moved, revolve, rod, set, spring, tube } from '../../../core/geometry/solid'
import { thermostatScrews } from './block'
import { filterFace, screws, top } from './layout'
import { coolerHoses, coolerStubs, filter as F, oilIn, oilOut, outletDuct, radiatorReturn, senderG62, spigots, steelPipe, thermostat as T } from './outerLayout'

const toZ = new Matrix4().makeRotationX(-Math.PI / 2)
const along = (a: Spot, b: Spot, distance: number): Spot => {
  const d = new Vector3(...b).sub(new Vector3(...a)).normalize()
  return [a[0] + d.x * distance, a[1] + d.y * distance, a[2] + d.z * distance]
}

// ------------------------------------------------------------ thermostat in the block

/** Plate with the wax element. It moves into the block when it opens. Drawn closed. */
export const buildThermostatValve = (): BufferGeometry =>
  moved(revolve([[0, T.seat - 34], [5, T.seat - 34], [8, T.seat - 31], [8, T.seat - 14], [5, T.seat - 12], [5, T.seat - 3], [18, T.seat - 3], [18, T.seat - 0.6], [4, T.seat + 0.5], [4, T.seat + 6], [0, T.seat + 8]], 'z', { segments: 52, finish: 0.6 }), T.x, T.y, 0)
/** Ring that is clamped under the cover, with the strap that guides the element. */
export function buildThermostatFrame(): BufferGeometry {
  const strap = [-1, 1].map((s) => solidPipe([[T.x, T.y + s * 20.6, T.seat - 0.4], [T.x, T.y + s * 20.6, T.seat - 24], [T.x, T.y + s * 18, T.seat - 31], [T.x, T.y + s * 10.5, T.seat - 31.6]], 1.3, 10, 0.5))
  return combine([
    moved(revolve([[16.4, T.seat - 0.3], [20, T.seat + 0.06], [27.8, T.seat + 0.06], [27.8, T.seat + 2], [15.5, T.seat + 2], [15.5, T.seat + 0.6]], 'z', { segments: 64, finish: 0.6 }), T.x, T.y, 0),
    ...strap,
    moved(tube('z', 8.3, 13.5, T.seat - 32, T.seat - 29.4, 0.2, 0.5, 40), T.x, T.y, 0),
  ])
}
export const thermostatSpring = { from: T.seat - 29.3, length: 26.2 }
/** Spring, drawn from its fixed foot at z = 0. */
export const buildThermostatSpring = (): BufferGeometry => spring(13, 1.7, 4.5, thermostatSpring.length - 0.1).applyMatrix4(new Matrix4().makeRotationX(Math.PI / 2))
export function buildThermostatCover(): BufferGeometry {
  const z = T.face + 0.05
  const plan = [-180, -70, 90, 190] as const
  const shape = blend(7, circle(T.x, T.y, 31), ...thermostatScrews.map(([x, y]) => circle(x, y, 8)))
  const dome = moved(revolve([[0, T.seat + 2.1], [27.8, T.seat + 2.1], [27.8, z + 1], [27, z + 9], [21, z + 19], [12, z + 24], [0, z + 25]], 'z', { segments: 60 }), T.x, T.y, 0)
  const room = moved(revolve([[0, z - 8], [22, z - 8], [22, z + 8], [17, z + 16], [0, z + 21]], 'z', { segments: 60 }), T.x, T.y, 0)
  const inner = bore(radiatorReturn, 13, 4, 36)
  return combine([
    extrude(withHoles(trace(shape, plan), [circleLoop(T.x, T.y, 26, 64), ...thermostatScrews.map(([x, y]) => circleLoop(x, y, 3.4, 28))]), 'z', z, z + 7, { chamferEnd: 1 }),
    drill(dome, room, inner), drill(solidPipe(radiatorReturn, 16, 40), room, inner),
  ])
}
export const buildThermostatBolts = (): BufferGeometry => {
  const one = bolt({ thread: 6, length: 20, head: 8, headHeight: 5.5, flange: 13 }).applyMatrix4(toZ)
  return set(thermostatScrews.map(([x, y]) => moved(one, x, y, T.face + 7.1)))
}

// ------------------------------------------------------------ connection at the flywheel end

const seat = top.rear + 0.05
export function buildConnection(): BufferGeometry {
  const face = [-60, 60, 200, 300] as const
  const list: Point[] = screws.connection
  const end = outletDuct[outletDuct.length - 1]!
  const ends = Object.values(spigots)
  const solids = [
    extrude(withHoles(trace(blend(8, circle(0, 246, 19), ...list.map(([z, y]) => circle(z, y, 8))), face), list.map(([z, y]) => circleLoop(z, y, 3.3, 28))), 'x', seat, seat + 8, { chamferEnd: 1 }),
    solidPipe([[196, 246, 0], ...outletDuct.slice(1)], 15.5, 36),
    moved(rod('x', 15.5, 200, 212, 3, 0, 44), 0, 246, 0),
    aim(tube('y', 11.65, 18, -18, 0, 1, 0, 44), end, [end[0], end[1], end[2] + 10]),
    solidPipe(spigots.radiator, 15, 32), solidPipe(spigots.heater, 9.5, 24), solidPipe(spigots.oilCooler, 7, 20),
    solidPipe([senderG62[0], along(senderG62[0], senderG62[1], 21)], 11.5, 30),
  ]
  const tools = [
    bore([[196, 246, 0], ...outletDuct.slice(1)], 11.65, 10, 36),
    moved(rod('x', 11.5, 196, 210, 3, 0, 40), 0, 246, 0),
    ...ends.map((p, i) => bore(p, [12, 7, 5][i]!, 3, 28)),
    bore([senderG62[0], along(senderG62[0], senderG62[1], 21)], 7.05, 4, 28),
    ...list.map(([z, y]) => moved(rod('x', 7.5, seat + 8.04, seat + 40, 0, 0, 28), 0, y, z)),
  ]
  return combine(solids.map((g) => drill(g, ...tools)))
}
export const buildConnectionBolts = (): BufferGeometry => {
  const one = bolt({ thread: 6, length: 18, head: 8, headHeight: 5.5, flange: 13 }).applyMatrix4(new Matrix4().makeRotationZ(Math.PI / 2))
  return set((screws.connection as Point[]).map(([z, y]) => moved(one, seat + 8.05, y, z)))
}
/** Steel pipe with an O-ring at each end and the stub for the oil cooler. */
export function buildSteelPipe(): BufferGeometry {
  const outer = 11
  const room = bore(steelPipe, 9.4, 6, 36)
  const stub = coolerStubs.pipe
  const through = bore(stub, 5, 0, 20)
  return combine([
    drill(solidPipe(steelPipe, outer, 36, 0.6, 60), room, through),
    drill(solidPipe(stub, 6.9, 24, 0.6), room, bore(stub, 5, 6, 20)),
    ...[0, steelPipe.length - 1].map((i) => {
      const a = steelPipe[i]!
      const b = steelPipe[i === 0 ? 1 : i - 1]!
      return aim(revolve([[10.9, 3], [11.5, 3.4], [11.5, 6.6], [10.9, 7]], 'y', { segments: 40 }), a, b)
    }),
  ])
}
/** Coolant temperature sender G62, pushed in from above. */
export const buildG62 = (): BufferGeometry =>
  aim(combine([
    revolve([[0, 4], [4, 4], [5, 5], [5, 12], [7, 12.5], [7, 21.1], [11, 21.1], [11, 25], [9, 27], [9, 35], [0, 35]], 'y', { segments: 36, finish: 0.4 }),
    moved(plug(13, 10, 18), 0, 34.5, 0),
  ]), senderG62[0], senderG62[1])

// ------------------------------------------------------------ oil filter and oil cooler

const plan = [-20, 140, 20, 130] as const
const bracketBase = filterFace + 0.05
/** Side of the bracket where the pressure switch F1 sits, and the plug of the relief valve. */
const switchAt: [Spot, Spot] = [[74, 88, 128], [92, 110, 140]]
export function buildFilterBracket(): BufferGeometry {
  const holes = screws.filter.map(([x, y]) => circleLoop(x, y, 4.3, 28))
  const plate = blend(7, box(36, 84, 64, 92, 9), ...screws.filter.map(([x, y]) => circle(x, y, 11)), bar(screws.filter[0]!, screws.filter[3]!, 7), bar(screws.filter[1]!, screws.filter[2]!, 7))
  const solids = [
    extrude(withHoles(trace(plate, plan), holes), 'z', bracketBase, bracketBase + 11, { chamferEnd: 1.5, finish: (p, n) => (n.z < -0.8 && p.z < bracketBase + 1 ? 1 : 0) }),
    extrude(trace(blend(8, box(39.3, 80.7, 58, 94, 9)), plan), 'z', bracketBase + 8, F.z + 4, { chamferEnd: 4 }),
    moved(rod('y', F.r + 1, F.bracket, 80, 3, (_, n) => (n.y < -0.8 ? 1 : 0), 72), F.x, 0, F.z),
    solidPipe(switchAt, 11, 28),
    moved(rod('x', 9, 78, 102, 1, 0, 32), 0, 70, 130),
    // Hollow thread that carries cooler and filter
    moved(rod('y', 9.5, F.cooler - 11, F.bracket + 2, 0.8, 1, 44), F.x, 0, F.z),
  ]
  const tools = [
    bore(oilIn, 5.5, 6, 24), bore([[60, 52, 148], ...oilOut.slice(1)], 5.5, 6, 24),
    moved(tube('y', 22, 32, F.bracket - 2, F.bracket + 5, 0, 1, 60), F.x, 0, F.z),
    moved(rod('y', 6.5, F.cooler - 20, F.bracket + 6, 0, 1, 32), F.x, 0, F.z),
    bore([switchAt[0], along(switchAt[0], switchAt[1], 34)], 4.1, 0, 24),
    // Room for the heads of the two lower screws
    ...screws.filter.map(([x, y]) => moved(rod('z', 8.8, bracketBase + 11, F.z + 60, 0, 0, 36), x, y, 0)),
  ]
  const nut = extrude([{ outer: circleLoop(70, 130, 7.5, 6), holes: [] }], 'x', 101.5, 108, { chamferEnd: 0.8, finish: 1 })
  return combine([...solids.map((g) => drill(g, ...tools)), nut])
}
export const buildFilterBracketBolts = (): BufferGeometry => {
  const one = bolt({ thread: 8.2, length: 28, head: 13, headHeight: 8, flange: 17 }).applyMatrix4(toZ)
  return set(screws.filter.map(([x, y]) => moved(one, x, y, bracketBase + 11.05)))
}
/** Flat plates between the bracket and the filter, with coolant between them. */
export function buildOilCooler(): BufferGeometry {
  const from = F.cooler + 0.05
  const to = F.bracket - 0.05
  const disc = (a: number, b: number, r: number) => moved(tube('y', 11, r, a, b, 0.5, 0.4, 72), F.x, 0, F.z)
  const ways = Array.from({ length: 6 }, (_, i) => moved(rod('y', 4, from - 4, to + 4, 0, 0.4, 20), F.x + 27 * Math.sin((i * Math.PI) / 3), 0, F.z + 27 * Math.cos((i * Math.PI) / 3)))
  const plates = Array.from({ length: 6 }, (_, i) => disc(from + 3 + i * 4, from + 5.4 + i * 4, 43))
  const stubs = [coolerStubs.feed, coolerStubs.back].map((p) => drill(solidPipe(p, 6.9, 24, 0.4), bore(p, 5, 6, 20)))
  return combine([...[disc(from, to, 40), ...plates].map((g) => drill(g, ...ways)), ...stubs])
}
/** Spin-on filter: a steel can with its cartridge. */
export function buildOilFilter(): BufferGeometry {
  const low = F.end
  const high = F.cooler - 0.05
  const flutes = Array.from({ length: 15 }, (_, i) => {
    const a = (i / 15) * Math.PI * 2
    return moved(rod('y', 2, low - 4, low + 16, 0, 0.4, 14), (F.r + 0.4) * Math.sin(a), 0, (F.r + 0.4) * Math.cos(a))
  })
  const can = revolve([[0, low], [26, low], [F.r - 4, low + 3], [F.r, low + 9], [F.r, high - 3], [F.r - 1, high], [33.5, high], [33.5, high - 5], [36.6, high - 6], [36.6, low + 10], [33.5, low + 4.6], [25, low + 1.4], [0, low + 1.4]], 'y', { segments: 72, finish: 0.3 })
  const lid = revolve([[9.6, high - 5], [33.6, high - 5], [33.6, high - 2], [14, high - 2], [14, high - 0.3], [9.6, high - 0.3]], 'y', { segments: 56, finish: 0.5 })
  const holes = Array.from({ length: 8 }, (_, i) => moved(rod('y', 3.2, high - 10, high + 4, 0, 0, 16), 24 * Math.sin((i * Math.PI) / 4), 0, 24 * Math.cos((i * Math.PI) / 4)))
  return moved(combine([drill(can, ...flutes), drill(lid, ...holes)]), F.x, 0, F.z)
}
export function buildFilterPaper(): BufferGeometry {
  const pleats = 42
  const loop = Array.from({ length: pleats * 2 }, (_, i): Point => {
    const r = i % 2 ? 31 : 16
    const a = (i / (pleats * 2)) * Math.PI * 2
    return [r * Math.sin(a), r * Math.cos(a)]
  })
  const low = F.end + 9
  const high = F.cooler - 15
  return moved(combine([
    extrude([{ outer: loop, holes: [circleLoop(0, 0, 11.5, 40)] }], 'y', low + 2.9, high - 2.9),
    rod('y', 32, low, low + 3, 0.5, 0.5, 48), tube('y', 9.8, 32, high - 3, high, 0.5, 0.5, 48),
  ]), F.x, 0, F.z)
}
/** Oil pressure switch F1 in the bracket. */
export const buildF1 = (): BufferGeometry =>
  aim(combine([
    rod('y', 4, 14, 32, 0.4, 1, 28),
    extrude([{ outer: circleLoop(0, 0, 12.5, 6), holes: [] }], 'y', 31.05, 38.5, { chamferStart: 0.6, chamferEnd: 0.6, finish: 1 }),
    revolve([[0, 38.4], [10.5, 38.4], [11, 39.5], [11, 48.5], [9, 50.5], [0, 50.5]], 'y', { segments: 36 }),
    moved(plug(11, 9, 16), 0, 50, 0),
  ]), switchAt[0], switchAt[1])
export const buildCoolerHoses = (): BufferGeometry =>
  combine(coolerHoses.flatMap(({ path, r }) => {
    const first = path[0]!
    const last = path[path.length - 1]!
    return [
      pipe(path, r + 3, r, 22),
      aim(clip(r + 3), along(first, path[1]!, 4.2), path[1]!),
      aim(clip(r + 3), along(last, path[path.length - 2]!, 6), path[path.length - 2]!),
    ]
  }))
