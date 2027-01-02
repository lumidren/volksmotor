import { Matrix4 } from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { expect, test } from 'vitest'
import type { BeltPath } from '../../src/core/belt'
import { clearanceCc, firingAngle, pinHeight } from '../../src/core/kinematics'
import { camProfile, fingerAngle, rollerAt, valveLift } from '../../src/core/valvetrain'
import { crankThrowOffset, type Four } from '../../src/engines/fours/layout'
import { pistonParts } from '../../src/engines/fours/piston'
import { loadExactModel } from '../model'

/** Valves, cams and pistons of a 2.0 litre engine. */
export function checkFour(name: string, L: Four, maxAdvance: number): void {
  const P = pistonParts(L)
  const sides = [L.intake, L.exhaust]
  test(`${name}: valves never touch a piston, at any degree and at both ends of the adjuster`, { timeout: 30000 }, () => {
    for (const v of sides) for (const advance of v.name === 'intake' ? [0, maxAdvance] : [0]) for (let d = 0; d < 720; d += 2) {
      const lift = valveLift(d + advance * 2 - firingAngle(1, L.firingOrder) - 360 - v.peak, v.drive)
      const crown = pinHeight(d + crankThrowOffset(1), L.crankRadius, L.rodLength) + L.pinToCrown
      if (crown < L.deck - 30) continue
      for (let r = 2; r <= v.radius; r += 2) for (let a = 0; a < 360; a += 15) {
        const w = r * Math.sin((a * Math.PI) / 180)
        const x = v.x + r * Math.cos((a * Math.PI) / 180)
        const z = v.faceZ + w * Math.cos(v.tilt) - v.s * Math.sin(v.tilt) * lift
        const y = v.faceY - v.s * w * Math.sin(v.tilt) - Math.cos(v.tilt) * lift
        if (Math.hypot(x, z) <= L.pistonRadius) expect(y - crown + P.sinkAt(x, z), `${v.name} at ${d}°, advance ${advance}°`).toBeGreaterThan(0.4)
      }
    }
  })
  test(`${name}: the chamber has the volume that the compression ratio needs`, () => {
    expect(Math.abs(P.volume() - clearanceCc(L.dim('bore'), L.stroke, L.dim('compression')))).toBeLessThan(0.1)
  })
  test(`${name}: valves are shut on the power stroke and the springs have room`, () => {
    for (const v of sides) {
      for (let d = 5; d < 120; d++) expect(valveLift(d - 360 - v.peak, v.drive)).toBe(0)
      expect(v.springRoom - v.drive.maxLift).toBeGreaterThan(5.8 * 2.9)
      expect(fingerAngle(0, v.drive)).toBeCloseTo(0, 9)
    }
  })
  test(`${name}: every cam touches its roller at every angle`, () => {
    for (const { drive: d } of sides) {
      const cam = camProfile(d, 720)
      for (let c = 0; c < 360; c += 10) {
        const roller = rollerAt(valveLift(c * 2, d), d)
        const a = (c * Math.PI) / 180
        expect(Math.min(...cam.map(([z, y]) => Math.hypot(d.cam[0] + z * Math.cos(a) + y * Math.sin(a) - roller[0], d.cam[1] + y * Math.cos(a) - z * Math.sin(a) - roller[1])))).toBeCloseTo(d.rollerRadius, 1)
      }
    }
  })
}

/** A belt or chain: whole number of pitches, and teeth that stay in their gaps while everything turns. */
export function checkDrive(name: string, drive: { path: BeltPath; pitch: number; count: number }, wheels: readonly { name: string; centre: readonly [number, number]; radius: number; teeth: number; phase: number; offset: 0 | 0.5 }[]): void {
  test(`${name}: has a whole number of pitches and keeps time with its wheels`, () => {
    expect(Number.isInteger(drive.count)).toBe(true)
    expect(drive.path.length).toBeCloseTo(drive.count * drive.pitch, 3)
    for (const w of wheels) {
      expect(w.radius * 2 * Math.PI).toBeCloseTo(w.teeth * drive.pitch, 9)
      for (let d = 0; d < 720; d += 37) {
        const moved = (d / 360) * wheels[0]!.teeth * drive.pitch
        for (let i = 0; i < drive.count; i++) {
          const { point } = drive.path.at(i * drive.pitch + moved)
          if (Math.abs(Math.hypot(point[0] - w.centre[0], point[1] - w.centre[1]) - w.radius) > 1e-6) continue
          const own = Math.atan2(point[0] - w.centre[0], point[1] - w.centre[1]) - w.phase - moved / w.radius
          const away = (own * w.teeth) / (2 * Math.PI)
          // A chain has its pins between the teeth, a belt has its joints there and its teeth in the gaps
          expect(Math.abs(away - Math.floor(away) - 0.5), `${w.name} at ${d}°`).toBeLessThan(1e-3)
        }
      }
    }
  })
}

/** Gears that mesh may touch, but not run into each other. */
export function checkGears(engine: string, pairs: readonly (readonly [string, string])[], step: number): void {
  test(`${engine.toUpperCase()}: gears mesh without running into each other`, { timeout: 30000 }, () => {
    const model = loadExactModel(engine)
    const hits = new Set<string>()
    for (let d = 0; d < 360; d += step) {
      model.pose(d)
      model.root.updateMatrixWorld(true)
      for (const [a, b] of pairs) {
        const [A, B] = [a, b].map((id) => model.parts.find((p) => p.id === id)!.mesh) as [typeof model.parts[0]['mesh'], typeof model.parts[0]['mesh']]
        const tree = new MeshBVH(A.geometry)
        B.geometry.boundsTree ??= new MeshBVH(B.geometry)
        if (tree.intersectsGeometry(B.geometry, new Matrix4().copy(A.matrixWorld).invert().multiply(B.matrixWorld))) hits.add(`${a} and ${b}`)
      }
    }
    expect([...hits]).toEqual([])
  })
}
