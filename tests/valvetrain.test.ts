import { describe, expect, it } from 'vitest'
import { pinHeight, firingAngle } from '../src/core/kinematics'
import { camProfile, fingerAngle, rollerAt, valveLift } from '../src/core/valvetrain'
import { dim } from '../src/engines/blf/facts'
import { crankThrowOffset, layout as L, springRoom, top, type ValveSide } from '../src/engines/blf/build/layout'
import { chamberVolume, crownGap, crownHeight } from '../src/engines/blf/build/piston'

const sides = [top.intake, top.exhaust]
const range = dim('adjuster-range-cam')

/** Smallest upright distance between an open valve and the piston crown. */
function gap(v: ValveSide, cylinder: number, crank: number, advance: number): number {
  const peak = firingAngle(cylinder, L.firingOrder) + 360 + v.peak
  const lift = valveLift(crank + (v.name === 'intake' ? advance * 2 : 0) - peak, v.drive)
  const crown = pinHeight(crank + crankThrowOffset(cylinder), L.crankRadius, L.rodLength) + L.pinToCrown
  let least = Infinity
  for (let r = 2; r <= v.radius; r += 2) {
    for (let a = 0; a < 360; a += 15) {
      const u = r * Math.cos((a * Math.PI) / 180)
      const w = r * Math.sin((a * Math.PI) / 180)
      const x = v.x + u
      const z = v.faceZ + w * Math.cos(top.tilt) - v.s * Math.sin(top.tilt) * lift
      const y = v.faceY - v.s * w * Math.sin(top.tilt) - Math.cos(top.tilt) * lift
      if (Math.hypot(x, z) > L.pistonRadius) continue
      least = Math.min(least, y - crown - crownHeight(x, z, crownGap))
    }
  }
  return least
}

describe('valves', () => {
  it('never touch a piston, at any degree and at both ends of the adjuster', { timeout: 30000 }, () => {
    for (const v of sides) {
      for (const advance of v.name === 'intake' ? [0, range] : [0]) {
        for (let d = 0; d < 720; d++) expect(gap(v, 1, d, advance), `${v.name} at ${d}°, advance ${advance}°`).toBeGreaterThan(0.4)
      }
    }
  })
  it('open fully at the stated angle and are shut on the power stroke', () => {
    for (const v of sides) {
      expect(valveLift(0, v.drive)).toBeCloseTo(v.drive.maxLift, 9)
      for (let d = 5; d < 120; d++) expect(valveLift(d - 360 - v.peak, v.drive)).toBe(0)
    }
  })
  it('leave the springs room for more than their closed length', () => {
    for (const v of sides) expect(springRoom(v) - v.drive.maxLift).toBeGreaterThan(5.6 * 2.9)
  })
})

describe('cams', () => {
  it('touch the roller at every angle', () => {
    for (const { drive: d } of sides) {
      const cam = camProfile(d, 720)
      for (let c = 0; c < 360; c += 5) {
        const roller = rollerAt(valveLift(c * 2, d), d)
        const a = (c * Math.PI) / 180
        const nearest = Math.min(
          ...cam.map(([z, y]) => Math.hypot(d.cam[0] + z * Math.cos(a) + y * Math.sin(a) - roller[0], d.cam[1] + y * Math.cos(a) - z * Math.sin(a) - roller[1])),
        )
        expect(nearest).toBeCloseTo(d.rollerRadius, 2)
      }
    }
  })
  it('fit through their bearings', () => {
    for (const { drive } of sides) expect(Math.max(...camProfile(drive).map((p) => Math.hypot(...p)))).toBeLessThan(18)
  })
  it('turn the finger back to rest when the valve is shut', () => {
    for (const { drive } of sides) expect(fingerAngle(0, drive)).toBeCloseTo(0, 9)
  })
})

describe('combustion chamber', () => {
  it('has the volume that the documented compression ratio needs', () => {
    expect(Math.abs(chamberVolume(crownGap) - 36.3)).toBeLessThan(0.1)
  })
})
