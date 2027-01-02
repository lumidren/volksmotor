import { Vector3 } from 'three'
import { expect, test } from 'vitest'
import { ahead as A, axles, behind as R, drive, strut, wheel } from '../src/cars/jetta5/build/layout'
import { frontPlace, rearPlace } from '../src/cars/jetta5/scene/linkage'
import { RACK, TRAVEL } from '../src/cars/jetta5/scene/assemble'

type P = readonly [number, number, number]
const v = (p: P) => new Vector3(...p)
const poses = [-1, -0.5, 0, 0.5, 1].flatMap((t) => [-1, 0, 1].map((s) => [t * TRAVEL, s * RACK] as const))
const front = (t: number, s: number) => frontPlace(t, s, drive.left, strut)

test('Jetta 5: every link of the front axle keeps its length at any travel and steering', () => {
  for (const [t, s] of poses) {
    const p = front(t, s)
    const now = (q: P) => v(q).applyMatrix4(p.wheel)
    const same = (out: P, into: Vector3, rest: P) => expect(now(out).distanceTo(into), `${t} ${s}`).toBeCloseTo(v(out).distanceTo(v(rest)), 2)
    same(A.ball, v(A.armFront), A.armFront)
    same(A.ball, v(A.armRear), A.armRear)
    same(A.tieEnd, v(A.rackEnd).add(new Vector3(s, 0, 0)), A.rackEnd)
    same(A.linkTop, v(A.barEnd).applyMatrix4(p.bar), A.barEnd)
    expect(v(A.ball).applyMatrix4(p.arm).distanceTo(now(A.ball))).toBeLessThan(0.05)
    expect(now(A.hub).y - A.hub[1]).toBeCloseTo(t, 2)
  }
})
test('Jetta 5: every link of the rear axle keeps its length, and the soft bush gives way by less than 6 mm', () => {
  for (const t of new Set(poses.map(([t]) => t))) {
    const p = rearPlace(t)
    for (const [out, into] of [[R.upperOut, R.upperIn], [R.tieOut, R.tieIn], [R.lowerOut, R.lowerIn]] as const) expect(v(out).applyMatrix4(p.wheel).distanceTo(v(into))).toBeCloseTo(v(out).distanceTo(v(into)), 2)
    expect(v(R.linkFoot).applyMatrix4(p.wheel).distanceTo(v(R.barEnd).applyMatrix4(p.bar))).toBeCloseTo(v(R.linkFoot).distanceTo(v(R.barEnd)), 2)
    expect(v(R.trailingBush).applyMatrix4(p.wheel).distanceTo(v(R.trailingBush)), String(t)).toBeLessThan(6)
  }
})
test('Jetta 5: the wheels stay nearly upright and straight, as on a real axle', () => {
  for (const t of [-TRAVEL, TRAVEL]) for (const m of [front(t, 0).wheel, rearPlace(t).wheel]) {
    const axis = new Vector3(1, 0, 0).transformDirection(m)
    expect(Math.abs(Math.asin(axis.y)) * 57.3, 'camber').toBeLessThan(4)
    expect(Math.abs(Math.asin(axis.z)) * 57.3, 'toe').toBeLessThan(1.5)
  }
})
test('Jetta 5: steering to one side turns both wheels the same way', () => {
  const angle = (rack: number) => Math.asin(new Vector3(1, 0, 0).transformDirection(front(0, rack).wheel).z) * 57.3
  // The right wheel is a mirror image: there the rack moves the other way
  expect(Math.sign(angle(RACK))).toBe(-Math.sign(angle(-RACK)))
  for (const a of [angle(RACK), angle(-RACK)]) expect(Math.abs(a)).toBeGreaterThan(18)
})
test('Jetta 5: tyres stand on the road, and the tracks are the documented ones', () => {
  expect(A.hub[1]).toBeGreaterThan(wheel.radius - 2)
  expect(axles.front.half * 2).toBe(1534)
  expect(axles.rear.half * 2).toBe(1512)
  expect(axles.front.z - axles.rear.z).toBe(2578)
})
