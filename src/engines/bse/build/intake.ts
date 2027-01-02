import { BufferGeometry, Matrix4 } from 'three'
import { bolt } from '../../../core/geometry/bolt'
import { bar, blend, box, circle, circleLoop, trace, withHoles, type Point } from '../../../core/geometry/outline'
import { aim, bore, clip, pipe, plug, solidPipe, type Spot } from '../../../core/geometry/pipe'
import { combine, drill, extrude, moved, revolve, rod, set, solidFromTriangles, tube } from '../../../core/geometry/solid'
import { joint, screws } from './layout'
import { breatherHose, breatherSpout, flapShaft as F, fuelFeed, injectorAxis, intakeHose, intakeJoint as J, intakeX, longRunner, plenum as N, railAt, railDistance, railEnds, shortWay, slope, throttle as T } from './outerLayout'

const P = joint.intake
const near = P.z + 0.05
const wide = [-230, 230, 190, 370] as const
const studs: Point[] = screws.intake

/** Leans a part that was extruded along z, so that its ducts rise towards the joint. */
function lean(g: BufferGeometry): BufferGeometry {
  const p = (g.getAttribute('position').array as Float32Array).slice()
  for (let i = 0; i < p.length; i += 3) p[i + 1]! += (p[i + 2]! - P.z) * slope
  return solidFromTriangles(p)
}
const onInjector = (x: number, d: number): Spot => [x, injectorAxis.from.y + injectorAxis.direction.y * d, injectorAxis.from.z + injectorAxis.direction.z * d]
const toInjector = (g: BufferGeometry, x = 0) => moved(g, x, injectorAxis.from.y, injectorAxis.from.z, new Matrix4().makeRotationX(Math.acos(injectorAxis.direction.y)))

// ------------------------------------------------------------ lower part

export const upperScrews: Point[] = [-140, -69.4, 0, 69.4, 140].map((x): Point => [x, J.y + 13])
/** Lugs that carry the bracket of the secondary air pump. */
export const pumpLugs: Point[] = [[92, 268], [135, 268]]
/** Posts for the fuel rail. */
export const railPosts = { x: [-69.4, 69.4], z: 113, top: 342 }
const jointFlange = blend(7, ...intakeX.map((x) => circle(x, J.y, P.r + 7.5)), ...upperScrews.map(([x, y]) => circle(x, y, 7)), bar(upperScrews[0]!, upperScrews[4]!, 5))

export function buildLowerManifold(): BufferGeometry {
  const pads = intakeX.map((x, i) => {
    const own = studs.slice(i * 2, i * 2 + 2)
    return extrude(withHoles(trace(blend(7, circle(x, P.y, P.r + 5.5), ...own.flatMap(([a, b]) => [circle(a, b, 7.5), bar([x, P.y], [a, b], 5)])), wide), own.map(([a, b]) => circleLoop(a, b, 4, 28))), 'z', near, near + 9, { chamferEnd: 1, finish: (p, n) => (n.z < -0.8 && p.z < near + 1 ? 1 : 0) })
  })
  const ducts = intakeX.map((x) => lean(extrude(trace(circle(x, P.y, P.r + 3.4), wide), 'z', near + 2, J.z, { steps: 8 })))
  const flange = extrude(withHoles(trace(blend(7, jointFlange, ...pumpLugs.map(([x, y]) => circle(x, y, 7.5))), wide), [...upperScrews.map(([x, y]) => circleLoop(x, y, 2.9, 28)), ...pumpLugs.map(([x, y]) => circleLoop(x, y, 2.9, 28))]), 'z', J.z - 9, J.z, { chamferStart: 1 })
  const web = lean(extrude(trace(bar([intakeX[0]!, P.y + 14], [intakeX[3]!, P.y + 14], 2.6), wide), 'z', railPosts.z - 1, J.z - 4, { steps: 4 }))
  const posts = railPosts.x.map((x) => moved(rod('y', 6.5, 304, railPosts.top, 0.6, (_, n) => (n.y > 0.8 ? 1 : 0), 32), x, 0, railPosts.z))
  const seats = intakeX.map((x) => solidPipe([onInjector(x, -9), onInjector(x, 17)], 12, 32))
  const tools = [
    extrude(trace(box(-200, 200, 200, 400), [-210, 210, 190, 410], 5), 'z', near - 40, near - 0.001),
    ...intakeX.map((x) => lean(extrude(trace(circle(x, P.y, P.r), wide), 'z', near - 6, J.z + 8, { steps: 8 }))),
    ...intakeX.map((x) => toInjector(revolve([[0, -12], [4.3, -12], [4.3, 5], [8.05, 7], [8.05, 30], [0, 30]], 'y', { segments: 40, finish: 1 }), x)),
    ...railPosts.x.map((x) => moved(rod('y', 2.9, railPosts.top - 20, railPosts.top + 4, 0, 1, 24), x, 0, railPosts.z)),
    ...studs.map(([x, y]) => moved(rod('z', 7.2, near + 9, near + 40, 0, 0, 28), x, y, 0)),
    ...upperScrews.map(([x, y]) => moved(rod('z', 2.9, J.z - 11, J.z + 4, 0, 1, 24), x, y, 0)),
  ]
  return combine([...pads, ...ducts, flange, web, ...posts, ...seats].map((g) => drill(g, ...tools)))
}
export const buildManifoldBolts = (): BufferGeometry => {
  const one = bolt({ thread: 7, length: 30, head: 9.5, headHeight: 6.5, flange: 13.5 }).applyMatrix4(new Matrix4().makeRotationX(-Math.PI / 2))
  return set(studs.map(([x, y]) => moved(one, x, y, near + 9.05)))
}

