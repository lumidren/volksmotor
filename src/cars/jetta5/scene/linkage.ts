import { Euler, Matrix4, Quaternion, Vector3 } from 'three'
import type { Spot } from '../../../core/geometry/pipe'
import { ahead as A, behind as R } from '../build/layout'

/**
 * Moves the wheels the way the links let them. Every link keeps its length: a small
 * solver finds the place of the wheel bearing housing for which that is true.
 */
const v = (p: Spot) => new Vector3(...p)
const one = new Vector3(1, 1, 1)

type Pose = [number, number, number, number, number, number]
/** Three steps in millimetres and three turns around a centre, in units of 100 mm at the rim */
const matrixOf = (p: readonly number[], centre: Vector3): Matrix4 =>
  new Matrix4().makeTranslation(centre.x + p[0]!, centre.y + p[1]!, centre.z + p[2]!)
    .multiply(new Matrix4().makeRotationFromEuler(new Euler(p[3]! / 100, p[4]! / 100, p[5]! / 100, 'YXZ')))
    .multiply(new Matrix4().makeTranslation(-centre.x, -centre.y, -centre.z))

/** Least squares in a few steps. The errors are nearly straight lines, so it always settles. */
function settle(centre: Vector3, errors: (m: Matrix4) => number[]): Matrix4 {
  const p: Pose = [0, 0, 0, 0, 0, 0]
  for (let round = 0; round < 12; round++) {
    const now = errors(matrixOf(p, centre))
    const slopes = p.map((_, k) => {
      const q = [...p]
      q[k]! += 0.01
      return errors(matrixOf(q, centre)).map((e, i) => (e - now[i]!) / 0.01)
    })
    const a = slopes.map((s, i) => [...slopes.map((o, j) => s.reduce((sum, e, n) => sum + e * o[n]!, 0) + (i === j ? 1e-9 : 0)), -s.reduce((sum, e, n) => sum + e * now[n]!, 0)])
    for (let i = 0; i < 6; i++) {
      let best = i
      for (let k = i + 1; k < 6; k++) if (Math.abs(a[k]![i]!) > Math.abs(a[best]![i]!)) best = k
      ;[a[i], a[best]] = [a[best]!, a[i]!]
      for (let k = 0; k < 6; k++) {
        if (k === i) continue
        const f = a[k]![i]! / a[i]![i]!
        for (let c = i; c < 7; c++) a[k]![c]! -= f * a[i]![c]!
      }
    }
    const step = a.map((row, i) => row[6]! / row[i]!)
    step.forEach((s, i) => (p[i]! += s))
    if (Math.hypot(...step) < 1e-7) break
  }
  return matrixOf(p, centre)
}

/** Moves a part that reaches from a to b, so that it reaches from `a1` towards `b1`. Springs also change their length. */
function carry(a: Vector3, b: Vector3, a1: Vector3, b1: Vector3, stretch = false): Matrix4 {
  const before = b.clone().sub(a)
  const after = b1.clone().sub(a1)
  const scale = after.length() / before.length()
  const turn = new Quaternion().setFromUnitVectors(before.normalize(), after.normalize())
  const m = new Matrix4().makeTranslation(a1.x, a1.y, a1.z).multiply(new Matrix4().makeRotationFromQuaternion(turn))
  if (stretch) {
    const up = new Matrix4().makeRotationFromQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), before))
    m.multiply(up).multiply(new Matrix4().makeScale(1, scale, 1)).multiply(up.clone().invert())
  }
  return m.multiply(new Matrix4().makeTranslation(-a.x, -a.y, -a.z))
}

/** Turns an anti-roll bar around its bearings until the coupling rod has its length again. */
function bar(clamp: Vector3, end: Vector3, rodEnd: Vector3, rodEndNow: Vector3): Matrix4 {
  const length = end.distanceTo(rodEnd)
  const turned = (angle: number) => new Matrix4().makeTranslation(0, clamp.y, clamp.z).multiply(new Matrix4().makeRotationX(angle)).multiply(new Matrix4().makeTranslation(0, -clamp.y, -clamp.z))
  const error = (angle: number) => end.clone().applyMatrix4(turned(angle)).distanceTo(rodEndNow) - length
  let angle = 0
  for (let i = 0; i < 30; i++) {
    const e = error(angle)
    angle -= Math.max(-0.2, Math.min(0.2, e / ((error(angle + 1e-4) - e) / 1e-4)))
  }
  return turned(angle)
}

const f = Object.fromEntries(Object.entries(A).map(([k, p]) => [k, v(p)])) as Record<keyof typeof A, Vector3>
const r = Object.fromEntries(Object.entries(R).map(([k, p]) => [k, v(p)])) as Record<keyof typeof R, Vector3>

/** What moves together at the front. */
export type FrontPlace = Record<'wheel' | 'arm' | 'rod' | 'spring' | 'trackRod' | 'link' | 'bar' | 'shaft' | 'hose', Matrix4>
export const hose = { body: v([540, 520, 60]), wheel: v([716, 366, 118]) }

