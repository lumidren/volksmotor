import { BufferGeometry, Matrix4 } from 'three'
import { bolt } from '../../core/geometry/bolt'
import { blend, box, circle, circleLoop, trace, type Point } from '../../core/geometry/outline'
import { aim, bore, pipe, plug, solidPipe, type Spot } from '../../core/geometry/pipe'
import { combine, drill, extrude, moved, revolve, rod, set, spring, tube, weld } from '../../core/geometry/solid'
import { tappetHeight, type ShaftSpec } from './valvetrain'
import type { Four } from './layout'
import type { Routes } from './routes'

/** Single-plunger pump, rail, injectors and their senders. */
export function fuelParts(L: Four, routes: Routes, pumpCam: NonNullable<ShaftSpec['pump']>) {
  const { feed, fuelLine, injector, injectorSpot, fuelPumpAt: Q, pumpOut, rail: R } = routes
  const bores = L.cylinders.map((c) => L.cylinderX(c))
  const base = Q.base
  const pumpFeet: Point[] = [[Q.x - 17, Q.z + 30], [Q.x + 17, Q.z + 30], [Q.x + 17, Q.z - 20]]
  /** Lowest height of the tappet, and the room for the spring above it */
  const tappetRest = L.camY + tappetHeight(pumpCam, Math.PI / pumpCam.lobes)
  const springFoot = tappetRest + 6.4
  const springRoom = base - 7 - springFoot

  /** High-pressure pump with one plunger. It has no return line: it only takes in what it needs. */
  function pump(): BufferGeometry {
    const plan = [Q.x - 50, Q.x + 50, Q.z - 50, Q.z + 60] as const
    const shape = blend(6, circle(Q.x, Q.z, 21), ...pumpFeet.map(([x, z]) => circle(x, z, 8)))
    return drill(weld([
      extrude(trace(shape, plan), 'y', base, base + 11, { chamferEnd: 1, finish: (q, n) => (n.y < -0.8 && q.y < base + 1 ? 1 : 0) }),
      moved(rod('y', 13.6, base - 6, base + 2, 0.8, 1, 48), Q.x, 0, Q.z),
      moved(rod('y', 20, base + 9, base + 40, 1, 0.4, 56), Q.x, 0, Q.z),
      extrude(trace(blend(5, circle(Q.x, Q.z, 15), box(Q.x - 30, Q.x - 8, Q.z - 11, Q.z + 11, 4)), plan), 'y', base + 11, base + 34, { chamferStart: 1, chamferEnd: 1, finish: 0.4 }),
      solidPipe(pumpOut, 9, 28, 1), solidPipe(feed, 7, 24, 1),
    ]),
    moved(rod('y', 5.03, base - 20, base + 19.5, 0, 2, 32), Q.x, 0, Q.z), moved(rod('y', 6.5, base + 19, base + 26, 0, 1, 32), Q.x, 0, Q.z),
    moved(rod('y', 4.6, base + 25, base + 33, 0, 1, 28), Q.x, 0, Q.z), moved(rod('y', 15.5, base + 32.5, base + 60, 0, 1, 56), Q.x, 0, Q.z),
    bore([[Q.x, base + 22, Q.z + 5], [Q.x, base + 22, Q.z + 20]], 2.4, 1, 18), bore([[Q.x, base + 22, Q.z + 20], pumpOut[1]], 5.05, 2, 24),
    bore([[Q.x, base + 35, Q.z - 8], [feed[1][0], base + 30, feed[1][2]]], 3.6, 3, 20), moved(rod('x', 8.5, Q.x - 40, Q.x - 15, 0, 1, 32), 0, base + 22, Q.z), moved(rod('x', 2, Q.x - 18, Q.x - 3, 0, 1, 18), 0, base + 22, Q.z),
    ...pumpFeet.map(([x, z]) => moved(rod('y', 3.3, base - 4, base + 30, 0, 1, 28), x, 0, z)))
  }
  const pumpLid = () => moved(combine([
    revolve([[0, base + 40.05], [19, base + 40.05], [19, base + 42], [16, base + 45], [0, base + 46]], 'y', { segments: 56, finish: 0.4 }),
    revolve([[0, base + 35.5], [14, base + 35.5], [15.3, base + 37], [15.3, base + 40.1], [0, base + 40.1]], 'y', { segments: 56, finish: 1 }),
  ]), Q.x, 0, Q.z)
  const pumpScrews = () => set(pumpFeet.map(([x, z]) => moved(bolt({ thread: 6, length: 21, head: 8, headHeight: 6, flange: 12.5 }).applyMatrix4(new Matrix4().makeRotationX(Math.PI)), x, base + 11.05, z)))
  const tappet = () => revolve([[0, 0.02], [13, 0.02], [14, 1], [14, 13], [12, 13], [12, 3.5], [0, 3.5]], 'y', { segments: 56, finish: 2 })
  const plungerLength = base + 18 - (tappetRest + 3.55) - pumpCam.lift
  const plunger = () => combine([rod('y', 5, 3.55, 3.55 + plungerLength, 0.5, 2, 40), revolve([[5.02, 4.4], [9.8, 4.4], [10.4, 5], [10.4, 6], [6.5, 6.3], [5.02, 7.4]], 'y', { segments: 40, finish: 1 })])
  const plungerSpring = () => spring(8, 1.9, 4, springRoom - 0.1)
  const inletValve = () => moved(revolve([[0, base + 24], [3.9, base + 24], [4.3, base + 25], [4.3, base + 27], [1.6, base + 28], [1.6, base + 32], [0, base + 32]], 'y', { segments: 32, finish: 1 }), Q.x, 0, Q.z)
  const outletValve = () => combine([
    moved(revolve([[0, Q.z + 21], [2, Q.z + 21], [4.6, Q.z + 23], [4.6, Q.z + 25], [1.6, Q.z + 25.5], [1.6, Q.z + 31], [0, Q.z + 31]], 'z', { segments: 32, finish: 1 }), Q.x, base + 22, 0),
  ])
  /** Fuel pressure regulating valve N276. */
  const n276 = () => combine([
    moved(revolve([[0, Q.x - 16], [1.4, Q.x - 16], [1.4, Q.x - 19], [8.4, Q.x - 20], [8.4, Q.x - 30.05], [14, Q.x - 30.05], [14, Q.x - 32], [12.5, Q.x - 33], [12.5, Q.x - 50], [0, Q.x - 50]], 'x', { segments: 48, finish: 0.4 }), 0, base + 22, Q.z),
    aim(plug(13, 10, 17), [Q.x - 42, base + 22, Q.z + 11], [Q.x - 42, base + 22, Q.z + 60]),
  ])

  // ------------------------------------------------------------ rail
  const ends = { from: R.from, to: R.to }
  const [, ry, rz] = R.at
  const g247At: [Spot, Spot] = [[-88, ry, rz], [-88, ry - 24, rz + 13]]
  const reach = 15.2 / Math.hypot(24, 13)
  const seat247: Spot = [-88, ry - 24 * reach, rz + 13 * reach]
  function rail(): BufferGeometry {
    return drill(weld([
      moved(rod('x', R.r, ends.from, ends.to, 1, 0.3, 40), 0, ry, rz),
      ...bores.map((b) => solidPipe([injectorSpot(b, 125), injectorSpot(b, 106)], 10.4, 32, 0.3)),
      moved(rod('x', 8, ends.to - 1, ends.to + 11, 0.6, 1, 32), 0, ry, rz), moved(rod('x', 11.5, ends.from - 8, ends.from + 6, 0.8, 0.5, 40), 0, ry, rz),
      solidPipe([g247At[0], seat247], 9.5, 30, 0.4),
    ]),
    moved(rod('x', 6.5, ends.from + 4, ends.to - 4, 1, 0, 36), 0, ry, rz), moved(rod('x', 2.6, ends.to - 8, ends.to + 20, 0, 1, 20), 0, ry, rz), moved(rod('x', 6.05, ends.from - 14, ends.from + 8, 0, 1, 32), 0, ry, rz),
    ...bores.map((b) => bore([injectorSpot(b, 120), injectorSpot(b, 106)], 8.05, 4, 32)), bore([g247At[0], seat247], 5.05, 4, 26))
  }
  /** Opens when the pressure in the rail gets too high. */
  const relief = () => moved(revolve([[0, ends.from + 6], [3, ends.from + 6], [6, ends.from + 3], [6, ends.from - 8.05], [9, ends.from - 8.05], [9, ends.from - 14], [4.4, ends.from - 15], [4.4, ends.from - 22], [0, ends.from - 22]], 'x', { segments: 32, finish: 1 }), 0, ry, rz)
  const nut = (at: Spot, to: Spot) => aim(extrude([{ outer: circleLoop(0, 0, 9, 6), holes: [circleLoop(0, 0, 4, 24)] }], 'y', 0, 10, { chamferStart: 0.8, chamferEnd: 0.8, finish: 1 }), at, to)
  const line = () => combine([
    pipe(fuelLine, 4, 2.4, 18, 1), nut([pumpOut[1][0], pumpOut[1][1], pumpOut[1][2] + 0.1], [pumpOut[1][0], pumpOut[1][1], pumpOut[1][2] + 30]),
  ])
  /** Injector along its own axis, 0 at the tip, moved to its place for a cylinder at x = 0. */
  function injectorShape(): BufferGeometry {
    const d = injector.out
    return combine([
      revolve([[0, -2], [2.6, -2], [3.2, -1], [3.9, 0.5], [3.9, 15.9], [6.5, 16.6], [7.9, 18.2], [7.9, 43], [11, 47], [11, 62], [10, 64], [7, 66], [7, 104], [7.9, 105], [7.9, 116], [5, 118], [0, 118]], 'y', { segments: 48, finish: (q) => (q.y < 46 || q.y > 96 ? 1 : 0.2) }),
      revolve([[3.92, 4], [4.05, 4.2], [4.05, 7.8], [3.92, 8]], 'y', { segments: 40 }),
      aim(plug(12, 9, 18), [0, 84, 5], [0, 96, 30]),
    ]).applyMatrix4(new Matrix4().makeRotationX(Math.acos(d.y))).translate(0, injector.tip.y, injector.tip.z)
  }
  const g247 = () => {
    const [a, b] = g247At
    const l = Math.hypot(b[1] - a[1], b[2] - a[2])
    const at: Spot = [a[0], a[1] + ((b[1] - a[1]) * 15.3) / l, a[2] + ((b[2] - a[2]) * 15.3) / l]
    return aim(combine([
      revolve([[0, -12], [5, -12], [5, 0], [11, 0], [11, 8], [0, 8]], 'y', { segments: 36, finish: 1 }), extrude([{ outer: circleLoop(0, 0, 12, 6), holes: [] }], 'y', 1, 8, { chamferEnd: 0.8, finish: 1 }),
      revolve([[0, 7.9], [10.5, 7.9], [11, 9], [11, 22], [9, 24], [0, 24]], 'y', { segments: 36 }), moved(plug(14, 10, 16), 0, 23.5, 0),
    ]), at, b)
  }
  /** Low-pressure sender G410 in the feed of the pump. */
  const g410 = () => combine([
    moved(tube('z', 3.7, 9, feed[1][2] - 17, feed[1][2] - 0.05, 0.8, 1, 36), feed[1][0], feed[1][1], 0), moved(rod('z', 5, feed[1][2] - 30, feed[1][2] - 16, 0.6, 1, 28), feed[1][0], feed[1][1], 0),
    aim(combine([revolve([[0, 8], [8, 8], [8, 19], [0, 19]], 'y', { segments: 6, finish: 1 }), revolve([[0, 18.9], [9, 18.9], [10, 20], [10, 30], [0, 30]], 'y', { segments: 36 }), moved(plug(13, 10, 15), 0, 29.5, 0)]), [feed[1][0], feed[1][1], feed[1][2] - 8], [feed[1][0] + 40, feed[1][1] + 3, feed[1][2] - 8]),
  ])
  return { pumpFeet, tappetRest, springFoot, springRoom, pump, pumpLid, pumpScrews, tappet, plunger, plungerSpring, inletValve, outletValve, n276, g247At, rail, relief, line, injectorShape, g247, g410 }
}
