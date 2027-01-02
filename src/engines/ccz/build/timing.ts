import { BufferGeometry, Matrix4 } from 'three'
import { bolt } from '../../../core/geometry/bolt'
import { bar, blend, box, circle, circleLoop, cut, grow, join, overlap, polygon, trace, withHoles, type Outline, type Point } from '../../../core/geometry/outline'
import { aim, pipe, plug } from '../../../core/geometry/pipe'
import { combine, drill, extrude, moved, revolve, rod, set, spring, tube, weld } from '../../../core/geometry/solid'
import { grooves } from '../../../core/parts/belts'
import { adjuster, toothedDisc, toothedLinks } from '../../../core/parts/chains'
import { balance as B, cams as C, phase, pumpChain as P } from './drives'
import { layout as L } from './layout'
import { between, bridgeScrews, caseOuter, caseWall, lowCoverScrews, rails as R, split, sump, topCoverScrews, topRail, X } from './places'
import { screw } from './shafts'

const face = [-160, 150, -140, 470] as const
const pitch = C.pitch
const links = toothedLinks(pitch)
export const linkInner = links.inner
export const linkOuter = links.outer

// ------------------------------------------------------------ crankshaft
/** One wheel for all three chains. Face teeth clamp it between the crankshaft and the vibration damper. */
export function crankSprocket(): BufferGeometry {
  const disc = (teeth: number, radius: number, x: number, turn: number) => toothedDisc(teeth, radius, x - 4, x + 4, [circleLoop(0, 0, 14, 64)], pitch).applyMatrix4(new Matrix4().makeRotationX(turn))
  return combine([
    revolve([[8.35, -240.5], [18.6, -240.5], [18.6, -200.55], [8.35, -200.55]], 'x', { segments: 64, finish: 1 }),
    disc(B.teeth.crank, B.radius.crank, X.balance, phase(B.path, B.count, pitch, [0, 0], B.radius.crank, B.teeth.crank)),
    disc(C.teeth.crank, C.radius.crank, X.cams, phase(C.path, C.count, pitch, [0, 0], C.radius.crank, C.teeth.crank)),
    disc(P.teeth.crank, P.radius.crank, X.pump, phase(P.path, P.count, pitch, [0, 0], P.radius.crank, P.teeth.crank)),
  ])
}
const [front, back] = [X.pulley - X.pulleyHalf, X.pulley + X.pulleyHalf]
export const pulleyRadius = 70
/** Vibration damper with the grooves of the ribbed belt */
export const damper = () => combine([
  revolve([[8.35, -263], [24, -263], [24, -240.55], [8.35, -240.55]], 'x', { segments: 72, finish: 1 }),
  revolve([[23.5, -268], [48, -268], [48, -262], [23.5, -262]], 'x', { segments: 96, finish: 0.3 }),
  revolve([[47.5, front + 3], [52, front + 3], [52, back - 3], [47.5, back - 3]], 'x', { segments: 96 }),
  revolve([[51.5, front + 1], [pulleyRadius - 7, front], ...grooves(pulleyRadius, front, back), [pulleyRadius - 7, back], [51.5, back - 1]], 'x', { segments: 96, finish: 1 }),
])
export const centralBolt = () => bolt({ thread: 16, length: 94, head: 24, headHeight: 13, flange: 36 }).applyMatrix4(new Matrix4().makeRotationZ(-Math.PI / 2)).translate(-263.05, 0, 0)

// ------------------------------------------------------------ rails
/** How far the back of a chain stands outside its pitch line, with a little room */
const chainBack = 2.9
type Wheel = { centre: readonly [number, number]; radius: number }
/** Curved rail along the back of a chain, between two heights */
const curved = (w: Wheel, thick: number, region: Outline): Outline => overlap(cut(circle(...(w.centre as Point), w.radius - chainBack), circle(...(w.centre as Point), w.radius - chainBack - thick)), region)
const side = (w: Wheel): Outline => circle(...(w.centre as Point), w.radius - chainBack)
/** Plastic rail: a full running face with a lighter web behind it */
function railShape(shape: Outline, holes: readonly [Point, number][], x: number, half = 4.6, pockets: readonly Outline[] = []): BufferGeometry {
  const loops = holes.map(([at, r]) => circleLoop(...at, r, 32))
  const web = pockets.length ? cut(shape, ...pockets) : shape
  return combine([
    extrude(withHoles(trace(shape, face), loops), 'x', x - half + 2.6, x + half - 2.6, { finish: 0 }),
    ...[-1, 1].map((s) => extrude(withHoles(trace(web, face), loops), 'x', s < 0 ? x - half : x + half - 2.7, s < 0 ? x - half + 2.7 : x + half, { ...(s < 0 ? { chamferStart: 0.5 } : { chamferEnd: 0.5 }) })),
  ])
}
/** Triangles between two lines, which leave struts standing */
const windows = (a: readonly Point[], r: number): Outline[] => a.map(([z, y]) => circle(z, y, r))

