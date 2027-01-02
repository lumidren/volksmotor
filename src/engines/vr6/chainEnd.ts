import { BufferGeometry, Matrix4 } from 'three'
import { bolt } from '../../core/geometry/bolt'
import { bar, blend, box, circle, circleLoop, cut, grow, overlap, polygon, trace, withHoles, type Outline, type Point } from '../../core/geometry/outline'
import { aim, plug } from '../../core/geometry/pipe'
import { combine, drill, extrude, moved, revolve, rod, set, spring, tube, weld } from '../../core/geometry/solid'
import { ringHoles } from '../../core/parts/belts'
import { adjuster, rollerDisc, rollerLinks } from '../../core/parts/chains'
import { phase } from '../fours/phase'
import type { Vr } from './layout'
import { between, caseOutline, sump, X, type VrChains } from './places'

const toGearbox = new Matrix4().makeRotationZ(Math.PI / 2)
const face = [-210, 150, -140, 470] as const
/** A screw whose head points to the gearbox, with the seat of its head at x */
export const screwAt = (x: number, [z, y]: Point, thread: number, length: number, flange = thread * 2) =>
  bolt({ thread, length, head: thread * 1.4, headHeight: Math.min(thread * 0.85, 6), flange }).applyMatrix4(toGearbox).translate(x, y, z)
const along = (r: number, a: number, b: number, [z, y]: Point, finish = 1) => moved(rod('x', r, a, b, 0, finish, 32), 0, y, z)

/** Screws of the two covers over the chains, as [z, y] */
export const lowCoverScrews: Point[] = [[106, -40], [106, 50], [115, 140], [126, 226], [-119, -44], [-141, 24], [-182, 84], [-189, 150], [-182, 214], [-160, 230]]
export const topCoverScrews: Point[] = [[129, 256], [131, 330], [131, 373], [-142, 260], [-131, 352]]
export interface ChainEndOptions {
  /** Places of the two control valves, as [z, y] */
  valves: readonly [Point, Point]
}

