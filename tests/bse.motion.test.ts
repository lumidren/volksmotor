import { describe, expect, it } from 'vitest'
import { clearanceCc, displacementCc, firingAngle, pinHeight } from '../src/core/kinematics'
import { camProfile, fingerAngle, rollerAt, valveLift } from '../src/core/valvetrain'
import { chamberShape, roof } from '../src/engines/bse/build/chamber'
import { coolantPump, crankThrowOffset, layout as L, oilPump, retainerTop, springOffset, springRoom, top, toothed, type ValveSide } from '../src/engines/bse/build/layout'
import { chamberVolume, crownHeight, dishDepth } from '../src/engines/bse/build/piston'
import { dim } from '../src/engines/bse/facts'

const sides = [top.intake, top.exhaust]

/** Smallest upright distance between an open valve and the piston crown. */
function gap(v: ValveSide, cylinder: number, crank: number): number {
  const lift = valveLift(crank - firingAngle(cylinder, L.firingOrder) - 360 - v.peak, v.drive)
  const crown = pinHeight(crank + crankThrowOffset(cylinder), L.crankRadius, L.rodLength) + L.pinToCrown
  let least = Infinity
  for (let r = 0; r <= v.radius; r += 2) {
    for (let a = 0; a < 360; a += 15) {
      const x = v.x + r * Math.cos((a * Math.PI) / 180)
      const z = top.valveZ + r * Math.sin((a * Math.PI) / 180)
      if (Math.hypot(x, z) <= L.pistonRadius) least = Math.min(least, v.faceY - lift - crown - crownHeight(x, z, dishDepth))
    }
  }
  return least
}

describe('BSE: engine size', () => {
  it('bore, stroke and four cylinders give the stated displacement', () => {
    expect(Math.abs(displacementCc(dim('bore'), dim('stroke'), 4) - dim('displacement'))).toBeLessThan(1)
  })
  it('the combustion chamber has the volume that the documented compression ratio needs', () => {
    expect(Math.abs(chamberVolume(dishDepth) - clearanceCc(dim('bore'), dim('stroke'), dim('compression')))).toBeLessThan(0.1)
  })
  it('the chamber reaches around both valves', () => {
    expect(roof).toBeGreaterThan(0)
    for (const v of sides) expect(chamberShape(v.x, top.valveZ)).toBeLessThan(-v.radius + 1)
  })
})

describe('BSE: valves', () => {
  it('never touch a piston while the belt is right', () => {
    for (const v of sides) for (let d = 0; d < 720; d++) expect(gap(v, 1, d), `${v.name} at ${d}°`).toBeGreaterThan(0.4)
  })
  it('would hit a piston that stands at the top if the belt broke, as the page says', () => {
    for (const v of sides) {
      let least = Infinity
      for (let a = 0; a < 360; a += 5) {
        const x = v.x + v.radius * Math.cos((a * Math.PI) / 180)
        const z = top.valveZ + v.radius * Math.sin((a * Math.PI) / 180)
        if (Math.hypot(x, z) <= L.pistonRadius) least = Math.min(least, v.faceY - v.drive.maxLift - (L.crankRadius + L.rodLength + L.pinToCrown) - crownHeight(x, z, dishDepth))
      }
      expect(least, v.name).toBeLessThan(0)
    }
  })
  it('open fully at the stated angle and are shut on the power stroke', () => {
    for (const v of sides) {
      expect(valveLift(0, v.drive)).toBeCloseTo(v.drive.maxLift, 9)
      for (let d = 5; d < 120; d++) expect(valveLift(d - 360 - v.peak, v.drive)).toBe(0)
    }
  })
  it('leave the springs room for more than their closed length', () => {
    for (const v of sides) {
      expect(springRoom(v) - v.drive.maxLift).toBeGreaterThan(5.6 * 2.9)
      expect(retainerTop(v)).toBeGreaterThan(springOffset)
    }
  })
})

describe('BSE: camshaft', () => {
  it('touches the roller at every angle', () => {
    for (const { drive: d } of sides) {
      const cam = camProfile(d, 720)
      for (let c = 0; c < 360; c += 5) {
        const roller = rollerAt(valveLift(c * 2, d), d)
        const a = (c * Math.PI) / 180
        const nearest = Math.min(...cam.map(([z, y]) => Math.hypot(d.cam[0] + z * Math.cos(a) + y * Math.sin(a) - roller[0], d.cam[1] + y * Math.cos(a) - z * Math.sin(a) - roller[1])))
        expect(nearest).toBeCloseTo(d.rollerRadius, 2)
      }
      expect(fingerAngle(0, d)).toBeCloseTo(0, 9)
    }
  })
})

describe('BSE: belt and chain', () => {
  it('turn the camshaft at exactly half speed', () => {
    expect(dim('cam-teeth')).toBe(2 * dim('crank-teeth'))
  })
  it('have a toothed belt that is exactly as long as its way', () => {
    expect(Math.abs(toothed.path.length - dim('belt-teeth') * dim('belt-pitch'))).toBeLessThan(0.01)
  })
  it('have an oil pump chain with an even number of links that is exactly as long as its way', () => {
    expect(oilPump.links % 2).toBe(0)
    expect(Math.abs(oilPump.path.length - oilPump.links * 8)).toBeLessThan(0.01)
  })
  it('have the coolant pump inside the belt', () => {
    expect(coolantPump.z).toBeGreaterThan(0)
  })
})
