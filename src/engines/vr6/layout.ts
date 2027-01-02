import { firingAngle, parseFiringOrder } from '../../core/kinematics'
import type { ValveDrive } from '../../core/valvetrain'

/**
 * Places in one of VW's VR6 engines. 1 unit is 1 mm. Origin: crank centre,
 * between cylinders 3 and 4. +X flywheel end, +Y up, +Z intake side, which is the
 * front of the car. Two staggered rows of cylinders lean outwards under one
 * flat head. Cylinders 2, 4 and 6 stand on the intake side.
 */
export interface VrFacts {
  dim(id: string): number
  text(id: string): string
}
const RAD = Math.PI / 180
/** Side of the engine: 1 is the intake side, -1 the exhaust side */
export type Side = 1 | -1

export interface VrValve {
  name: 'intake' | 'exhaust'
  /** Row of its cylinder. A camshaft works short valves in its own row and long ones in the other */
  row: Side
  long: boolean
  /** Distance of each valve from the middle of its cylinder, along the crank */
  x: number
  /** Angle of the stem from upright, positive when its upper end leans to the intake side */
  tilt: number
  faceY: number
  faceZ: number
  radius: number
  stem: number
  length: number
  drive: ValveDrive
  peak: number
  seat: number
  springRoom: number
  retainerTop: number
  /** Lean of the lifter, positive when its upper end leans to the intake side */
  lean: number
}

