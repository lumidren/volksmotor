import type { BufferGeometry } from 'three'
import type { Assembly } from '../../core/assembly'
import { rodParts, shellPair } from '../../core/parts/rod'
import { fingerAngle, valveLift } from '../../core/valvetrain'
import { vrBlock, type VrBlockSpec } from './block'
import { vrCrank, type VrCrankEnds } from './crank'
import { vrHead, type VrHeadSpec } from './head'
import type { Side, Vr } from './layout'
import { vrPiston } from './piston'
import type { VrPorts } from './ports'
import { peakOf, valveShapes, vrCamshaft } from './valvetrain'

const RAD = Math.PI / 180
function once<T>(make: () => T): () => T {
  let made: T | undefined
  return () => (made ??= make())
}
export interface VrSpec {
  block: VrBlockSpec
  crank: VrCrankEnds
  head: VrHeadSpec
  shafts: Record<'intake' | 'exhaust', Parameters<typeof vrCamshaft>[2]>
}

/** Builders for the shapes that both VR6 engines have under the same name. */
export function vrBuilders(L: Vr, P: VrPorts, S: VrSpec) {
  const block = once(vrBlock(L, S.block))
  const crank = vrCrank(L, S.crank)
  const rod = rodParts({ length: L.rodLength, half: 10.3, bore: L.bigEndBore, pinRadius: L.pinRadius, boltZ: 34.4, thread: 8, threadDepth: 22 })
  const piston = vrPiston(L)
  const rings = once(piston.rings)
  const head = vrHead(L, P, S.head)
  const casting = once(head.head)
  const V = L.valves
  const [inNear, inFar, exNear, exFar] = [V.intake[1], V.intake[-1], V.exhaust[-1], V.exhaust[1]].map((v) => valveShapes(v!)) as [ReturnType<typeof valveShapes>, ReturnType<typeof valveShapes>, ReturnType<typeof valveShapes>, ReturnType<typeof valveShapes>]
  return {
    block: () => block().shell, blockInside: () => block().inside, crankshaft: crank.crankshaft, mainCap: crank.mainCap, mainCapBolts: crank.mainCapBolts, mainShells: () => shellPair(L.mainRadius + L.oilGap, L.mainBore - 0.02, 16),
    rod: rod.rod, rodCap: rod.cap, rodBolts: rod.bolts, rodShells: () => shellPair(L.crankpinRadius + L.oilGap, L.bigEndBore - 0.02, 16),
    piston: piston.piston, pin: piston.pin, clips: piston.clips, ringTop: () => rings()[0]!, ringSecond: () => rings()[1]!, ringOil: () => rings()[2]!,
    headGasket: head.gasket, head: () => casting().shell, headInside: () => casting().inside, headCylinderNear: () => head.cylinder(1), headCylinderFar: () => head.cylinder(-1), headBolts: head.bolts,
    inletCaps: () => head.caps(1), exhaustCaps: () => head.caps(-1), inletCapScrews: () => head.capScrews(1), exhaustCapScrews: () => head.capScrews(-1),
    intakeShortValve: inNear.valve, intakeLongValve: inFar.valve, exhaustShortValve: exNear.valve, exhaustLongValve: exFar.valve, valveSpring: inNear.spring,
    intakeShortRetainer: inNear.retainer, intakeLongRetainer: inFar.retainer, exhaustShortRetainer: exNear.retainer, exhaustLongRetainer: exFar.retainer, lifter: inNear.lifter,
    intakeShortFinger: inNear.finger, intakeLongFinger: inFar.finger, exhaustShortFinger: exNear.finger, exhaustLongFinger: exFar.finger,
    intakeCamshaft: () => vrCamshaft(L, 'intake', S.shafts.intake), exhaustCamshaft: () => vrCamshaft(L, 'exhaust', S.shafts.exhaust),
  } satisfies Record<string, () => BufferGeometry>
}
export type VrCommon = Record<keyof ReturnType<typeof vrBuilders>, BufferGeometry>