// ------------------------------------------------------------ upper part with two lengths of runner

const senderPort = { y: N.y - 4, z: N.z + 4 }
/** Foot of the change-over valve on the end of the collecting room. */
export const n156: Spot = [-158, 318, 236]
export function buildUpperManifold(): BufferGeometry {
  const r = { out: 17.2, in: 14 }
  const solids = [
    extrude(withHoles(trace(jointFlange, wide), upperScrews.map(([x, y]) => circleLoop(x, y, 3.3, 28))), 'z', J.z + 0.05, J.z + 9, { chamferEnd: 1 }),
    ...intakeX.map((x) => solidPipe(longRunner(x), (t) => (t < 0.08 ? 21 - t * 47 : r.out), 28, 0, 56)),
    moved(rod('x', N.r, N.from, N.to, 3, 0, 64), 0, N.y, N.z),
    // Ribs that tie the runners together
    ...[40, 110].map((a) => {
      const c = Math.cos((a * Math.PI) / 180)
      const s = Math.sin((a * Math.PI) / 180)
      return solidPipe([[intakeX[0]!, N.y + 46 * c, N.z + 46 * s], [intakeX[3]!, N.y + 46 * c, N.z + 46 * s]], 7, 20)
    }),
    // Housings of the flaps in the short ways, and the sleeve of their shaft
    ...intakeX.map((x) => solidPipe(shortWay(x), 15, 32)),
    moved(rod('x', 6.5, F.from + 7, F.to, 0.6, 0, 28), 0, F.y, F.z),
    moved(extrude(trace(blend(5, box(-31, 31, -31, 31, 8)), [-40, 40, -40, 40]), 'x', N.to - 9, N.to, { chamferStart: 1, finish: (_, n) => (n.x > 0.8 ? 1 : 0) }), 0, N.y, N.z),
    moved(rod('x', 13, N.from - 4, N.from + 6, 0.8, 0, 40), 0, senderPort.y, senderPort.z),
  ]
  const tools = [
    extrude(trace(box(-200, 200, 200, 400), [-210, 210, 190, 410], 5), 'z', 60, J.z + 0.05),
    ...intakeX.map((x) => bore(longRunner(x), r.in, 6, 28)),
    ...intakeX.map((x) => moved(rod('z', P.r, J.z - 4, J.z + 5, 0, 0, 40), x, J.y + 1, 0)),
    ...intakeX.map((x) => bore(shortWay(x), 11, 0, 32)),
    moved(rod('x', N.r - 3.4, N.from + 4, N.to - 12, 2, 0, 64), 0, N.y, N.z),
    moved(rod('x', T.r, N.to - 16, N.to + 4, 0, 1, 64), 0, N.y, N.z),
    moved(rod('x', 2.55, F.from - 10, F.to - 3, 0, 1, 24), 0, F.y, F.z),
    moved(rod('x', 8.05, N.from - 10, N.from + 10, 0, 1, 32), 0, senderPort.y, senderPort.z),
    ...throttleScrews.map(([z, y]) => moved(rod('x', 2.6, N.to - 20, N.to + 4, 0, 1, 20), 0, y, z)),
  ]
  return combine(solids.map((g) => drill(g, ...tools)))
}
export const buildUpperScrews = (): BufferGeometry => {
  const one = bolt({ thread: 5.6, length: 16, head: 8, headHeight: 5, flange: 12 }).applyMatrix4(new Matrix4().makeRotationX(-Math.PI / 2))
  return set(upperScrews.map(([x, y]) => moved(one, x, y, J.z + 9.05)))
}
/** Four flaps on one shaft, drawn around the shaft with the short ways closed. */
export function buildFlaps(): BufferGeometry {
  const lie = new Matrix4().makeRotationX(F.angle)
  return combine([
    ...intakeX.map((x) => moved(revolve([[0, -1], [10.6, -1], [10.8, 0], [10.6, 1], [0, 1]], 'y', { segments: 48, finish: 0.5 }), x, 0, 0, lie)),
    rod('x', 2.5, F.from - 3, F.to - 4, 0.4, 1, 24),
    extrude(withHoles(trace(blend(3, circle(0, 0, 6), bar([0, 0], [14, 10], 4)), [-20, 30, -20, 30], 0.7), [circleLoop(14, 10, 2.1, 20)]), 'x', F.from - 2, F.from + 2, { chamferStart: 0.5, chamferEnd: 0.5, finish: 1 }),
  ])
}
/** Vacuum unit at the pulley end. Its rod pulls on the lever of the shaft. */
export function buildVacuumUnit(): BufferGeometry {
  const at: Spot = [F.from - 8, F.y + 48, F.z + 24]
  return combine([
    moved(revolve([[0, -2], [7, -2], [18, 4], [20, 6], [20, 9], [18, 11], [9, 16], [4, 17], [4, 27], [0, 27]], 'y', { segments: 52 }), ...at),
    solidPipe([[at[0], at[1] - 1, at[2]], [at[0], F.y + 30, F.z + 20], [at[0] + 1, F.y + 10, F.z + 14]], 1.6, 14, 1),
    moved(rod('x', 1.9, F.from - 9, F.from + 3, 0.3, 1, 16), 0, F.y + 10, F.z + 14),
    // Arm to the first runner
    solidPipe([[at[0] + 4, at[1] + 2, at[2] + 2], [-143, N.y + 50, N.z + 18], [-136, N.y + 43.2, N.z + 15.7], [-130.9, N.y + 43.2, N.z + 15.7]], 4.5, 18),
  ])
}
/** Change-over valve N156 with its two vacuum hoses. */
export function buildN156(): BufferGeometry {
  const [x, y, z] = n156
  return combine([
    moved(extrude(trace(box(-10, 10, -12, 12, 4), [-20, 20, -20, 20], 0.7), 'y', -15, 15, { chamferStart: 1, chamferEnd: 1 }), x, y, z),
    aim(plug(13, 9, 18), [x, y, z + 11], [x, y, z + 40]),
    solidPipe([[x + 8, y - 6, z], [-142, y - 10, z - 4], [-128, y - 14, z - 6]], 5, 18),
    solidPipe([[x, y + 14, z], [x, y + 46, z - 2], [F.from - 8, F.y + 90, F.z + 32], [F.from - 8, F.y + 84, F.z + 24], [F.from - 8, F.y + 75.1, F.z + 24]], 2.8, 14),
    solidPipe([[x, y - 14, z], [x, y - 34, z - 6], [-148, N.y - 14, N.z + 22], [-133, N.y - 14, N.z + 17]], 2.8, 14),
  ])
}
/** Pressure sender G71 and temperature sender G42 in one housing. */
export const buildG71 = (): BufferGeometry => {
  const x = N.from - 4.05
  return combine([
    moved(revolve([[0, x - 12], [9, x - 12], [11, x - 10], [11, x], [7.9, x], [7.9, x + 9], [4, x + 10], [4, x + 24], [0, x + 24]], 'x', { segments: 40 }), 0, senderPort.y, senderPort.z),
    aim(plug(10, 15, 16), [x - 6, senderPort.y, senderPort.z - 9], [x - 6, senderPort.y, senderPort.z - 40]),
  ])
}