export const camTensionRail = () => {
  const w = C.tension
  const body = blend(5, curved(w, 11, between(34, 318)), overlap(polygon([[-16, 150], [-62, 104], [-79, R.camPush + 8], [-79, R.camPush - 8], [-22, 44]], 3), side(w)), circle(...R.camPivot, 9))
  return railShape(overlap(body, side(w)), [[R.camPivot, 4.1]], X.cams, 4.6, windows([[-60, 92], [-44, 96], [-42, 76], [-30, 110], [-29, 84], [-28, 62]], 6))
}
export const camGuideRail = () => {
  const w = C.guide
  const body = blend(5, curved(w, 11, between(26, 322)), ...R.camGuide.map((p) => circle(...p, 8)))
  return railShape(overlap(body, side(w)), R.camGuide.map((p) => [p, 3.3] as [Point, number]), X.cams)
}
export const balanceTensionRail = () => {
  const w = B.tension
  return railShape(overlap(blend(4, curved(w, 11, between(-14, 92)), circle(...R.balancePivot, 9)), side(w)), [[R.balancePivot, 4.1]], X.balance, 4.3)
}
export const balanceGuideRail = () => {
  const w = B.guide
  return railShape(overlap(blend(4, curved(w, 11, (z, y) => Math.max(Math.abs(z - 14) - 52, y - 200)), ...R.balanceGuide.map((p) => circle(...p, 8))), side(w)), R.balanceGuide.map((p) => [p, 3.3] as [Point, number]), X.balance, 4.3)
}
export const balanceSlideRail = () => {
  const w = B.slide
  return railShape(overlap(blend(4, curved(w, 11, (z) => Math.max(40 - z, z - 92)), ...R.slide.map((p) => circle(...p, 8))), side(w)), R.slide.map((p) => [p, 3.3] as [Point, number]), X.balance, 4.3)
}
export const pumpTensionRail = () => {
  const w = P.tension
  return railShape(overlap(blend(4, curved(w, 9, between(-98, -24)), bar([24, -30], R.pumpPivot, 5.5), circle(...R.pumpPivot, 9)), join(side(w), (z) => 20 - z)), [[R.pumpPivot, 4.1]], X.pump, 4.2)
}
/** Spring of the oil pump rail: wound around the pin, one leg on the rail, the other on a screw of the slide rail */
export const pumpRailSpring = () => combine([
  ...[0, 1].map((i) => revolve([[10, X.pump - 7.6 - i * 2.3], [12, X.pump - 7.6 - i * 2.3], [12, X.pump - 5.6 - i * 2.3], [10, X.pump - 5.6 - i * 2.3]], 'x', { segments: 32, finish: 0.6 }).translate(0, R.pumpPivot[1], R.pumpPivot[0])),
  pipe([[X.pump - 6.6, R.pumpPivot[1], R.pumpPivot[0] - 11], [X.pump - 6.6, -20, 39], [X.pump - 6.6, -48, 26]], 1, 0.3, 10, 0.6),
  pipe([[X.pump - 8.9, R.pumpPivot[1], R.pumpPivot[0] + 11], [X.pump - 8.9, -10, 71.5], [X.pump - 8.9, -32, 76.2]], 1, 0.3, 10, 0.6),
])
/** Pin or screw that holds a rail, with the distance piece behind it */
const holdAt = (at: Point, x: number, half: number, thread: number, head = thread * 2.4) => combine([
  bolt({ thread, length: -190.4 - (x - half - 0.05), head: thread * 1.4, headHeight: 3.4, flange: head }).applyMatrix4(new Matrix4().makeRotationZ(-Math.PI / 2)).translate(x - half - 0.05, at[1], at[0]),
  ...(x + half + 0.3 < -200.3 ? [tube('x', thread / 2 + 0.05, thread / 2 + 3, x + half + 0.05, -200.05, 0.3, 1, 28).translate(0, at[1], at[0])] : []),
])
export const camPivotPin = () => combine([
  bolt({ thread: 8, length: 35, head: 11, headHeight: 3.6, flange: 17 }).applyMatrix4(new Matrix4().makeRotationZ(-Math.PI / 2)).translate(X.cams - 4.65, R.camPivot[1], R.camPivot[0]),
  tube('x', 4.05, 7.5, X.cams + 4.65, -195.05, 0.3, 1, 32).translate(0, R.camPivot[1], R.camPivot[0]),
])
export const camGuideScrews = () => combine([...R.camGuide.slice(1).map((p) => holdAt(p, X.cams, 4.6, 6)),
  screw(X.cams - 4.65, R.camGuide[0]!, 6, 35, 15), tube('x', 3.05, 6, X.cams + 4.65, -195.05, 0.3, 1, 28).translate(0, R.camGuide[0]![1], R.camGuide[0]![0])])