/** Puts block, crank drive, head and valves together. Returns the turning groups and the function that moves them. */
export function addVrCore(A: Assembly, L: Vr, shapes: VrCommon) {
  const { add } = A
  add('cylinder-block', shapes.block, 'castIron', 'block')
  A.inside('cylinder-block', shapes.blockInside, 'castIron')
  const crank = A.group()
  add('crankshaft', shapes.crankshaft, 'forgedSteel', 'crank', crank)
  L.mainX.forEach((x, i) => {
    add(`main-cap-${i + 1}`, shapes.mainCap, 'castIron', 'main-caps', A.root, false).position.x = x
    add(`main-cap-bolts-${i + 1}`, shapes.mainCapBolts, 'boltSteel', 'bolts', A.root, false).position.x = x
    add(`main-shells-${i + 1}`, shapes.mainShells, 'bearingMetal', 'shells', A.root, false).position.x = x
  })
  const sets = L.cylinders.map((c) => {
    const s = L.rowOf(c)
    const rod = A.group(L.cylinderX(c))
    const piston = A.group(L.cylinderX(c))
    piston.rotation.x = s * L.half
    /** The exhaust-side row has the same piston, turned half round */
    const turned = A.group(0, 0, 0, piston)
    turned.rotation.y = s > 0 ? 0 : Math.PI
    add(`rod-${c}`, shapes.rod, 'rodSteel', 'rods', rod)
    add(`rod-cap-${c}`, shapes.rodCap, 'rodSteel', 'rod-caps', rod)
    add(`rod-bolts-${c}`, shapes.rodBolts, 'boltSteel', 'bolts', rod)
    add(`rod-shells-${c}`, shapes.rodShells, 'bearingMetal', 'shells', rod)
    add(`piston-${c}`, shapes.piston, 'pistonAluminium', 'pistons', turned)
    add(`piston-pin-${c}`, shapes.pin, 'polishedSteel', 'pins', turned)
    add(`pin-clips-${c}`, shapes.clips, 'boltSteel', 'bolts', turned)
    add(`ring-top-${c}`, shapes.ringTop, 'castIron', 'rings', turned, false)
    add(`ring-second-${c}`, shapes.ringSecond, 'castIron', 'rings', turned, false)
    add(`ring-oil-${c}`, shapes.ringOil, 'castIron', 'rings', turned, false)
    return { c, rod, piston }
  })
  add('head-gasket', shapes.headGasket, 'gasketSteel', 'gaskets')
  add('cylinder-head', shapes.head, 'castAluminium', 'head')
  A.inside('cylinder-head', shapes.headInside, 'castAluminium')
  A.inside('cylinder-head', shapes.headCylinderNear, 'castAluminium', [2, 4, 6].map(L.cylinderX))
  A.inside('cylinder-head', shapes.headCylinderFar, 'castAluminium', [1, 3, 5].map(L.cylinderX))
  add('head-bolts', shapes.headBolts, 'boltSteel', 'bolts', A.root, false)
  const cams = { intake: A.group(0, L.camY, L.camZ), exhaust: A.group(0, L.camY, -L.camZ) }
  const train = (['intake', 'exhaust'] as const).flatMap((name) => L.cylinders.flatMap((c) => (['a', 'b'] as const).map((letter, i) => {
    const v = L.valves[name][L.rowOf(c) as Side]
    const size = v.long ? 'Long' : 'Short'
    const id = `${c}${letter}`
    const x = L.cylinderX(c) + (i * 2 - 1) * v.x
    const fixed = A.group(x, v.faceY, v.faceZ)
    fixed.rotation.x = v.tilt
    const moving = A.group(0, 0, 0, fixed)
    add(`${name}-valve-${id}`, shapes[`${name}${size}Valve`], 'valveSteel', 'valves', moving, false)
    add(`${name}-retainer-${id}`, shapes[`${name}${size}Retainer`], 'polishedSteel', 'retainers', moving, false)
    const spring = add(`${name}-spring-${id}`, shapes.valveSpring, 'springSteel', 'springs', fixed, false)
    spring.position.y = v.seat + 0.05
    const lifter = add(`${name}-lifter-${id}`, shapes.lifter, 'polishedSteel', 'pins', A.root, false)
    lifter.position.set(x, v.drive.pivot[1], v.drive.pivot[0])
    lifter.rotation.x = v.lean
    const finger = A.group(x, v.drive.pivot[1], v.drive.pivot[0])
    add(`${name}-follower-${id}`, shapes[`${name}${size}Finger`], 'rodSteel', 'followers', finger, false).position.set(0, -v.drive.pivot[1], -v.drive.pivot[0])
    return { v, moving, spring, finger, peak: peakOf(L, c, v) }
  })))
  add('inlet-camshaft', shapes.intakeCamshaft, 'forgedSteel', 'camshafts', cams.intake)
  add('exhaust-camshaft', shapes.exhaustCamshaft, 'forgedSteel', 'camshafts', cams.exhaust)
  add('inlet-camshaft-caps', shapes.inletCaps, 'castAluminium', 'cam-housing', A.root, false)
  add('exhaust-camshaft-caps', shapes.exhaustCaps, 'castAluminium', 'cam-housing', A.root, false)
  add('inlet-camshaft-cap-screws', shapes.inletCapScrews, 'boltSteel', 'bolts', A.root, false)
  add('exhaust-camshaft-cap-screws', shapes.exhaustCapScrews, 'boltSteel', 'bolts', A.root, false)

  const move = (degrees: number, advance: number) => {
    crank.rotation.x = degrees * RAD
    for (const { c, rod, piston } of sets) {
      const m = L.motion(c, degrees)
      rod.position.set(L.cylinderX(c), m.crankpin[1], m.crankpin[0])
      rod.rotation.x = m.rodTurn
      piston.position.set(L.cylinderX(c), m.small[1], m.small[0])
    }
    cams.intake.rotation.x = (degrees / 2 + advance) * RAD
    cams.exhaust.rotation.x = (degrees / 2) * RAD
    for (const { v, moving, spring, finger, peak } of train) {
      const lift = valveLift(degrees + (v.name === 'intake' ? advance * 2 : 0) - peak, v.drive)
      moving.position.y = -lift
      spring.scale.y = (v.springRoom - lift) / v.springRoom
      finger.rotation.x = fingerAngle(lift, v.drive)
    }
  }
  return { crank, cams, move }
}
