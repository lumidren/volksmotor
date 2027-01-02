import { expect, test } from 'vitest'
import { dim } from '../src/engines/ccz/facts'
import { balance as B, cams as C, coolantBelt as K, phase, pumpAt, pumpChain as P, shafts as S } from '../src/engines/ccz/build/drives'
import { layout as L } from '../src/engines/ccz/build/layout'
import { loadModel } from './model'
import { checkDrive, checkFour, checkGears } from './checks/fours'

type Drive = { path: typeof C.path; pitch: number; count: number }
const wheel = (d: Drive, name: string, centre: readonly [number, number], radius: number, teeth: number) => ({ name, centre, radius, teeth, phase: phase(d.path, d.count, d.pitch, [...centre], radius, teeth), offset: 0 as const })

checkFour('CCZ', L, dim('adjuster-range-cam'))
checkDrive('CCZ cam chain', C, [wheel(C, 'crankshaft', [0, 0], C.radius.crank, C.teeth.crank), ...[-1, 1].map((s) => wheel(C, `camshaft ${s}`, [s * L.camZ, L.camY], C.radius.cam, C.teeth.cam))])
checkDrive('CCZ balance shaft chain', B, [wheel(B, 'crankshaft', [0, 0], B.radius.crank, B.teeth.crank), wheel(B, 'shaft', S.exhaust, B.radius.exhaust, B.teeth.exhaust), wheel(B, 'idler', S.idler, B.radius.idler, B.teeth.idler)])
checkDrive('CCZ oil pump chain', P, [wheel(P, 'crankshaft', [0, 0], P.radius.crank, P.teeth.crank), wheel(P, 'oil pump', pumpAt, P.radius.pump, P.teeth.pump)])
checkDrive('CCZ coolant pump belt', K, [wheel(K, 'balance shaft', S.intake, K.radius.drive, K.teeth.drive), wheel(K, 'pump', K.pump, K.radius.pump, K.teeth.pump)])
checkGears('ccz', [['balance-idler', 'balance-shaft-gear'], ['oil-pump-gear-1', 'oil-pump-gear-2']], 7)

test('CCZ: camshafts turn at half speed, balance shafts at twice the speed and against each other', () => {
  expect(C.teeth.cam).toBe(2 * C.teeth.crank)
  expect(B.teeth.crank).toBe(2 * B.teeth.exhaust)
  const model = loadModel('ccz')
  const at = (d: number) => {
    model.pose(d)
    return ['crankshaft', 'exhaust-camshaft', 'inlet-camshaft', 'balance-shaft-1', 'balance-shaft-2'].map((id) => model.parts.find((p) => p.id === id)!.mesh.parent!.rotation.x)
  }
  const [a, b] = [at(0), at(10)]
  const speed = b.map((v, i) => (v - a[i]!) / (b[0]! - a[0]!))
  ;[1, 0.5, 0.5, 2, -2].forEach((s, i) => expect(speed[i]).toBeCloseTo(s, 9))
})
