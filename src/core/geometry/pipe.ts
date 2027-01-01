import { BufferGeometry, CatmullRomCurve3, Matrix4, Quaternion, Vector3 } from 'three'
import { box, circleLoop, trace, withHoles, type Point } from './outline'
import { combine, drill, extrude, moved, revolve, sweep, type Finish } from './solid'

export type Spot = readonly [number, number, number]
const v = ([x, y, z]: Spot) => new Vector3(x, y, z)

/** Smooth path through points. */
export const curve = (points: readonly Spot[], steps = points.length * 4): Vector3[] =>
  new CatmullRomCurve3(points.map(v), false, 'centripetal').getSpacedPoints(steps)

/** The same path, a little longer at both ends. */
const longer = (path: readonly Vector3[], by: number): Vector3[] => {
  const first = path[0]!
  const last = path[path.length - 1]!
  return [
    first.clone().addScaledVector(path[1]!.clone().sub(first).normalize(), -by),
    ...path,
    last.clone().addScaledVector(last.clone().sub(path[path.length - 2]!).normalize(), by),
  ]
}

/** Room inside a pipe, for cutting. */
export const bore = (points: readonly Spot[], radius: number, beyond = 6, segments = 24): BufferGeometry => sweep(longer(curve(points), beyond), radius, segments)
export const solidPipe = (points: readonly Spot[], radius: number | ((t: number) => number), segments = 24, finish: Finish = 0, steps?: number): BufferGeometry =>
  sweep(curve(points, steps), radius, segments, finish)
/** Open pipe with a real wall. */
export const pipe = (points: readonly Spot[], outer: number, inner: number, segments = 24, finish: Finish = 0): BufferGeometry =>
  drill(solidPipe(points, outer, segments, finish), bore(points, inner, 6, segments))

/** Turns a shape built along +y so that it points from one place towards another. */
export const aim = (g: BufferGeometry, from: Spot, towards: Spot): BufferGeometry => {
  const d = v(towards).sub(v(from)).normalize()
  return g.applyMatrix4(new Matrix4().compose(v(from), new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), d), new Vector3(1, 1, 1)))
}

/** Hose clip: a band with its two ears. */
export const clip = (radius: number): BufferGeometry =>
  combine([
    revolve([[radius, -4], [radius + 1.1, -4], [radius + 1.1, 4], [radius, 4]], 'y', { segments: 32, finish: 0.5 }),
    moved(extrude(trace(box(-3, 3, -3, 3, 0.8), [-6, 6, -6, 6], 0.5), 'x', radius + 0.5, radius + 6), 0, 0, 0),
  ])

/** Electrical plug housing along +y, with a hollow end. */
export function plug(width: number, depth: number, height: number): BufferGeometry {
  const w = width / 2
  const d = depth / 2
  const bounds = [-w - 3, w + 3, -d - 3, d + 3] as const
  return combine([
    extrude(trace(box(-w, w, -d, d, 2), bounds, 0.6), 'y', 0, height * 0.45 + 0.1, { chamferStart: 0.6 }),
    extrude(withHoles(trace(box(-w, w, -d, d, 2), bounds, 0.6), [[[w - 1.6, d - 1.6], [-w + 1.6, d - 1.6], [-w + 1.6, -d + 1.6], [w - 1.6, -d + 1.6]] as Point[]]), 'y', height * 0.45, height, { chamferEnd: 0.4 }),
    ...[-1, 1].map((s) => moved(extrude([{ outer: circleLoop(0, 0, 0.7, 8), holes: [] }], 'y', height * 0.4, height * 0.8, { finish: 1 }), (s * w) / 2, 0, 0)),
  ])
}