// ------------------------------------------------------------ throttle and intake hose

/** Screws of the throttle module, as [z, y]. */
const throttleScrews: Point[] = [-1, 1].flatMap((a) => [-1, 1].map((c): Point => [N.z + a * 24.5, N.y + c * 24.5]))
export function buildThrottleBody(): BufferGeometry {
  const face = [140, 260, 220, 350] as const
  const solids = [
    extrude(withHoles(trace(box(N.z - 31, N.z + 31, N.y - 31, N.y + 31, 8), face), throttleScrews.map(([z, y]) => circleLoop(z, y, 2.9, 24))), 'x', T.from, T.from + 9, { chamferEnd: 1 }),
    moved(rod('x', T.r + 4.5, T.from, T.to, 1, (_, n) => (n.x > 0.8 ? 1 : 0), 64), 0, N.y, N.z),
    extrude(trace(blend(2, box(N.z - 18, N.z + 18, N.y - 58, N.y - 20, 7), circle(N.z, N.y, T.r + 4)), face), 'x', T.x - 13, T.x + 14, { chamferStart: 1.5, chamferEnd: 1.5 }),
    moved(rod('z', 8, N.z - 36, N.z + 36, 1, 0, 36), T.x, N.y, 0),
  ]
  const tools = [
    moved(rod('x', T.r, T.from - 5, T.to + 5, 0, 2, 72), 0, N.y, N.z),
    moved(rod('z', 4.05, N.z - 32, N.z + 33, 0, 1, 24), T.x, N.y, 0),
  ]
  return combine([
    ...solids.map((g) => drill(g, ...tools)),
    // Lid of the drive with the plug
    extrude(trace(box(N.z - 17, N.z + 17, N.y - 56, N.y - 40, 6), face), 'x', T.x + 14.05, T.x + 21, { chamferEnd: 2 }),
    aim(plug(20, 11, 18), [T.x, N.y - 57, N.z], [T.x, N.y - 90, N.z]),
  ])
}
/** Plate on its shaft, drawn around the shaft in the closed position. */
export const buildThrottlePlate = (): BufferGeometry =>
  combine([revolve([[0, -1], [T.r - 0.35, -1], [T.r - 0.2, 0], [T.r - 0.35, 1], [0, 1]], 'x', { segments: 72, finish: 1 }), rod('z', 4, -30, 31, 0.4, 1, 24)])
