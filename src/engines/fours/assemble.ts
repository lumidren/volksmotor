import type { BufferGeometry } from 'three'
import type { Assembly } from '../../core/assembly'
import { camAngle, pinHeight, rodLean } from '../../core/kinematics'
import { fingerAngle, valveLift } from '../../core/valvetrain'
import { crankThrowOffset, type Four } from './layout'
import { peakOf } from './valvetrain'

const RAD = Math.PI / 180
/** Shapes that both 2.0 litre engines have under the same name. */
export const common = [
  'block', 'blockInside', 'crankshaft', 'mainCap', 'mainCapBolts', 'mainShells', 'rod', 'rodCap', 'rodBolts', 'rodShells', 'piston', 'pin', 'clips', 'ringTop', 'ringSecond', 'ringOil',
  'headGasket', 'head', 'headInside', 'headCylinder', 'headBolts', 'camFrame', 'camFrameBolts', 'intakeValve', 'exhaustValve', 'intakeSpring', 'exhaustSpring', 'intakeRetainer', 'exhaustRetainer',
  'intakeLifter', 'exhaustLifter', 'intakeFinger', 'exhaustFinger', 'intakeCamshaft', 'exhaustCamshaft',
] as const
export type Common = Record<(typeof common)[number], BufferGeometry>

/** Puts block, crank drive, head and valves together. Returns the turning groups and the function that moves them. */
export function addCore(A: Assembly, L: Four, shapes: Common) {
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
    const rod = A.group(L.cylinderX(c))
    const piston = A.group(L.cylinderX(c))
    add(`rod-${c}`, shapes.rod, 'rodSteel', 'rods', rod)
    add(`rod-cap-${c}`, shapes.rodCap, 'rodSteel', 'rod-caps', rod)
    add(`rod-bolts-${c}`, shapes.rodBolts, 'boltSteel', 'bolts', rod)
    add(`rod-shells-${c}`, shapes.rodShells, 'bearingMetal', 'shells', rod)
    add(`piston-${c}`, shapes.piston, 'pistonAluminium', 'pistons', piston)
    add(`piston-pin-${c}`, shapes.pin, 'polishedSteel', 'pins', piston)
    add(`pin-clips-${c}`, shapes.clips, 'boltSteel', 'bolts', piston)
    add(`ring-top-${c}`, shapes.ringTop, 'castIron', 'rings', piston, false)
    add(`ring-second-${c}`, shapes.ringSecond, 'castIron', 'rings', piston, false)
    add(`ring-oil-${c}`, shapes.ringOil, 'castIron', 'rings', piston, false)
    return { rod, piston, offset: crankThrowOffset(c) }
  })

  add('head-gasket', shapes.headGasket, 'gasketSteel', 'gaskets')
  add('cylinder-head', shapes.head, 'castAluminium', 'head')
  A.inside('cylinder-head', shapes.headInside, 'castAluminium')
  A.inside('cylinder-head', shapes.headCylinder, 'castAluminium', L.cylinders.map((c) => L.cylinderX(c)))
  add('head-bolts', shapes.headBolts, 'boltSteel', 'bolts', A.root, false)
  add('camshaft-frame', shapes.camFrame, 'castAluminium', 'cam-housing')
  add('camshaft-frame-bolts', shapes.camFrameBolts, 'boltSteel', 'bolts', A.root, false)

  const cams = { intake: A.group(0, L.camY, L.camZ), exhaust: A.group(0, L.camY, -L.camZ) }
  const train = [L.intake, L.exhaust].flatMap((v) => L.cylinders.flatMap((c) => (['a', 'b'] as const).map((letter, i) => {
    const id = `${c}${letter}`
    const x = L.cylinderX(c) + (i * 2 - 1) * v.x
    const fixed = A.group(x, v.faceY, v.faceZ)
    fixed.rotation.x = v.s * v.tilt
    const moving = A.group(0, 0, 0, fixed)
    add(`${v.name}-valve-${id}`, shapes[`${v.name}Valve`], 'valveSteel', 'valves', moving, false)
    add(`${v.name}-retainer-${id}`, shapes[`${v.name}Retainer`], 'polishedSteel', 'retainers', moving, false)
    const spring = add(`${v.name}-spring-${id}`, shapes[`${v.name}Spring`], 'springSteel', 'springs', fixed, false)
    spring.position.y = v.seat + 0.05
    const lifter = add(`${v.name}-lifter-${id}`, shapes[`${v.name}Lifter`], 'polishedSteel', 'pins', A.root, false)
    lifter.position.set(x, v.drive.pivot[1], v.drive.pivot[0])
    lifter.rotation.x = v.s * v.lifterLean
    const finger = A.group(x, v.drive.pivot[1], v.drive.pivot[0])
    add(`${v.name}-follower-${id}`, shapes[`${v.name}Finger`], 'rodSteel', 'followers', finger, false).position.set(0, -v.drive.pivot[1], -v.drive.pivot[0])
    return { v, moving, spring, finger, peak: peakOf(L, c, v) }
  })))
  add('inlet-camshaft', shapes.intakeCamshaft, 'forgedSteel', 'camshafts', cams.intake)
  add('exhaust-camshaft', shapes.exhaustCamshaft, 'forgedSteel', 'camshafts', cams.exhaust)

  const move = (degrees: number, advance: number) => {
    crank.rotation.x = degrees * RAD
    for (const { rod, piston, offset } of sets) {
      const own = degrees + offset
      rod.position.y = L.crankRadius * Math.cos(own * RAD)
      rod.position.z = L.crankRadius * Math.sin(own * RAD)
      rod.rotation.x = -rodLean(own, L.crankRadius, L.rodLength)
      piston.position.y = pinHeight(own, L.crankRadius, L.rodLength)
    }
    cams.intake.rotation.x = camAngle(degrees, advance) * RAD
    cams.exhaust.rotation.x = camAngle(degrees) * RAD
    for (const { v, moving, spring, finger, peak } of train) {
      const lift = valveLift(degrees + (v.name === 'intake' ? advance * 2 : 0) - peak, v.drive)
      moving.position.y = -lift
      spring.scale.y = (v.springRoom - lift) / v.springRoom
      finger.rotation.x = fingerAngle(lift, v.drive)
    }
  }
  return { crank, cams, move }
}