/** `travel` lifts the wheel, `rack` moves the track rod away from the middle of the car. Both in millimetres, for one side. */
export function frontPlace(travel: number, rack: number, shaftFrom: Spot, seat: { spring: number; springEnd: number }): FrontPlace {
  const along = f.strutTop.clone().sub(f.strutFoot).normalize()
  const inner = f.rackEnd.clone().add(new Vector3(rack, 0, 0))
  const to = new Vector3()
  const wheel = settle(f.hub, (m) => {
    const ball = f.ball.clone().applyMatrix4(m)
    const axis = along.clone().transformDirection(m)
    const aside = f.strutTop.clone().sub(f.strutFoot.clone().applyMatrix4(m))
    aside.addScaledVector(axis, -aside.dot(axis))
    return [
      ball.distanceTo(f.armFront) - f.ball.distanceTo(f.armFront), ball.distanceTo(f.armRear) - f.ball.distanceTo(f.armRear),
      to.copy(f.tieEnd).applyMatrix4(m).distanceTo(inner) - f.tieEnd.distanceTo(f.rackEnd), aside.x, aside.y, aside.z, to.copy(f.hub).applyMatrix4(m).y - f.hub.y - travel,
    ]
  })
  const now = (p: Vector3) => p.clone().applyMatrix4(wheel)
  // The arm turns around the line through its two bushes
  const axis = f.armRear.clone().sub(f.armFront).normalize()
  const flat = (p: Vector3) => p.clone().sub(f.armFront).projectOnPlane(axis).normalize()
  const turn = new Quaternion().setFromUnitVectors(flat(f.ball), flat(now(f.ball)))
  const arm = new Matrix4().compose(f.armFront, turn, one).multiply(new Matrix4().makeTranslation(-f.armFront.x, -f.armFront.y, -f.armFront.z))
  const foot = now(f.strutFoot)
  const rod = carry(f.strutTop, f.strutFoot, f.strutTop, foot)
  const at = (d: number) => f.strutFoot.clone().addScaledVector(along, d)
  return {
    wheel, arm, rod, trackRod: carry(f.rackEnd, f.tieEnd, inner, now(f.tieEnd)),
    spring: carry(at(seat.spring), at(seat.springEnd), now(at(seat.spring)), at(seat.springEnd).applyMatrix4(rod), true),
    bar: bar(f.barClamp, f.barEnd, f.linkTop, now(f.linkTop)),
    link: carry(f.linkTop, f.barEnd, now(f.linkTop), f.barEnd.clone().applyMatrix4(bar(f.barClamp, f.barEnd, f.linkTop, now(f.linkTop)))),
    shaft: carry(f.shaft, v(shaftFrom), now(f.shaft), v(shaftFrom)), hose: carry(hose.body, hose.wheel, hose.body, now(hose.wheel), true),
  }
}

/** What moves together at the back. */
export type RearPlace = Record<'wheel' | 'trailing' | 'upper' | 'tie' | 'lower' | 'spring' | 'damper' | 'rod' | 'bar' | 'link', Matrix4>
export function rearPlace(travel: number): RearPlace {
  const to = new Vector3()
  const wheel = settle(r.hub, (m) => {
    const off = (out: Vector3, into: Vector3) => to.copy(out).applyMatrix4(m).distanceTo(into) - out.distanceTo(into)
    const links = [off(r.upperOut, r.upperIn), off(r.tieOut, r.tieIn), off(r.lowerOut, r.lowerIn), to.copy(r.hub).applyMatrix4(m).y - r.hub.y - travel]
    // The bush of the trailing arm is soft on purpose, so it gives way before the links do
    const bush = to.copy(r.trailingBush).applyMatrix4(m).sub(r.trailingBush).multiplyScalar(0.01)
    return [...links, bush.x, bush.y, bush.z]
  })
  const now = (p: Vector3) => p.clone().applyMatrix4(wheel)
  const lower = carry(r.lowerIn, r.lowerOut, r.lowerIn, now(r.lowerOut))
  const turn = bar(r.barClamp, r.barEnd, r.linkFoot, now(r.linkFoot))
  return {
    wheel, lower, trailing: carry(r.trailingEnd, r.trailingBush, now(r.trailingEnd), r.trailingBush), upper: carry(r.upperIn, r.upperOut, r.upperIn, now(r.upperOut)), tie: carry(r.tieIn, r.tieOut, r.tieIn, now(r.tieOut)),
    spring: carry(r.springTop, r.springFoot, r.springTop, r.springFoot.clone().applyMatrix4(lower), true), damper: carry(r.damperFoot, r.damperTop, now(r.damperFoot), r.damperTop), rod: carry(r.damperTop, r.damperFoot, r.damperTop, now(r.damperFoot)),
    bar: turn, link: carry(r.linkFoot, r.barEnd, now(r.linkFoot), r.barEnd.clone().applyMatrix4(turn)),
  }
}