export const buildThrottleBolts = (): BufferGeometry => {
  const one = bolt({ thread: 5, length: 24, head: 8, headHeight: 5, flange: 11 }).applyMatrix4(new Matrix4().makeRotationZ(Math.PI / 2))
  return set(throttleScrews.map(([z, y]) => moved(one, T.from + 9.05, y, z)))
}
/** Hose from the air filter of the car, with the connection for the crankcase breather. */
export function buildIntakeHose(): BufferGeometry {
  const wall = { out: 32.2, in: 28.95 }
  const inside = bore(intakeHose, wall.in, 8, 40)
  const folds = [0.3, 0.36, 0.42, 0.48].map((t) => {
    const n = (intakeHose.length - 1) * t
    const i = Math.floor(n)
    const mix = (k: 0 | 1 | 2) => intakeHose[i]![k] + (intakeHose[i + 1]![k] - intakeHose[i]![k]) * (n - i)
    const p: Spot = [mix(0), mix(1), mix(2)]
    const d = intakeHose[i + 1]!
    return aim(revolve([[30, -3], [34.5, -1], [34.5, 1], [30, 3]], 'y', { segments: 48 }), p, d)
  })
  return combine([
    drill(solidPipe(intakeHose, wall.out, 48), inside, bore(breatherSpout, 5, 0, 24)),
    drill(solidPipe(breatherSpout, 7.4, 28), inside, bore(breatherSpout, 5, 6, 24)),
    ...folds.map((g) => drill(g, inside)),
    aim(clip(32.2), [197, N.y, N.z], [230, N.y, N.z]),
  ])
}
export const buildBreatherHose = (): BufferGeometry => pipe(breatherHose, 10, 7.6, 24)

