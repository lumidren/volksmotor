import { Vector3, type BufferGeometry } from 'three'
import { aim, solidPipe, type Spot } from '../../../core/geometry/pipe'
import type { Point } from '../../../core/geometry/outline'
import { combine, moved, revolve, rod, tube, type Axis, type Finish } from '../../../core/geometry/solid'

/** Shapes that many parts of a running gear share. */
export const long = (a: Spot, b: Spot) => Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])
/** A point between two others, or beyond them */
export const between = (a: Spot, b: Spot, t: number): Spot => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
/** A point at a distance in millimetres from `a` towards `b` */
export const along = (a: Spot, b: Spot, d: number): Spot => between(a, b, d / long(a, b))
export const arm = (points: readonly Spot[], r: number | ((t: number) => number), segments = 20, finish: Finish = 0) => solidPipe(points, r, segments, finish)
/** Turned body whose axis runs from `a` towards `b`. Heights count from `a` */
export const turned = (profile: readonly Point[], a: Spot, b: Spot, finish: Finish = 0, segments = 40) => aim(revolve(profile, 'y', { segments, finish }), a, b)
export const ball = (at: Spot, r: number): BufferGeometry =>
  moved(revolve(Array.from({ length: 13 }, (_, i): Point => (i === 0 ? [0, -r] : i === 12 ? [0, r] : [r * Math.sin((i / 12) * Math.PI), -r * Math.cos((i / 12) * Math.PI)])), 'y', { segments: 28 }), ...at)
export const ring = (axis: Axis, at: Spot, inner: number, outer: number, width: number, finish: Finish = 0) => moved(tube(axis, inner, outer, -width / 2, width / 2, Math.min(1.5, width / 6), finish, 36), ...at)
export const pin = (axis: Axis, at: Spot, r: number, width: number, finish: Finish = 0) => moved(rod(axis, r, -width / 2, width / 2, 1, finish, 24), ...at)
/** Rubber bush with its steel sleeve */
export const bush = (axis: Axis, at: Spot, outer: number, width: number) => combine([ring(axis, at, 9, outer, width), ring(axis, at, 6, 9, width + 7, 1)])
/** Hexagon bolt through an eye: a head at one end and a nut at the other */
export const through = (axis: Axis, at: Spot, width: number, r = 6): BufferGeometry => {
  const head = (from: number, to: number) => moved(revolve([[0, from], [r * 1.75, from], [r * 1.75, to], [0, to]], axis, { segments: 6, finish: 1 }), ...at)
  return combine([pin(axis, at, r, width + 14, 1), head(-width / 2 - 12, -width / 2 - 1), head(width / 2 + 1, width / 2 + 11)])
}
/** Five places around the axis of a wheel */
export const five = (radius: number, start = 0.3): Point[] => Array.from({ length: 5 }, (_, k): Point => [radius * Math.sin(k * 1.256637 + start), radius * Math.cos(k * 1.256637 + start)])
/** Folded rubber boot: a profile along y from 0 to `length` */
export const folds = (length: number, from: number, to: number, count: number, depth = 5): Point[] => {
  const outside = Array.from({ length: count * 2 + 1 }, (_, i): Point => {
    const t = i / (count * 2)
    return [from + (to - from) * t + (i % 2 ? depth : 0), length * t]
  })
  return [[0, 0], ...outside, [0, length]]
}
export const spot = (v: Vector3): Spot => [v.x, v.y, v.z]
