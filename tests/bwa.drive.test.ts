import { expect, test } from 'vitest'
import { dim } from '../src/engines/bwa/facts'
import { belt as B, camChain as C, phase, unit as U, unitChain as P } from '../src/engines/bwa/build/drives'
import { layout as L } from '../src/engines/bwa/build/layout'
import { loadModel } from './model'
import { checkDrive, checkFour, checkGears } from './checks/fours'

checkFour('BWA', L, dim('adjuster-range-cam'))
checkDrive('BWA toothed belt', B, ([['crankshaft', [0, 0], 'crank'], ['camshaft', B.centre.cam, 'cam'], ['coolant pump', B.centre.pump, 'pump']] as const).map(([name, centre, key]) => (
  { name, centre, radius: B.radius[key], teeth: B.teeth[key], phase: phase(B.path, B.count, B.pitch, [...centre], B.radius[key], B.teeth[key]), offset: 0 as const })))
checkDrive('BWA cam chain', C, [-1, 1].map((s) => ({ name: `camshaft ${s}`, centre: [s * L.camZ, L.camY] as const, radius: C.radius, teeth: C.teeth, phase: phase(C.path, C.count, C.pitch, [s * L.camZ, L.camY], C.radius, C.teeth), offset: 0 as const })))
checkDrive('BWA oil pump chain', P, ([['crankshaft', [0, 0], 'crank'], ['oil pump', U.pump, 'pump'], ['balance shafts', U.input, 'input']] as const).map(([name, centre, key]) => (
  { name, centre, radius: P.radius[key], teeth: P.teeth[key], phase: phase(P.path, P.count, P.pitch, [...centre], P.radius[key], P.teeth[key]), offset: 0 as const })))
checkGears('bwa', [['balance-drive-shaft', 'balance-shaft-1'], ['balance-shaft-1', 'balance-shaft-2'], ['oil-pump-inner-rotor', 'oil-pump-outer-rotor']], 7)

test('BWA: camshafts turn at half speed, balance shafts at twice the speed and against each other', () => {
  expect(B.teeth.cam).toBe(2 * B.teeth.crank)
  const model = loadModel('bwa')
  const turn = (id: string) => model.parts.find((p) => p.id === id)!.mesh.parent!.rotation.x
  const at = (d: number) => {
    model.pose(d)
    return ['crankshaft', 'exhaust-camshaft', 'inlet-camshaft', 'balance-shaft-1', 'balance-shaft-2'].map(turn)
  }
  const [a, b] = [at(0), at(10)]
  const speed = b.map((v, i) => (v - a[i]!) / (b[0]! - a[0]!))
  ;[1, 0.5, 0.5, -2, 2].forEach((s, i) => expect(speed[i]).toBeCloseTo(s, 9))
})
