import { BufferGeometry, Matrix4, Vector3 } from 'three'
import { bolt } from '../../core/geometry/bolt'
import { bar, blend, box, circle, circleLoop, cut, trace, withHoles, type Point } from '../../core/geometry/outline'
import { aim, bore, clip, pipe, plug, solidPipe, type Spot } from '../../core/geometry/pipe'
import { combine, drill, extrude, moved, revolve, rod, set, spring, sweep, tube, weld } from '../../core/geometry/solid'
import type { Four } from './layout'
import type { Ports } from './ports'
import type { Routes } from './routes'

/** Turbocharger with the manifold in one casting, its valves and lines, and the catalyst. */
export function turboParts(L: Four, P: Ports, R: Routes, exhaustScrews: readonly (readonly [number, number, number])[]) {
  const { airHose, airInlet, catalyst: K, chargeOut, compressorScroll, downPipe, exhaustRunner, n249At, turbineScroll, turbo: T, turboOilIn, turboOilOut, turboWaterIn, turboWaterOut } = R
  const bores = L.cylinders.map((c) => L.cylinderX(c))
  const toFlywheel = new Matrix4().makeRotationZ(Math.PI / 2)
  const v = ([x, y, z]: Spot) => new Vector3(x, y, z)
  const middle = (g: BufferGeometry) => moved(g, 0, T.y, T.z)
  const p = P.ports.exhaust
  const frame = P.frame(-1)
  const plan = [-210, 210, -20, 100] as const
  const X = T.turbine
  /** Shaft of the wastegate lever, near the outlet of the turbine */
  const E = X + 20

  // ------------------------------------------------------------ manifold and turbine housing, one casting
  /** The gasket lies between the head and the flange */
  const flangeOut = { near: 6.25, far: 16 }
  const outletStuds: Point[] = [0.5, 1.9, 3.4, 5.1].map((a) => [43 * Math.sin(a), 43 * Math.cos(a)])
  const outletX = X + 36
  function manifold(): BufferGeometry {
    const shape = blend(8, ...bores.map((b) => bar([b - p.half, p.up], [b + p.half, p.up], p.r + 7)), bar([bores[0]! - 24, p.up], [bores[3]! + 24, p.up], 9), ...exhaustScrews.filter(([, u]) => u > 30).map(([x, u]) => circle(x, u, 11)))
    const flange = extrude(trace(shape, plan), 'z', -flangeOut.far, -flangeOut.near, { chamferStart: 1, finish: (q, n) => (n.z > 0.8 && q.z > -flangeOut.near - 1 ? 1 : 0) }).applyMatrix4(frame)
    const throats = bores.map((b) => extrude(trace(bar([b - p.half + 2, p.up], [b + p.half - 2, p.up], p.r + 2.5), plan), 'z', -25, -flangeOut.far + 1).applyMatrix4(frame))
    const runners = L.cylinders.map((c) => solidPipe(exhaustRunner[c]!, 15, 28))
    const volute = sweep(turbineScroll.map(v), (t) => 19.3 - 9 * t, 30)
    const body = middle(revolve([[0, X - 15], [33, X - 15], [34, X - 12], [34, X + 10], [30, X + 18], [30, X + 28], [52, X + 28], [52, outletX], [0, outletX]], 'x', { segments: 72 }))
    // Ring that is clamped to the bearing housing, and the eye of the wastegate lever
    const ring = middle(rod('x', 36, X - 20, X - 12, 1, 1, 72))
    const eye = solidPipe([[E - 22, T.y + 38, T.z - 20], [E - 2, T.y + 38, T.z - 34]], 7, 24)
    const inner = [
      ...bores.map((b) => extrude(trace(bar([b - p.half, p.up], [b + p.half, p.up], p.r), plan), 'z', -27, 0).applyMatrix4(frame)),
      ...L.cylinders.map((c) => bore(exhaustRunner[c]!, 11, 3, 24)),
      sweep(turbineScroll.map(v), (t) => 15.8 - 9 * t, 26),
      middle(revolve([[0, X - 30], [28.2, X - 30], [28.2, X - 3], [24.6, X - 1], [24, X + 6], [21.5, X + 16], [24, X + 24], [28, outletX + 4], [0, outletX + 4]], 'x', { segments: 64, finish: 1 })),
      bore([[E - 22, T.y + 38, T.z - 20], [E - 2, T.y + 38, T.z - 34]], 3.1, 6, 20),
      ...exhaustScrews.filter(([, u]) => u > 30).map(([x, u]) => moved(revolve([[0, -60], [9, -60], [9, -flangeOut.far], [4.4, -flangeOut.far], [4.4, 0], [0, 0]], 'z', { segments: 28 }), x, u, 0).applyMatrix4(frame)),
      ...outletStuds.map(([z, y]) => moved(rod('x', 4.05, outletX - 7, outletX + 3, 0, 1, 24), 0, T.y + y, T.z + z)),
    ]
    return drill(weld([flange, ...throats, ...runners, volute, body, ring, eye]), ...inner)
  }
  /** Bar under the manifold. It clamps the lower edge of the flange and stays on the head. */
  function clampBar(): BufferGeometry {
    const low = exhaustScrews.filter(([, u]) => u < 30)
    const shape = blend(6, bar([low[0]![0], 14], [low[low.length - 1]![0], 14], 7), ...low.map(([x, u]) => circle(x, u, 9.5)))
    return drill(extrude(trace(shape, plan), 'z', -13, -5.05, { chamferStart: 1.2, finish: 0.4 }), ...low.map(([x, u]) => moved(rod('z', 4.4, -40, 0, 0, 1, 28), x, u, 0))).applyMatrix4(frame)
  }
  const manifoldGasket = () => extrude(withHoles(trace(cut(blend(6, ...bores.map((b) => bar([b - p.half, p.up], [b + p.half, p.up], p.r + 6)), bar([bores[0]!, p.up], [bores[3]!, p.up], 5)), ...bores.map((b) => bar([b - p.half, p.up], [b + p.half, p.up], p.r + 0.6))), plan), []), 'z', -6.2, -5.05, { finish: 0.4 }).applyMatrix4(frame)
  /** Studs in the head with their self-locking nuts. */
  const manifoldNuts = () => set(exhaustScrews.map(([x, u]) => {
    const seat = u > 30 ? flangeOut.far : 13
    return moved(combine([
      revolve([[0, 1.5], [4, 1.5], [4, -seat - 12], [3.4, -seat - 13], [0, -seat - 13]], 'z', { segments: 24, finish: 1 }),
      extrude([{ outer: circleLoop(0, 0, 7.4, 6), holes: [circleLoop(0, 0, 4.02, 24)] }], 'z', -seat - 8.5, -seat - 0.05, { chamferStart: 0.7, finish: 1 }),
      moved(tube('z', 4.02, 9, -seat - 2.2, -seat - 0.05, 0.4, 1, 32), 0, 0, 0),
    ]), x, u, 0).applyMatrix4(frame)
  }))

  // ------------------------------------------------------------ bearing housing and wheels
  function bearingHousing(): BufferGeometry {
    const x0 = T.compressor + 23
    const x1 = X - 20.05
    return drill(weld([
      middle(revolve([[0, x0], [44, x0], [44, x0 + 5], [27, x0 + 8], [25, x1 - 9], [35, x1 - 6], [35, x1], [28.1, x1], [28.1, x1 + 6], [0, x1 + 6]], 'x', { segments: 72, finish: (_, n) => (Math.abs(n.x) > 0.9 ? 1 : 0) })),
      moved(rod('y', 8.5, T.y - 27, T.y + 27, 1, (_, n) => (Math.abs(n.y) > 0.8 ? 1 : 0), 40), -2, 0, T.z),
      moved(rod('z', 9, T.z - 27, T.z + 27, 1, (_, n) => (Math.abs(n.z) > 0.8 ? 1 : 0), 36), -2, T.y - 3, 0),
    ]),
    middle(rod('x', 6.05, x0 - 5, x1 + 10, 0, 1, 40)),
    // Oil comes from above, runs through the bearings and leaves below
    moved(rod('y', 3, T.y, T.y + 40, 0, 1, 20), -2, 0, T.z), moved(rod('y', 6, T.y - 40, T.y - 3, 0, 0, 28), -2, 0, T.z),
    // Coolant room on both sides of the bearings
    ...[-1, 1].map((s) => solidPipe([[-2, T.y - 3, T.z + s * 11], [-2, T.y - 3, T.z + s * 30]], 4, 20)),
    middle(revolve([[11, -8], [18, -8], [18, 1], [11, 1]], 'x', { segments: 48 })))
  }
  /** Curved blades around a hub. `lean` bends them backwards. */
  function wheel(hub: Point[], tipOuter: number, tipInner: number, from: number, to: number, count: number, lean: number): BufferGeometry {
    const blades = Array.from({ length: count }, (_, i) => {
      const a = (i / count) * Math.PI * 2
      const steps = 6
      return combine(Array.from({ length: steps }, (_, k) => {
        const t = k / steps
        const radius = tipOuter + (tipInner - tipOuter) * (k + 0.5) / steps
        const near = 5 + 4 * (1 - t)
        return extrude(trace(bar([0, near], [lean * (1 - t), radius - 0.7], 0.55), [-20, 24, 0, 34], 0.35, 0.05), 'x', from + ((to - from) * k) / steps, from + ((to - from) * (k + 1)) / steps + 0.05).applyMatrix4(new Matrix4().makeRotationX(a + lean * 0.05 * t))
      }))
    })
    return combine([revolve(hub, 'x', { segments: 48, finish: 1 }), ...blades])
  }
  const shaftR = 6
  /** Turbine wheel and compressor wheel on one shaft. */
  const turbineShaft = () => combine([
    wheel([[0, X - 13.5], [22, X - 13.5], [22, X - 12], [10, X - 5], [6.5, X + 8], [5, X + 15], [0, X + 16]], 23.2, 20, X - 12, X + 13, 11, 6),
    rod('x', shaftR, T.compressor + 15.06, X - 13, 0.4, 1, 40),
    rod('x', 3.2, T.compressor - 16, T.compressor + 15.5, 0.3, 1, 24),
  ])
  const compressorWheel = () => combine([
    wheel([[3.4, T.compressor + 15], [25, T.compressor + 15], [25, T.compressor + 13.5], [11, T.compressor + 6], [7, T.compressor - 7], [5.5, T.compressor - 11], [3.4, T.compressor - 11]].reverse() as Point[], 25, 18, T.compressor + 13.6, T.compressor - 9, 12, -7),
    extrude([{ outer: circleLoop(0, 0, 5, 6), holes: [circleLoop(0, 0, 3.4, 20)] }], 'x', T.compressor - 15.5, T.compressor - 11.05, { finish: 1 }),
  ])

  // ------------------------------------------------------------ compressor housing
  const C = T.compressor
  function compressorHousing(): BufferGeometry {
    const volute = sweep(compressorScroll.map(v), (t) => 20 - 10.5 * t, 30)
    const back = C + 22.95
    return drill(weld([
      volute, solidPipe(chargeOut, 20, 32),
      middle(revolve([[0, C - 26], [27, C - 26], [27, C - 12], [36, C - 8], [38, C + 8], [44, C + 14], [44, back], [0, back]], 'x', { segments: 72, finish: (_, n) => (n.x > 0.9 ? 1 : 0) })),
      solidPipe(airInlet, 27, 36),
      solidPipe(n249At, 17, 36),
    ]),
    sweep(compressorScroll.map(v), (t) => 16.5 - 10 * t, 26), bore(chargeOut, 16.5, 6, 30),
    middle(revolve([[0, C - 30], [20, C - 30], [18.8, C - 9.5], [21.2, C - 2], [23.5, C + 5], [25.8, C + 10.5], [39, C + 10.5], [39, C + 15.6], [44.5 - 4, C + 15.6], [44.5 - 4, back + 5], [0, back + 5]], 'x', { segments: 64, finish: 1 })),
    bore(airInlet, 23.5, 6, 34),
    // Seat of the diverter valve: it opens the scroll to the inlet
    bore([n249At[0], n249At[1]], 12.5, 2, 30))
  }
  /** Plate behind the compressor wheel. */
  const backPlate = () => middle(revolve([[6.1, C + 15.7], [40, C + 15.7], [40, C + 22.9], [6.1, C + 22.9]], 'x', { segments: 64, finish: 1 }))
  /** Band that clamps the turbine housing to the bearing housing. */
  const turboClamp = () => middle(combine([
    revolve([[36.2, X - 27], [38.6, X - 28], [39.4, X - 27], [39.4, X - 17], [38.6, X - 16], [36.2, X - 17]], 'x', { segments: 72, start: 0.14, sweep: Math.PI * 2 - 0.28, finish: 0.6 }),
    ...[-1, 1].map((s) => extrude(trace(box(Math.min(s * 5, s * 8), Math.max(s * 5, s * 8), 38, 51, 1), [-14, 14, 32, 56], 0.5), 'x', X - 26, X - 17, { finish: 0.6 })),
    moved(rod('z', 2.6, -14, 13, 0.4, 1, 16), X - 21.5, 46, 0),
  ]))

  // ------------------------------------------------------------ boost control
  const wastegate = { can: [-22, T.y + 62, T.z - 40] as Spot, eye: [E - 0.5, T.y + 62, T.z - 40] as Spot }
  /** Pressure unit with its rod. Pressure pushes the rod out and opens the flap. */
  const wastegateUnit = () => {
    const [x, y, z] = wastegate.can
    return combine([
      moved(revolve([[0, x - 18], [5, x - 18], [5, x - 11], [20, x - 9], [23, x - 5], [24.5, x - 1], [24.5, x + 2], [22, x + 9], [18, x + 15], [0, x + 16]], 'x', { segments: 56, finish: 0.6 }), 0, y, z),
      moved(rod('x', 2.4, x + 15, wastegate.eye[0] - 3, 0, 1, 20), 0, y, z),
      moved(tube('x', 2.45, 5, x + 32, x + 40, 0.5, 1, 6), 0, y, z),
      // Bracket to the compressor housing
      moved(extrude(trace(blend(4, bar([z, y - 12], [z + 8, T.y + 55], 5), circle(z, y - 11, 8)), [-250, -180, 250, 310]), 'x', x - 12, x - 9.2, { chamferStart: 0.5, finish: 0.5 }), 0, 0, 0),
    ])
  }
  const wastegateLever = () => {
    const [x, y, z] = wastegate.eye
    const end: Spot = [E - 2, T.y + 38, T.z - 34]
    return combine([
      aim(rod('y', 3, -26, 4, 0.3, 1, 20), end, [end[0] + 20, end[1], end[2] - 14]),
      solidPipe([[x + 3.5, end[1], end[2] - 2.6], [x + 4, (y + end[1]) / 2, z + 2], [x + 2, y, z]], 4, 20, 0.6),
      moved(rod('x', 5.5, x - 2.9, x + 5, 0.5, 1, 28), 0, y, z),
    ])
  }
  /** Valve N249 on the compressor housing. */
  function n249(): BufferGeometry {
    const [a, b] = n249At
    return aim(combine([
      revolve([[0, 0.05], [17, 0.05], [17, 4], [15, 5], [15, 30], [13, 33], [0, 33]], 'y', { segments: 48 }),
      ...[0, 1, 2].map((i) => moved(rod('y', 3.6, 0.05, 7, 0.5, 1, 20), 18 * Math.cos((i * 2 * Math.PI) / 3), 0, 18 * Math.sin((i * 2 * Math.PI) / 3))),
      aim(plug(13, 10, 15), [12, 22, 0], [40, 26, 0]),
    ]), b, [2 * b[0] - a[0], 2 * b[1] - a[1], 2 * b[2] - a[2]])
  }
  /** Plunger of the diverter valve with its spring. */
  const n249Plunger = () => combine([revolve([[0, -14], [11.5, -14], [12.2, -12], [12.2, -3], [10, -3], [10, -11], [0, -11]], 'y', { segments: 40, finish: 0.5 })])
  const n249Spring = () => spring(7, 1.3, 4, 10)
  /** Valve N75 on the inlet elbow, with its hoses to the compressor and the pressure unit. */
  const n75 = () => {
    const at: Spot = [C - 62, T.y + 20, T.z - 53]
    return combine([
      moved(extrude(trace(box(-9, 9, -11, 11, 4), [-16, 16, -18, 18], 0.7), 'y', -15, 15, { chamferStart: 1, chamferEnd: 1 }), ...at),
      aim(plug(12, 9, 15), [at[0], at[1] + 14, at[2]], [at[0], at[1] + 40, at[2]]),
      solidPipe([[at[0], at[1] - 4, at[2] + 9], [at[0] + 2, at[1] - 4, T.z - 32]], 5, 18),
      solidPipe([[at[0] + 8, at[1] - 6, at[2]], [at[0] + 20, at[1] - 4, at[2] - 1], [wastegate.can[0] - 26, wastegate.can[1], wastegate.can[2]], [wastegate.can[0] - 18.1, wastegate.can[1], wastegate.can[2]]], 3.2, 16),
    ])
  }

  // ------------------------------------------------------------ lines
  const banjo = (at: Spot, s: 1 | -1) => moved(combine([tube('y', 4, 8.5, s > 0 ? 0.05 : -8, s > 0 ? 8 : -0.05, 0.6, 1, 32), rod('y', 7, s > 0 ? 8.05 : -14, s > 0 ? 14 : -8.05, 0.6, 1, 6)]), ...at)
  const oilFeed = () => combine([banjo([-2, T.y + 27, T.z], 1), solidPipe([[-2, T.y + 31, T.z - 7], ...turboOilIn.slice(2)], 3.6, 18, 1), moved(tube('z', 3.65, 8.5, turboOilIn[7]![2] - 1, turboOilIn[7]![2] + 6, 0.6, 1, 6), turboOilIn[7]![0], turboOilIn[7]![1], 0)])
  const oilReturn = () => {
    const way: Spot[] = [[-2, T.y - 28.4, T.z], ...turboOilOut.slice(1)]
    return drill(weld([
      extrude(trace(blend(3, circle(-2, T.z, 8.3), circle(-2, T.z + 14, 4.5), circle(-2, T.z - 14, 4.5)), [-20, 24, T.z - 26, T.z + 26], 0.7), 'y', T.y - 31, T.y - 27.05, { chamferStart: 0.8, finish: 0.6 }),
      solidPipe(way, 8, 24, 0.8), moved(rod('z', 10.5, turboOilOut[4]![2] - 3, turboOilOut[4]![2] + 10.9, 0.8, 0.6, 32), 0, 20, 0),
    ]), bore(way, 6.6, 14, 24))
  }
  const union = (s: 1 | -1) => moved(tube('z', 5.55, 8, Math.min(T.z + s * 27.05, T.z + s * 33), Math.max(T.z + s * 27.05, T.z + s * 33), 0.6, 1, 6), -2, T.y - 3, 0)
  const waterIn = () => combine([pipe(turboWaterIn, 5.5, 4.3, 20, 1), moved(tube('z', 5.55, 9.5, turboWaterIn[0]![2] - 6, turboWaterIn[0]![2] + 1, 0.6, 1, 6), turboWaterIn[0]![0], turboWaterIn[0]![1], 0), union(1)])
  const waterOut = () => combine([pipe(turboWaterOut, 5.5, 4.3, 20, 1), union(-1)])
  /** Hose with folds between the air filter and the compressor. */
  const intakeHose = () => combine([pipe(airHose, 30.5, 27.1, 36), ...[0.2, 0.28, 0.36, 0.44].map((t) => {
    const a = airHose[0]!
    const b = airHose[1]!
    return moved(rod('y', 33, -2.2, 2.2, 1.4, 0, 48), a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t)
  }).map((g) => drill(g, bore(airHose, 27.1, 6, 36))), aim(clip(30.5), airInlet[4]!.map((q, i) => (i === 1 ? q - 2 : q)) as unknown as Spot, airHose[1]!)])

  // ------------------------------------------------------------ catalyst
  const studs = outletStuds
  function catalyst(): BufferGeometry {
    const x = outletX + 0.05
    const along = (t: number): Spot => [K.from[0] + (K.to[0] - K.from[0]) * t, K.from[1] + (K.to[1] - K.from[1]) * t, K.from[2] + (K.to[2] - K.from[2]) * t]
    const can = (r: number, more: number) => combine([aim(revolve([[0, 0], [33 + r - K.r, 0], [r, 14], [r, 64], [33 + r - K.r, 76 + more], [0, 76 + more]], 'y', { segments: 72, finish: 0.5 }), K.from, K.to)])
    return drill(weld([
      extrude(withHoles(trace(blend(7, circle(T.z, T.y, 42), ...studs.map(([z, y]) => circle(T.z + z, T.y + y, 9))), [-240, -120, 170, 290]), studs.map(([z, y]) => circleLoop(T.z + z, T.y + y, 4.4, 24))), 'x', x, x + 8, { chamferEnd: 1, finish: 0.5 }),
      solidPipe([[x + 5, T.y, T.z], [x + 12, T.y, T.z], along(0.06)], 32, 40, 0.5),
      can(K.r, 0), solidPipe([along(0.97), ...downPipe], 27, 36, 0.5),
      ...probeAt.map(([a, b]) => solidPipe([a, b], 11, 28)),
    ]),
    bore([[x + 2, T.y, T.z], [x + 8, T.y, T.z], along(0.06)], 28, 8, 40), can(K.r - 2.2, 0.01), bore([along(0.97), ...downPipe], 24.5, 6, 36), ...probeAt.map(([a, b]) => bore([a, b], 9.05, 3, 28)))
  }
  /** Ceramic block with its fine channels. */
  const catalystCore = () => aim(combine([extrude([{ outer: circleLoop(0, 0, K.r - 2.6, 72), holes: Array.from({ length: 9 }, (_, i) => Array.from({ length: 9 }, (_, k): Point => [(i - 4) * 9.6, (k - 4) * 9.6])).flat().filter(([a, b]) => Math.hypot(a, b) < K.r - 9).map(([a, b]) => circleLoop(a, b, 3.5, 8)) }], 'y', 15, 62, { finish: 0 })]), K.from, K.to)
  const catalystNuts = () => set(studs.map(([z, y]) => bolt({ thread: 7.9, length: 15, head: 13, headHeight: 8, flange: 17 }).applyMatrix4(toFlywheel).translate(outletX + 8.1, T.y + y, T.z + z)))
  /** Probe before the catalyst and probe behind it. */
  const probeAt: [Spot, Spot][] = [[[92, 260, -184], [95, 284, -193]], [[214, 168, -209], [220, 176, -228]]]
  const probe = (i: 0 | 1) => aim(combine([
    revolve([[0, -26], [4, -26], [5, -24], [5, -6], [9, -5], [9, 0.05], [0, 0.05]], 'y', { segments: 32, finish: 1 }),
    extrude([{ outer: circleLoop(0, 0, 12.5, 6), holes: [] }], 'y', 0.05, 9, { chamferStart: 0.8, chamferEnd: 0.8, finish: 1 }),
    revolve([[0, 8.9], [8.5, 8.9], [8.5, 34], [6.5, 37], [6.5, 46], [0, 46]], 'y', { segments: 32, finish: 0.7 }),
    solidPipe([[0, 45, 0], [0, 62, 0], [6, 82, 4]], 2.8, 14),
  ]), probeAt[i]![1], [2 * probeAt[i]![1][0] - probeAt[i]![0][0], 2 * probeAt[i]![1][1] - probeAt[i]![0][1], 2 * probeAt[i]![1][2] - probeAt[i]![0][2]])
  return { outletStuds, manifold, clampBar, manifoldGasket, manifoldNuts, bearingHousing, turbineShaft, compressorWheel, compressorHousing, backPlate, turboClamp, wastegate, wastegateUnit, wastegateLever, n249, n249Plunger, n249Spring, n75, oilFeed, oilReturn, waterIn, waterOut, intakeHose, catalyst, catalystCore, catalystNuts, probeAt, probe }
}