// ------------------------------------------------------------ fuel rail

export function buildRail(): BufferGeometry {
  const solids = [
    moved(rod('x', 10, railEnds.from, railEnds.to, 1, 0, 40), 0, railAt.y, railAt.z),
    ...intakeX.map((x) => solidPipe([onInjector(x, railDistance), onInjector(x, 68)], 10.4, 32)),
    moved(rod('x', 6, railEnds.to - 1, railEnds.to + 20, 0.6, 1, 32), 0, railAt.y, railAt.z),
    ...railPosts.x.flatMap((x) => [
      moved(tube('y', 3.3, 8, railPosts.top + 0.05, railPosts.top + 7, 0.6, 0.6, 36), x, 0, railPosts.z),
      extrude(trace(blend(4, circle(railAt.z, railAt.y, 9), bar([railAt.z, railAt.y], [railPosts.z + 8, railPosts.top + 4], 3.5)), [90, 150, 330, 390], 0.7), 'x', x - 6, x + 6, { chamferStart: 0.6, chamferEnd: 0.6 }),
    ]),
  ]
  const tools = [
    moved(rod('x', 7, railEnds.from + 4, railEnds.to - 6, 1, 0, 36), 0, railAt.y, railAt.z),
    moved(rod('x', 3.6, railEnds.to - 12, railEnds.to + 24, 0, 1, 24), 0, railAt.y, railAt.z),
    ...intakeX.map((x) => bore([onInjector(x, 82), onInjector(x, 68)], 7.55, 4, 32)),
    ...intakeX.map((x) => bore([onInjector(x, 88), onInjector(x, 82)], 3, 2, 20)),
    ...railPosts.x.map((x) => moved(rod('y', 7.2, railPosts.top + 7, railPosts.top + 30, 0, 0, 28), x, 0, railPosts.z)),
    ...railPosts.x.map((x) => moved(rod('y', 3.3, railPosts.top - 2, railPosts.top + 30, 0, 1, 28), x, 0, railPosts.z)),
  ]
  return combine(solids.map((g) => drill(g, ...tools)))
}
export const buildRailBolts = (): BufferGeometry => {
  const one = bolt({ thread: 5.6, length: 24, head: 8, headHeight: 5, flange: 12 }).applyMatrix4(new Matrix4().makeRotationX(Math.PI))
  return set(railPosts.x.map((x) => moved(one, x, railPosts.top + 7.05, railPosts.z)))
}
/** Feed hose with its quick coupling. */
export const buildFuelFeed = (): BufferGeometry => combine([pipe(fuelFeed, 8.6, 6.3, 24), moved(tube('x', 8.5, 11, railEnds.to + 4, railEnds.to + 20, 0.8, 0.3, 32), 0, railAt.y, railAt.z)])
/** Injector along its own axis, 0 at the tip, for a runner at x = 0. */
export function buildInjector(): BufferGeometry {
  return toInjector(combine([
    revolve([[0, -2], [2.6, -2], [3.9, -1], [3.9, 7.4], [6.6, 8.5], [6.6, 10], [7.9, 11], [7.9, 15], [6.6, 16], [6.6, 32.5], [10, 33.5], [10, 43], [8, 45], [8, 58], [6, 60], [6, 70], [7.4, 71], [7.4, 75], [6, 76], [6, 79], [0, 79]], 'y', { segments: 44, finish: (p) => (p.y < 33 || p.y > 59 ? 1 : 0.2) }),
    aim(plug(12, 9, 18), [0, 50, 5], [0, 62, 30]),
  ]))
}
