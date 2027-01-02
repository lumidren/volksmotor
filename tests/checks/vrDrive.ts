import { expect, test } from 'vitest'
import { clearanceCc, firingAngle } from '../../src/core/kinematics'
import { camProfile, fingerAngle, rollerAt, valveLift } from '../../src/core/valvetrain'
import { phase } from '../../src/engines/fours/phase'
import type { Vr } from '../../src/engines/vr6/layout'
import { vrPiston } from '../../src/engines/vr6/piston'
import type { VrChains } from '../../src/engines/vr6/places'
import { loadModel } from '../model'
import { checkDrive } from './fours'

/** Pistons, valves, cams and chains of a VR6. */
export function checkVr(engine: string, L: Vr, C: VrChains, maxAdvance: number): void {
  const name = engine.toUpperCase()
  const P = vrPiston(L)
  const all = (['intake', 'exhaust'] as const).flatMap((n) => ([1, -1] as const).map((s) => L.valves[n][s]))
  test(`${name}: each piston is at the top exactly when its cylinder fires`, () => {
    for (const c of L.cylinders) {
      const at = firingAngle(c, L.firingOrder)
      const top = L.motion(c, at).way
      expect(top).toBeCloseTo(L.topWay, 6)
      for (const d of [-6, -1, 1, 6]) expect(L.motion(c, at + d).way).toBeLessThan(top)
    }
  })
  test(`${name}: each piston moves by the stroke, or a little more because the cylinders stand beside the crankshaft`, () => {
    const ways = Array.from({ length: 720 }, (_, d) => L.motion(1, d / 2).way)
    const travel = Math.max(...ways) - Math.min(...ways)
    expect(travel).toBeGreaterThanOrEqual(L.stroke)
    expect(travel).toBeLessThan(L.stroke * 1.02)
  })
  test(`${name}: the chamber has the volume that the compression ratio needs`, () => {
    expect(Math.abs(P.volume() - clearanceCc(L.dim('bore'), L.stroke, L.dim('compression')))).toBeLessThan(0.15)
  })
  test(`${name}: valves never touch a piston, at any degree and at both ends of the adjuster`, { timeout: 30000 }, () => {
    for (const v of all) for (const advance of v.name === 'intake' ? [0, maxAdvance] : [0]) {
      const c = v.row > 0 ? 2 : 1
      for (let d = 0; d < 720; d += 2) {
        const lift = valveLift(d + advance * 2 - firingAngle(c, L.firingOrder) - 360 - v.peak, v.drive)
        const { crown } = L.motion(c, d)
        if (crown < L.deck - 30) continue
        for (let r = 2; r <= v.radius; r += 2) for (let a = 0; a < 360; a += 15) {
          const w = r * Math.sin((a * Math.PI) / 180)
          const x = v.x + r * Math.cos((a * Math.PI) / 180)
          const z = v.faceZ + w * Math.cos(v.tilt) - Math.sin(v.tilt) * lift
          const y = v.faceY - w * Math.sin(v.tilt) - Math.cos(v.tilt) * lift
          const across = (z - L.axisZ(v.row, crown)) * v.row
          // The crown is level in the engine. `top` is measured on the slanted piston, so its slope is taken out
          const sink = L.pinToCrown + across * Math.tan(L.half) - P.top(x, across)
          if (Math.hypot(x, across) <= L.pistonRadius) expect(y - crown + sink, `${v.name} row ${v.row} at ${d}°, advance ${advance}°`).toBeGreaterThan(0.4)
        }
      }
    }
  })
  test(`${name}: valves are shut on the power stroke, the springs have room and every cam touches its roller`, () => {
    for (const v of all) {
      for (let d = 5; d < 120; d++) expect(valveLift(d - 360 - v.peak, v.drive)).toBe(0)
      expect(v.springRoom - v.drive.maxLift).toBeGreaterThan(5.8 * 2.9)
      expect(fingerAngle(0, v.drive)).toBeCloseTo(0, 9)
      const { drive: d } = v
      const cam = camProfile(d, 720)
      for (let c = 0; c < 360; c += 10) {
        const roller = rollerAt(valveLift(c * 2, d), d)
        const a = (c * Math.PI) / 180
        expect(Math.min(...cam.map(([z, y]) => Math.hypot(d.cam[0] + z * Math.cos(a) + y * Math.sin(a) - roller[0], d.cam[1] + y * Math.cos(a) - z * Math.sin(a) - roller[1])))).toBeCloseTo(d.rollerRadius, 1)
      }
    }
  })
  const wheel = (run: VrChains['cams'], what: string, centre: readonly [number, number], radius: number, teeth: number) => ({ name: what, centre, radius, teeth, phase: phase(run.path, run.count, C.pitch, [...centre], radius, teeth), offset: 0 as const })
  checkDrive(`${name} lower chain`, { ...C.primary, pitch: C.pitch }, [wheel(C.primary, 'crankshaft', [0, 0], C.radius.crank, C.teeth.crank), wheel(C.primary, 'intermediate wheel', C.shaft, C.radius.big, C.teeth.big)])
  checkDrive(`${name} cam chain`, { ...C.cams, pitch: C.pitch }, [wheel(C.cams, 'intermediate wheel', C.shaft, C.radius.small, C.teeth.small), ...[-1, 1].map((s) => wheel(C.cams, `camshaft ${s}`, [s * L.camZ, L.camY], C.radius.cam, C.teeth.cam))])
  test(`${name}: camshafts turn at half the speed of the crankshaft, through both chains`, () => {
    expect((C.teeth.crank / C.teeth.big) * (C.teeth.small / C.teeth.cam)).toBeCloseTo(0.5, 12)
    const model = loadModel(engine)
    const at = (d: number) => {
      model.pose(d)
      return ['crankshaft', 'inlet-camshaft', 'exhaust-camshaft', 'intermediate-sprockets', 'inlet-adjuster-housing'].map((id) => model.parts.find((p) => p.id === id)!.mesh.parent!.rotation.x)
    }
    const [a, b] = [at(0), at(10)]
    const speed = b.map((v, i) => (v - a[i]!) / (b[0]! - a[0]!))
    ;[1, 0.5, 0.5, C.teeth.crank / C.teeth.big, 0.5].forEach((s, i) => expect(speed[i]).toBeCloseTo(s, 9))
  })
}