export const balancePivotPin = () => holdAt(R.balancePivot, X.balance, 4.3, 8, 17)
export const balanceGuideScrews = () => combine(R.balanceGuide.map((p) => holdAt(p, X.balance, 4.3, 6)))
/** One of these screws has a long neck, on which the spring of the oil pump rail rests. */
export const slideScrews = () => combine([...R.slide.map((p) => holdAt(p, X.balance, 4.3, 6)), rod('x', 3, -246, X.balance - 7.5, 0.5, 1, 24).translate(0, R.slide[1]![1], R.slide[1]![0])])
export const pumpPivotPin = () => holdAt(R.pumpPivot, X.pump, 4.2, 8, 17)

// ------------------------------------------------------------ tensioners
const T = R.camTensioner
/** Oil pressure pushes the piston out. A ratchet stops it from going back. */
export function camTensioner(): BufferGeometry {
  const shape = blend(5, ...T.map((p) => circle(...p, 9)), box(-136, -103, 78, 107, 6))
  return drill(weld([extrude(trace(shape, face), 'x', -230, -213, { chamferStart: 1.5, chamferEnd: 1, finish: 0.3 }), ...T.map(([z, y]) => moved(tube('x', 3.3, 8, -213, -200.05, 0.4, 1, 32), 0, y, z))]),
    moved(rod('z', 7.03, -127, -100, 0, 1, 40), X.cams, R.camPush, 0), ...T.map(([z, y]) => moved(rod('x', 3.3, -240, -200, 0, 1, 24), 0, y, z)))
}
export const camTensionerScrews = () => set(T.map((p) => screw(-230.05, p, 6, 40, 13)))
export const camTensionerPiston = () => moved(drill(combine([revolve([[0, -121], [7, -121], [7, -87], [6, -84], [3, -82.4], [0, -82.4]], 'z', { segments: 40, finish: 1 })]), rod('z', 5, -128, -95, 0, 0.5, 32)), X.cams, R.camPush, 0)
export const camTensionerSpring = () => spring(4.2, 1.1, 10, 31).applyMatrix4(new Matrix4().makeRotationX(Math.PI / 2)).translate(X.cams, R.camPush, -126.5)
/** Tensioner of the balance shaft chain, screwed into the side of the block from outside */
const bt = R.balanceTensioner
/** Back of the rail where the piston presses on it */
export const balancePush = -3 + B.tension.centre[0] + Math.sqrt((B.tension.radius - chainBack - 11) ** 2 - (bt - B.tension.centre[1]) ** 2)
export const balanceTensionerBody = () => moved(drill(combine([
  revolve([[0, -142], [7, -142], [10, -141], [10, -131.05], [13, -131.05], [13, -128.05], [8.95, -128.05], [8.95, -96], [8, -95], [0, -95]], 'z', { segments: 48, finish: 1 }), rod('z', 11, -140, -133, 0.8, 1, 6),
]), rod('z', 6.03, -126, -90, 0, 1, 36)), X.balance, bt, 0)
export const balanceTensionerPiston = () => moved(revolve([[0, -112], [6, -112], [6, balancePush - 3], [4, balancePush - 0.15], [0, balancePush - 0.15]], 'z', { segments: 36, finish: 1 }), X.balance, bt, 0)
export const balanceTensionerSpring = () => spring(4.6, 1.2, 6, 13.6).applyMatrix4(new Matrix4().makeRotationX(Math.PI / 2)).translate(X.balance, bt, -125.8)