export function vrLayout({ dim, text }: VrFacts) {
  const stroke = dim('stroke')
  const crankRadius = stroke / 2
  const rodLength = dim('rod-length')
  const pinToCrown = dim('piston-pin-height')
  const half = (dim('v-angle') / 2) * RAD
  const offset = dim('crank-offset')
  const spacing = dim('cylinder-spacing')
  const mainRadius = dim('main-journal-diameter') / 2
  const crankpinRadius = dim('crankpin-diameter') / 2
  const shell = dim('bearing-shell-thickness')
  const oilGap = 0.03
  const firingOrder = parseFiringOrder(text('firing-order'))
  const cylinders = [1, 2, 3, 4, 5, 6] as const
  const cylinderX = (c: number) => (c - 3.5) * spacing
  const rowOf = (c: number): Side => (c % 2 === 0 ? 1 : -1)

  // ------------------------------------------------------------ cylinder axes
  /** Foot of a cylinder axis beside the crank centre, and its direction, as [z, y] */
  const foot = (s: Side) => [s * offset * Math.cos(half), -offset * Math.sin(half)] as const
  const up = (s: Side) => [s * Math.sin(half), Math.cos(half)] as const
  /** Middle of a cylinder at a height */
  const axisZ = (s: Side, y: number) => s * (offset / Math.cos(half) + y * Math.tan(half))
  /** Way of the pin along its axis at top dead centre, and the crank angle from upright at which it gets there */
  const topWay = Math.sqrt((crankRadius + rodLength) ** 2 - offset ** 2)
  const topAngle = (s: Side) => s * (half + Math.asin(offset / (crankRadius + rodLength)))
  const crownTop = foot(1)[1] + (topWay + pinToCrown) * Math.cos(half)
  const deck = crownTop + dim('crown-below-deck')
  /** Angle of each throw from upright at crank angle 0. The throws are not even, so that the cylinders fire evenly. */
  const throwAngle = (c: number) => topAngle(rowOf(c)) / RAD - firingAngle(c, firingOrder)
  /** Where crankpin and piston pin are */
  const motion = (c: number, degrees: number) => {
    const s = rowOf(c)
    const a = (degrees + throwAngle(c)) * RAD
    const pin = [crankRadius * Math.sin(a), crankRadius * Math.cos(a)] as const
    const [fz, fy] = foot(s)
    const [uz, uy] = up(s)
    const [dz, dy] = [pin[0] - fz, pin[1] - fy]
    const along = dz * uz + dy * uy
    const across = dz * uy - dy * uz
    const way = along + Math.sqrt(rodLength ** 2 - across ** 2)
    const small = [fz + uz * way, fy + uy * way] as const
    return { crankpin: pin, small, way, rodTurn: Math.atan2(small[0] - pin[0], small[1] - pin[1]), crown: fy + uy * (way + pinToCrown) }
  }

  const gasket = dim('head-gasket-thickness')
  const headBottom = deck + gasket
  const camY = headBottom + dim('camshaft-height')
  const camZ = dim('camshaft-spacing') / 2
  const rowZ = axisZ(1, headBottom)

  // ------------------------------------------------------------ valves, measured once and mirrored
  const base = dim('cam-base-radius')
  const roller = dim('roller-radius')
  const valve = (name: 'intake' | 'exhaust', row: Side): VrValve => {
    const s: Side = name === 'intake' ? 1 : -1
    const long = row !== s
    const key = name === 'intake' ? 'inlet' : 'exhaust'
    const size = long ? 'long' : 'short'
    const lean = dim(`${size}-valve-angle`) * RAD
    const length = dim(`${size}-valve-length`)
    /** Direction of the stem: short ones lean out on their own side, long ones lean across the middle */
    const axis = [s * Math.sin(lean), Math.cos(lean)] as const
    const faceZ = long ? row * (rowZ - dim('valve-row-offset')) : row * (rowZ + dim('valve-row-offset'))
    const faceY = headBottom + dim('valve-face-height')
    const tip = [faceZ + axis[0] * length, faceY + axis[1] * length] as const
    const pivot = long ? ([s * dim('long-pivot-z'), headBottom + dim('long-pivot-y')] as const) : ([s * dim('short-pivot-z'), headBottom + dim('short-pivot-y')] as const)
    const rollerZ = long ? camZ - dim('long-roller-inset') : camZ - dim('short-roller-inset')
    const inset = camZ - rollerZ
    const retainerTop = length - 7.6
    return {
      name, row, long, length, faceZ, faceY, retainerTop, seat: retainerTop - 4.2 - 33.5, springRoom: 33.45,
      x: dim('valve-spacing') / 2, tilt: s * lean, radius: dim(`${key}-valve-diameter`) / 2, stem: dim(`${key}-stem-diameter`) / 2,
      lean: s * dim(`${size}-lifter-angle`) * RAD, peak: name === 'intake' ? dim('inlet-peak') : -dim('exhaust-peak'),
      drive: {
        cam: [s * camZ, camY], baseRadius: base, rollerRadius: roller, pivot, tip, axis, padRadius: 6,
        roller: [s * rollerZ, camY - Math.sqrt((base + roller) ** 2 - inset ** 2)], maxLift: dim(`${key}-lift`), duration: dim(`${key}-duration`),
      },
    }
  }
  const valves = { intake: { 1: valve('intake', 1), [-1]: valve('intake', -1) }, exhaust: { 1: valve('exhaust', 1), [-1]: valve('exhaust', -1) } } as Record<'intake' | 'exhaust', Record<Side, VrValve>>

  // ------------------------------------------------------------ roof of the combustion chamber
  const slope = (v: VrValve, z: number) => v.faceY - headBottom - (z - v.faceZ) * Math.tan(v.tilt)
  /** Height of the roof above the bottom of the head, level with the closed valves of a row */
  const roofHeight = (s: Side, z: number) => Math.min(slope(valves.intake[s], z), slope(valves.exhaust[s], z))
  let ridge = rowZ
  for (let z = rowZ - 25; z <= rowZ + 25; z += 0.05) if (roofHeight(1, z) > roofHeight(1, ridge)) ridge = z

  return {
    dim, text, stroke, crankRadius, rodLength, pinToCrown, half, offset, spacing, mainRadius, crankpinRadius, shell, oilGap, firingOrder, cylinders, cylinderX, rowOf, foot, up, axisZ, throwAngle, motion, topWay,
    deck, gasket, headBottom, camY, camZ, rowZ, valves, roofHeight, ridge,
    boreRadius: dim('bore') / 2, pistonRadius: dim('bore') / 2 - dim('piston-play') / 2, pinRadius: dim('pin-diameter') / 2,
    mainX: [-3, -2, -1, 0, 1, 2, 3].map((i) => i * spacing),
    mainBore: mainRadius + oilGap + shell, bigEndBore: crankpinRadius + oilGap + shell, bulkhead: 9.5, mainHalf: 11, pinHalf: 10.6,
    /** Places between two cylinders, where the head bolts are */
    boltX: [-3, -2, -1, 0, 1, 2, 3].map((i) => i * spacing), boltZ: dim('head-bolt-offset'),
  }
}
export type Vr = ReturnType<typeof vrLayout>
