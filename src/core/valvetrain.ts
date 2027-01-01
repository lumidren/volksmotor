/**
 * Valve drive with a roller finger: cam, roller, finger, valve.
 * Everything lies in one plane, given as [z, y]. No state, no Three.js.
 */
export type Vec = readonly [number, number]

const RAD = Math.PI / 180
const turn = ([z, y]: Vec, a: number): Vec => {
  // Positive turns +y towards +z, the way the crankshaft and camshafts run
  const c = Math.cos(a)
  const s = Math.sin(a)
  return [z * c + y * s, y * c - z * s]
}
const add = (a: Vec, b: Vec): Vec => [a[0] + b[0], a[1] + b[1]]
const sub = (a: Vec, b: Vec): Vec => [a[0] - b[0], a[1] - b[1]]
const dot = (a: Vec, b: Vec): number => a[0] * b[0] + a[1] * b[1]

export interface ValveDrive {
  cam: Vec
  baseRadius: number
  rollerRadius: number
  /** Where the finger rests on the lifter */
  pivot: Vec
  roller: Vec
  /** End of the valve stem when closed, and the direction of the stem away from the cylinder */
  tip: Vec
  axis: Vec
  /** Radius of the rounded pad that presses on the stem */
  padRadius: number
  maxLift: number
  /** How long the valve is open, in crank degrees */
  duration: number
}

/** Valve lift for a crank angle measured from the point of full lift. */
export function valveLift(fromPeak: number, { maxLift, duration }: Pick<ValveDrive, 'maxLift' | 'duration'>): number {
  const d = Math.abs(((((fromPeak + 360) % 720) + 720) % 720) - 360)
  if (d >= duration / 2) return 0
  const c = Math.cos((Math.PI * d) / duration)
  // A cosine with soft ends, so the valve is not thrown open or slammed shut
  return maxLift * c * c * (1 - 0.18 * (1 - c) * (1 - c))
}

/** Angle the finger has turned for a given lift, in radians. */
export function fingerAngle(lift: number, d: ValveDrive): number {
  const pad = sub(add(d.tip, [d.axis[0] * d.padRadius, d.axis[1] * d.padRadius]), d.pivot)
  const height = (a: number) => dot(sub(turn(pad, a), pad), d.axis) + lift
  const side = d.tip[0] > d.pivot[0] ? 1 : -1
  let a = (side * lift) / Math.hypot(...pad)
  for (let i = 0; i < 12; i++) {
    const h = 1e-6
    const now = height(a)
    if (Math.abs(now) < 1e-10) break
    a -= (now * h) / (height(a + h) - now)
  }
  return a
}

/** Centre of the roller for a given lift. */
export const rollerAt = (lift: number, d: ValveDrive): Vec => add(d.pivot, turn(sub(d.roller, d.pivot), fingerAngle(lift, d)))

/**
 * Outline of the cam lobe around the camshaft centre, for a lobe whose full lift
 * comes at camshaft angle 0. It is the path of the roller as the cam sees it,
 * moved in by the roller radius, so cam and roller always touch.
 */
export function camProfile(d: ValveDrive, steps = 240): Vec[] {
  const path: Vec[] = Array.from({ length: steps }, (_, i) => {
    const camDegrees = (i * 360) / steps
    return turn(sub(rollerAt(valveLift(camDegrees * 2, d), d), d.cam), -camDegrees * RAD)
  })
  return path.map((p, i) => {
    const a = path[(i + steps - 1) % steps]!
    const b = path[(i + 1) % steps]!
    const t = sub(b, a)
    const length = Math.hypot(...t)
    let n: Vec = [t[1] / length, -t[0] / length]
    if (dot(n, p) > 0) n = [-n[0], -n[1]]
    return add(p, [n[0] * d.rollerRadius, n[1] * d.rollerRadius])
  })
}