// ------------------------------------------------------------ camshafts
const slots: Point[][] = Array.from({ length: 6 }, (_, i) => {
  const a = (i / 6) * Math.PI * 2
  const at = (da: number, r: number): Point => [r * Math.sin(a + da), r * Math.cos(a + da)]
  return [...Array.from({ length: 9 }, (_, k) => at(-0.16 + k * 0.04, 37)), ...Array.from({ length: 9 }, (_, k) => at(0.16 - k * 0.04, 28))].reverse()
})
export const exhaustSprocket = () => combine([toothedDisc(C.teeth.cam, C.radius.cam, X.cams - 5, X.cams + 5, [circleLoop(0, 0, 11.03, 64), ...slots], pitch), tube('x', 11.03, 19, X.cams - 9, -203.5, 0.6, 1, 56)])
const vane = adjuster({ teeth: C.teeth.cam, radius: C.radius.cam, chainX: X.cams, rear: X.cams - 5.3, front: -241, cover: -244, hub: 17, vane: 31, outer: 38, face: -199.05, travel: 30, sprocket: (holes) => toothedDisc(C.teeth.cam, C.radius.cam, X.cams - 5, X.cams + 5, holes, pitch) })
export const { housing: adjusterHousing, cover: adjusterCover, rotor: adjusterRotor } = vane
/** Bolt of the adjuster. Inside it is the valve that shares out the oil. Its head runs in the bearing bridge. */
export const centralValve = () => combine([
  revolve([[0, -257], [12, -257], [16, -256], [16, -244.35], [12.6, -244.3], [12.6, -240.95], [5, -240.95], [5, -152], [0, -152]], 'x', { segments: 72, finish: 1 }),
])
/** Bridge in front of the camshafts, screwed to the head. It carries the front end of the adjuster. */
export function bearingBridge(): BufferGeometry {
  const at: Point = [L.camZ, L.camY]
  const shape = blend(6, circle(...at, 25), bar([42, 342], [26, 302], 7), bar([-26, 302], [26, 302], 7), ...bridgeScrews.map((p) => circle(...p, 9)), bar([0, 300], [0, 420], 6), bar(topRail[0]!, topRail[1]!, 6))
  return drill(weld([
    extrude(trace(shape, face), 'x', -254, -248, { chamferStart: 1, chamferEnd: 0.6, finish: (_, n) => (Math.abs(n.x) > 0.8 ? 0.4 : 0) }), moved(rod('x', 23, -256.5, -248, 1, 1, 64), 0, at[1], at[0]),
    ...bridgeScrews.map(([z, y]) => moved(rod('x', 7.5, -248.5, -195.05, 0.5, 1, 36), 0, y, z)), ...topRail.map(([z, y]) => moved(rod('x', 5.8, -248.5, -226.05, 0.4, 1, 28), 0, y, z)),
  ]), moved(rod('x', 16.04, -270, -240, 0, 1, 72), 0, at[1], at[0]), ...bridgeScrews.map(([z, y]) => moved(rod('x', 3.3, -270, -190, 0, 1, 24), 0, y, z)), ...topRail.map(([z, y]) => moved(rod('x', 2.8, -270, -220, 0, 1, 20), 0, y, z)))
}
export const bridgeBolts = () => set(bridgeScrews.map((p) => screw(-254.05, p, 6, 75, 13)))
/** Slide rail above the chain between the two camshafts */
export const topSlideRail = () => {
  const low = L.camY + C.radius.cam + chainBack
  return extrude(withHoles(trace(blend(3, box(-31, 31, low, low + 5, 2), box(-24, 24, low, topRail[0]![1] + 5, 3)), face), topRail.map((p) => circleLoop(...p, 2.55, 20))), 'x', X.cams - 5, X.cams + 5, { chamferStart: 0.6, chamferEnd: 0.6 })
}
export const topRailScrews = () => set(topRail.map((p) => screw(-254.05, p, 5, 36, 10)))