/** Everything at the gearbox end: two chains with rails and tensioners, both cam adjusters, their control housing and the covers. */
export function vrChainEnd(L: Vr, C: VrChains) {
  const K = caseOutline(L)
  const pitch = C.pitch
  const links = rollerLinks(pitch, 3.1, 3.2)
  const back = 4.2
  const cz = L.camZ
  const cy = L.camY
  const wheel = (teeth: number, x: number, hole: number, more: Point[][] = []) => rollerDisc(teeth, pitch, 3.15, x - 2.4, x + 2.4, hole, more)
  const turnOf = (run: VrChains['cams'], at: Point, radius: number, teeth: number) => phase(run.path, run.count, pitch, at, radius, teeth)

  /** Sprocket on the crankshaft, made in one piece with it */
  const crankWheel = () => wheel(C.teeth.crank, X.primary, 29).applyMatrix4(new Matrix4().makeRotationX(turnOf(C.primary, [0, 0], C.radius.crank, C.teeth.crank)))
  /** Both wheels of the intermediate shaft, drawn around their axis */
  const shaftWheels = () => combine([
    wheel(C.teeth.big, X.primary, 9.05, ringHoles(7, 31, 7.6)).applyMatrix4(new Matrix4().makeRotationX(turnOf(C.primary, C.shaft, C.radius.big, C.teeth.big))),
    wheel(C.teeth.small, X.cams, 9.05).applyMatrix4(new Matrix4().makeRotationX(turnOf(C.cams, C.shaft, C.radius.small, C.teeth.small))),
    tube('x', 9.05, 18, X.primary - 4, X.cams + 4, 0.6, 1, 56),
  ])
  const shaftBolt = () => bolt({ thread: 8, length: 32, head: 14, headHeight: 7, flange: 26 }).applyMatrix4(toGearbox).translate(X.cams + 4.05, 0, 0)

  // ------------------------------------------------------------ adjusters, drawn facing the pulley and turned
  const vane = adjuster({
    teeth: C.teeth.cam, radius: C.radius.cam, chainX: 0, rear: -3.3, front: -17, cover: -20, hub: 15, vane: 28, outer: 34.5, face: X.cams - 231.05, travel: -27,
    sprocket: (holes) => rollerDisc(C.teeth.cam, pitch, 3.15, -2.4, 2.4, 13.55, holes.slice(1)),
  })
  const turned = (g: BufferGeometry) => g.applyMatrix4(new Matrix4().makeRotationY(Math.PI)).translate(X.cams, 0, 0)
  const adjusterHousing = () => turned(vane.housing())
  const adjusterCover = () => turned(vane.cover())
  const adjusterRotor = () => turned(vane.rotor())
  const adjusterBolt = () => bolt({ thread: 10, length: 62, head: 14, headHeight: 8, flange: 22 }).applyMatrix4(toGearbox).translate(X.cams + 16.95, 0, 0)

  // ------------------------------------------------------------ rails
  type Wheel = { centre: Point; radius: number }
  const side = (w: Wheel): Outline => circle(...w.centre, w.radius - back)
  const curved = (w: Wheel, thick: number, region: Outline) => overlap(cut(side(w), circle(...w.centre, w.radius - back - thick)), region)
  const railShape = (shape: Outline, holes: readonly [Point, number][], x: number) => extrude(withHoles(trace(shape, face), holes.map(([p, r]) => circleLoop(...p, r, 32))), 'x', x - 4.5, x + 4.5, { chamferStart: 0.6, chamferEnd: 0.6 })
  const pins = { cam: [Math.round(C.cams.tension.centre[0] + 62.5), 216] as Point, primary: [-76, -8] as Point, camGuide: [[36, 306], [-71, 192]] as Point[], lowGuide: [[6, 86], [-46, 158]] as Point[], top: [[-14, 404], [14, 404]] as Point[] }
  const pushes = { cam: 292, tensioner: [[-116, 44], [-92, 2]] as Point[] }
  const camTensionRail = () => railShape(overlap(blend(4, curved(C.cams.tension, 11, between(214, 316)), circle(...pins.cam, 9)), side(C.cams.tension)), [[pins.cam, 4.1]], X.cams)
  const primaryTensionRail = () => railShape(overlap(blend(4, curved(C.primary.tension, 11, (z, y) => Math.max(-10 - y, y - 62, -110 - z)), circle(...pins.primary, 9)), side(C.primary.tension)), [[pins.primary, 4.1]], X.primary)
  /** Straight run of a chain between two wheels, as a line with its normal towards the inside of the loop */
  const run = (a: Point, ra: number, b: Point, rb: number) => {
    const d = Math.hypot(b[0] - a[0], b[1] - a[1])
    const angle = Math.atan2(b[1] - a[1], b[0] - a[0]) + Math.asin((rb - ra) / d)
    const n: Point = [-Math.sin(angle), Math.cos(angle)]
    return { from: [a[0] + n[0] * ra, a[1] + n[1] * ra] as Point, to: [b[0] + n[0] * rb, b[1] + n[1] * rb] as Point, n }
  }
  const band = (r: ReturnType<typeof run>, t0: number, t1: number, near: number, far: number): Outline => {
    const at = (t: number, o: number): Point => [r.from[0] + (r.to[0] - r.from[0]) * t + r.n[0] * o, r.from[1] + (r.to[1] - r.from[1]) * t + r.n[1] * o]
    return polygon([at(t0, near), at(t1, near), at(t1, far), at(t0, far)], 0)
  }
  /** With a fuel pump, the chain comes from the wheel of the pump, which touches it from outside */
  const camRun = C.pump ? run(C.pump.at, -C.radius.pump, C.shaft, C.radius.small) : run([cz, cy], C.radius.cam, C.shaft, C.radius.small)
  if (C.pump) pins.camGuide = [0.3, 0.58].map((t): Point => [camRun.from[0] + (camRun.to[0] - camRun.from[0]) * t - camRun.n[0] * 21, camRun.from[1] + (camRun.to[1] - camRun.from[1]) * t - camRun.n[1] * 21])
  const lowRun = run(C.shaft, C.radius.big, [0, 0], C.radius.crank)
  const camGuideRail = () => {
    const b = band(camRun, 0.2, 0.86, -back - 11, -back)
    return railShape(overlap(blend(4, b, ...pins.camGuide.map((p) => circle(...p, 8))), band(camRun, 0, 1, -90, -back)), pins.camGuide.map((p) => [p, 3.3] as [Point, number]), X.cams)
  }
  const lowGuideRail = () => {
    const b = band(lowRun, 0.1, 0.88, back, back + 10)
    return railShape(overlap(blend(4, b, ...pins.lowGuide.map((p) => circle(...p, 8))), band(lowRun, -0.2, 1.2, back, 90)), pins.lowGuide.map((p) => [p, 3.3] as [Point, number]), X.primary)
  }
  const topRail = () => {
    const top = cy + C.radius.cam - back
    return extrude(withHoles(trace(blend(3, box(-29, 29, top - 7, top, 2), box(-22, 22, 397, top, 3)), face), pins.top.map((p) => circleLoop(...p, 2.8, 20))), 'x', X.cams - 4.5, X.cams + 4.5, { chamferStart: 0.6, chamferEnd: 0.6 })
  }
  const holdAt = (p: Point, x: number, thread: number, wall: number, flange = thread * 2.4) => combine([screwAt(x + 4.55, p, thread, x + 4.55 - wall + 5.5, flange), tube('x', thread / 2 + 0.05, thread / 2 + 3, wall + 0.05, x - 4.55, 0.3, 1, 28).translate(0, p[1], p[0])])
  const wall = X.caseBack
  const camRailPin = () => holdAt(pins.cam, X.cams, 8, wall, 17)
  const primaryRailPin = () => holdAt(pins.primary, X.primary, 8, wall, 17)
  const camGuideScrews = () => combine(pins.camGuide.map((p) => holdAt(p, X.cams, 6, wall)))
  const lowGuideScrews = () => combine(pins.lowGuide.map((p) => holdAt(p, X.primary, 6, wall)))

  // ------------------------------------------------------------ tensioners
  const camBack = -2 + C.cams.tension.centre[0] + Math.sqrt((C.cams.tension.radius - back - 11) ** 2 - (pushes.cam - C.cams.tension.centre[1]) ** 2)
  /** Tensioner of the cam chain, screwed into the side of the head */
  const camTensioner = () => moved(drill(combine([
    revolve([[0, -172], [9, -172], [12, -171], [12, -154.05], [13.6, -154.05], [13.6, -150.05], [10.9, -150.05], [10.9, camBack - 14], [9.5, camBack - 13], [0, camBack - 13]], 'z', { segments: 48, finish: 1 }), rod('z', 13.4, -170, -157, 0.8, 1, 6),
  ]), rod('z', 7.03, -150, camBack + 10, 0, 1, 36)), X.cams, pushes.cam, 0)
  const camTensionerPiston = () => moved(drill(revolve([[0, camBack - 35], [7, camBack - 35], [7, camBack - 4], [5, camBack - 0.2], [0, camBack - 0.2]], 'z', { segments: 36, finish: 1 }), rod('z', 5, camBack - 50, camBack - 12, 0, 1, 28)), X.cams, pushes.cam, 0)
  const camTensionerSpring = () => spring(4, 1.2, 8, camBack - 12.1 + 149.5).applyMatrix4(new Matrix4().makeRotationX(Math.PI / 2)).translate(X.cams, pushes.cam, -149.5)
  const PT = pushes.tensioner
  const pushAt: Point = [(PT[0]![0] + PT[1]![0]) / 2, (PT[0]![1] + PT[1]![1]) / 2]
  const pushTo = C.primary.tension.centre
  /** Direction in which the lower tensioner pushes: out from the middle of the curved rail */
  const pd = (() => {
    const l = Math.hypot(pushAt[0] - pushTo[0], pushAt[1] - pushTo[1])
    return [(pushAt[0] - pushTo[0]) / l, (pushAt[1] - pushTo[1]) / l] as Point
  })()
  const railBack = C.primary.tension.radius - back - 11
  const tip: Point = [pushTo[0] + pd[0] * railBack, pushTo[1] + pd[1] * railBack]
  const inLine = (g: BufferGeometry) => g.applyMatrix4(new Matrix4().makeRotationX(Math.atan2(pd[0], pd[1]))).translate(X.primary, tip[1], tip[0])
  const lowTensioner = () => drill(weld([
    extrude(trace(blend(5, ...PT.map((p) => circle(...p, 8.5)), bar([tip[0] - pd[0] * 34, tip[1] - pd[1] * 34], [tip[0] - pd[0] * 15, tip[1] - pd[1] * 15], 11)), face), 'x', X.primary - 9, X.primary + 9, { chamferStart: 1, chamferEnd: 1.4, finish: 0.3 }), ...PT.map(([z, y]) => moved(tube('x', 3.3, 7.5, wall + 0.05, X.primary - 8, 0.4, 1, 32), 0, y, z)),
  ]), inLine(rod('y', 6.03, -40, 10, 0, 1, 36)), ...PT.map((p) => along(3.3, wall - 2, X.primary + 14, p)))
  const lowTensionerPiston = () => inLine(drill(revolve([[0, -28], [6, -28], [6, -3], [4, -0.3], [0, -0.3]], 'y', { segments: 32, finish: 1 }), rod('y', 4, -32, -9, 0, 1, 24)))
  const lowTensionerSpring = () => inLine(spring(3.2, 1, 9, 30).translate(0, -39.6, 0))
  const lowTensionerScrews = () => set(PT.map((p) => screwAt(X.primary + 9.05, p, 6, 26, 13)))

  // ------------------------------------------------------------ control housing with its two valves
  const controlScrews: Point[] = [[-38, 352], [34, 356], [2, 318], [-40, 312]]
  const housingEnd = 237
  /** Housing between the camshafts: it shares out the oil to both adjusters. The rail between the camshafts is clipped to it. */
  const controlHousing = (valves: readonly Point[]) => drill(weld([
    extrude(trace(blend(8, ...controlScrews.map((p) => circle(...p, 9)), ...valves.map((p) => circle(...p, 17)), box(-26, 26, 360, 398, 6)), face), 'x', wall + 0.05, housingEnd, { chamferEnd: 1.2, finish: (p, n) => (n.x < -0.8 && p.x < wall + 1 ? 1 : 0) }),
    ...pins.top.map((p) => along(5.5, housingEnd - 1, X.cams - 4.55, p)),
  ]), ...controlScrews.map((p) => along(3.3, wall - 2, housingEnd + 20, p)), ...valves.map((p) => along(9.03, wall + 3, housingEnd + 20, p)), ...pins.top.map((p) => along(2.55, housingEnd - 6, X.cams + 10, p)))
  const controlBolts = () => set(controlScrews.map((p) => screwAt(housingEnd + 0.05, p, 6, 24, 13)))
  const topRailScrews = () => set(pins.top.map((p) => screwAt(X.cams + 4.55, p, 5, 14, 10)))
  const controlValve = ([z, y]: Point) => moved(combine([
    revolve([[0, wall + 4], [8.9, wall + 4], [8.9, housingEnd + 0.05], [11.9, housingEnd + 0.05], [11.9, coverOut + 17], [0, coverOut + 17]], 'x', { segments: 48, finish: 0.3 }), aim(plug(12, 9, 14), [coverOut + 11, -11, 0], [coverOut + 11, -50, 0]),
  ]), 0, y, z)

  // ------------------------------------------------------------ castings around the chains, and their covers
  const rooms = (from: number, to: number, screws: readonly Point[], holes: readonly Outline[]): BufferGeometry[] => {
    const region = between(from, to)
    return [
      extrude(trace(overlap(K.wall, region), face), 'x', wall - 6, X.caseFront, { chamferEnd: 0.5, finish: (p, n) => (n.x > 0.8 && p.x > X.caseFront - 1 ? 1 : 0) }),
      extrude(trace(overlap(holes.length ? cut(K.outer, ...holes) : K.outer, region), face), 'x', wall - 6, wall),
      ...screws.map((p) => extrude(trace(overlap(circle(...p, 7.5), region), face), 'x', wall - 5, X.caseFront, { chamferEnd: 0.5, finish: (q, n) => (n.x > 0.8 && q.x > X.caseFront - 1 ? 1 : 0) })),
    ]
  }
  const coverThreads = (screws: readonly Point[]) => screws.map((p) => along(3.05, X.caseFront - 20, X.caseFront + 2, p))
  const plane = X.caseFront + 0.05
  const coverOut = 282
  const cover = (region: Outline, screws: readonly Point[], dome: { shape: Outline; out: number }, holes: readonly { at: Point; r: number; neck: number; to: number }[], ribs: readonly Outline[]) => {
    const outline = overlap(blend(4, K.outer, ...screws.map((p) => circle(...p, 8))), region)
    return drill(weld([
      extrude(trace(outline, face), 'x', plane, plane + 3, { chamferEnd: 0.6, finish: (p, n) => (n.x < -0.8 && p.x < plane + 0.4 ? 1 : 0) }), extrude(trace(overlap(grow(dome.shape, 3), region), face), 'x', plane + 0.5, dome.out + 3, { chamferEnd: 2.5 }),
      ...ribs.map((r) => extrude(trace(overlap(r, grow(outline, -5)), face), 'x', plane + 0.5, plane + 10, { chamferEnd: 1 })), ...screws.map((p) => along(7.5, plane, plane + 7, p)), ...holes.map((h) => along(h.r + h.neck, plane + 0.5, h.to, h.at)),
    ]), extrude(trace(dome.shape, face), 'x', plane - 4, dome.out), ...holes.map((h) => moved(rod('x', h.r, plane - 4, 320, 0, 1, 64), 0, h.at[1], h.at[0])), ...screws.flatMap((p) => [along(3.3, plane - 4, plane + 20, p), along(7.6, plane + 7, plane + 20, p)]))
  }
  const fan = (c: Point, angles: readonly number[], a: number, b: number) => angles.map((t) => bar([c[0] + a * Math.sin(t), c[1] + a * Math.cos(t)], [c[0] + b * Math.sin(t), c[1] + b * Math.cos(t)], 1.6))
  const lowCover = () => cover(between(sump + 0.3, L.deck - 0.4), lowCoverScrews, { shape: circle(...C.shaft, 30), out: 268 }, [{ at: [0, 0], r: 49, neck: 4, to: 269 }], [...fan([0, 0], [-0.62, -0.38, -0.14, 0.1, 0.34, 0.58, 0.82, 1.1, 1.45, 1.8, 2.15, 4.1, 4.5, 4.9], 55, 260), ...fan(C.shaft, [0.6, 1.6, 2.6, 3.6, 4.7, 5.7], 36, 70), cut(circle(0, 0, 146), circle(0, 0, 143)), cut(circle(...C.shaft, 52), circle(...C.shaft, 49))])
  const hall: [Point, Point] = [[cz, cy - 2], [-cz, cy - 2]]
  /** The dome leaves room for the adjusters. Both control valves and the two Hall senders pass through it. */
  const topCover = (valves: readonly Point[]) => cover(between(L.deck + 0.4, cy - 0.3), topCoverScrews, { shape: blend(8, circle(cz, cy, 41), circle(-cz, cy, 41), box(-70, 70, 318, cy + 30, 8)), out: coverOut - 3 }, [...valves.map((at) => ({ at, r: 12.5, neck: 3.5, to: coverOut + 3 })), ...[1, -1].map((s) => ({ at: [s * (cz + 22), cy - 24] as Point, r: 6.1, neck: 4, to: coverOut }))], [...[-3, -2, -1, 0, 1, 2, 3].map((i) => bar([i * 31, 240], [i * 24, 330], 1.6)), bar([-120, 283], [120, 283], 1.5)])
  const lowCoverBolts = () => set(lowCoverScrews.map((p) => screwAt(plane + 7.05, p, 6, 24, 13)))
  const topCoverBolts = () => set(topCoverScrews.map((p) => screwAt(plane + 7.05, p, 6, 24, 13)))
  const rearSeal = () => combine([tube('x', 44.5, 48.88, 262.5, 268.6, 0.5, 0.3, 96), revolve([[42.04, 266], [44.6, 268.4], [44.6, 264], [43.2, 263.4]], 'x', { segments: 96 })])
  return {
    case: K, linkInner: links.inner, linkOuter: links.outer, crankWheel, shaftWheels, shaftBolt, adjusterHousing, adjusterCover, adjusterRotor, adjusterBolt, camTensionRail, primaryTensionRail, camGuideRail, lowGuideRail, topRail, camRailPin, primaryRailPin, camGuideScrews,
    lowGuideScrews, camTensioner, camTensionerPiston, camTensionerSpring, lowTensioner, lowTensionerPiston, lowTensionerSpring, lowTensionerScrews, controlHousing, controlBolts, topRailScrews, controlValve, rooms, coverThreads, lowCover, topCover, lowCoverBolts, topCoverBolts, rearSeal, pins,
    controlScrews, pushes, camTurn: (s: 1 | -1) => turnOf(C.cams, [s * cz, cy], C.radius.cam, C.teeth.cam), hall, coverOut,
  }
}