// ------------------------------------------------------------ covers over the chains
const skin = 2.6
const plane = X.caseFront - 0.05
/** Flat cover with a folded rim. `dome` stands out towards the pulley. */
function chainCover(region: Outline, screws: readonly Point[], dome: { shape: Outline; out: number }, holes: { at: Point; r: number; neck: number; to: number }[], ribs: readonly Outline[]): BufferGeometry {
  const outline = overlap(blend(4, caseOuter, ...screws.map((p) => circle(...p, 8))), region)
  return drill(weld([
    extrude(trace(outline, face), 'x', plane - skin, plane, { chamferStart: 0.6, finish: (p, n) => (n.x > 0.8 && p.x > plane - 0.4 ? 1 : 0) }),
    extrude(trace(grow(dome.shape, skin), face), 'x', dome.out - skin, plane - 0.5, { chamferStart: 2 }),
    ...ribs.map((r) => extrude(trace(overlap(r, grow(outline, -5)), face), 'x', plane - skin - 2.2, plane - 0.5, { chamferStart: 0.8 })),
    ...screws.map((p) => moved(rod('x', 7.5, plane - 7, plane, 0.8, 1, 28), 0, p[1], p[0])),
    ...holes.map((h) => moved(rod('x', h.r + h.neck, h.to, plane - 0.5, 0.8, 0.5, 64), 0, h.at[1], h.at[0])),
  ]), extrude(trace(dome.shape, face), 'x', dome.out, plane + 4), ...holes.map((h) => moved(rod('x', h.r, -300, plane + 4, 0, 1, 64), 0, h.at[1], h.at[0])), ...screws.map((p) => moved(rod('x', 3.3, -270, plane + 4, 0, 1, 24), 0, p[1], p[0])))
}
export const coilAt: Point = [L.camZ, L.camY]
export const topCover = () => chainCover(between(split + 0.4, 480), topCoverScrews,
  { shape: blend(8, circle(...coilAt, 30), box(-40, 54, 288, 345, 8), box(-28, 28, 300, 435.5, 9)), out: -262 }, [{ at: coilAt, r: 13, neck: 7, to: -268 }],
  [bar([-100, 250], [-60, 420], 1.6), bar([-60, 232], [-60, 400], 1.6), bar([-100, 340], [-40, 340], 1.6), bar([60, 232], [60, 290], 1.6)])
export const topCoverBolts = () => set(topCoverScrews.map((p) => screw(plane - 7.05, p, 6, 24, 13)))
export const lowCover = () => chainCover(between(sump - 0.05, split - 0.4), lowCoverScrews,
  { shape: circle(0, 0, 33), out: -251 }, [{ at: [0, 0], r: 31, neck: 4, to: -257 }],
  [0.5, 1.05, 1.6, 2.2, 4.1, 4.65, 5.2, 5.8].map((a) => bar([37 * Math.sin(a), 37 * Math.cos(a)], [190 * Math.sin(a), 190 * Math.cos(a)], 1.6)))
export const lowCoverBolts = () => set(lowCoverScrews.map((p) => screw(plane - 7.05, p, 6, 24, 13)))
export const frontSeal = () => combine([tube('x', 26, 30.95, -256.5, -249, 0.5, 0.3, 80), revolve([[24.04, -252], [26.1, -255.5], [26.1, -250.5], [25, -249.5]], 'x', { segments: 80 })])
/** Magnet of the valve N205. Its pin pushes the valve inside the adjuster bolt. */
export const n205 = () => moved(combine([
  revolve([[0, -290], [14, -290], [16, -288], [16, -272], [21, -272], [21, -268.05], [12.9, -268.05], [12.9, -262], [3, -261.5], [3, -257.05], [0, -257.05]], 'x', { segments: 56, finish: 0.2 }),
  aim(plug(13, 10, 16), [-281, 15, 0], [-281, 60, 0]),
]), 0, coilAt[1], coilAt[0])

// ------------------------------------------------------------ castings around the chains
/** Walls of the chain room between two heights: a rim towards the covers and a wall at the back. */
export function chainRoom(from: number, to: number, screws: readonly Point[], end: number, holes: readonly Outline[] = []): BufferGeometry[] {
  const region = between(from, to)
  return [
    extrude(trace(overlap(caseWall, region), face), 'x', X.caseFront, end, { chamferStart: 0.5, finish: (p, n) => (n.x < -0.8 && p.x < X.caseFront + 1 ? 1 : 0) }),
    extrude(trace(overlap(holes.length ? cut(caseOuter, ...holes) : caseOuter, region), face), 'x', end - 5.5, end),
    ...screws.map((p) => extrude(trace(overlap(circle(...p, 7.5), region), face), 'x', X.caseFront, end - 1, { chamferStart: 0.5, finish: (q, n) => (n.x < -0.8 && q.x < X.caseFront + 1 ? 1 : 0) })),
  ]
}
/** Threads for the screws of a cover */
export const coverThreads = (screws: readonly Point[]) => screws.map(([z, y]) => moved(rod('x', 3.05, X.caseFront - 2, X.caseFront + 20, 0, 1, 24), 0, y, z))
