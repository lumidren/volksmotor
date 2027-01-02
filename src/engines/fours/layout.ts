import { firingAngle, parseFiringOrder } from '../../core/kinematics'
import type { ValveDrive } from '../../core/valvetrain'

/**
 * Places in one of VW's 2.0 litre fours. 1 unit is 1 mm. Origin: crank centre,
 * midway between cylinders 2 and 3. +X flywheel end, +Y up, +Z intake side,
 * which is the front of the car. Every number comes from the facts of the engine.
 */
export interface FourFacts {
  dim(id: string): number
  text(id: string): string
}

export interface ValveSide {
  name: 'intake' | 'exhaust'
  /** Side of the engine: 1 is the intake, -1 the exhaust */
  s: -1 | 1
  /** Distance of each valve from the middle of its cylinder, along the crank */
  x: number
  tilt: number
  /** Middle of the valve face when closed */
  faceY: number
  faceZ: number
  radius: number
  stem: number
  length: number
  drive: ValveDrive
  /** Crank angle of full lift, counted from the top dead centre where the valves overlap */
  peak: number
  /** Distance along the valve from its face to the spring seat, and the height of the closed spring */
  seat: number
  springRoom: number
  /** The lifters lean towards the middle, away from the valve springs */
  lifterLean: number
  retainerTop: number
}

const RAD = Math.PI / 180

export function fourLayout({ dim, text }: FourFacts) {
  const spacing = dim('cylinder-spacing')
  const stroke = dim('stroke')
  const rodLength = dim('rod-length')
  const pinToCrown = dim('piston-pin-height')
  const mainRadius = dim('main-journal-diameter') / 2
  const crankpinRadius = dim('crankpin-diameter') / 2
  const shell = dim('bearing-shell-thickness')
  const oilGap = 0.03
  const deck = stroke / 2 + rodLength + pinToCrown
  const gasket = dim('head-gasket-thickness')
  const headBottom = deck + gasket
  const camY = headBottom + dim('camshaft-height')
  const camZ = dim('camshaft-spacing') / 2

  const side = (name: 'intake' | 'exhaust'): ValveSide => {
    const s = name === 'intake' ? 1 : -1
    const key = name === 'intake' ? 'inlet' : 'exhaust'
    const tilt = dim(`${key}-valve-angle`) * RAD
    const length = dim(`${key}-valve-length`)
    const faceZ = s * dim(`${key}-valve-offset`)
    const faceY = headBottom + dim('valve-face-height')
    const roller = dim('roller-radius')
    const base = dim('cam-base-radius')
    const axis = [s * Math.sin(tilt), Math.cos(tilt)] as const
    const tip = [faceZ + axis[0] * length, faceY + axis[1] * length] as const
    // The roller sits between the ball of the lifter and the valve, touching the cam from below
    const rollerZ = camZ - 9.6
    const pivot = [s * 26, tip[1] + 2.5] as const
    const retainerTop = length - 7.6
    const seat = retainerTop - 4.2 - 33.5
    return {
      name, s, tilt, length, faceZ, faceY, seat, retainerTop,
      x: dim('valve-spacing') / 2,
      radius: dim(`${key}-valve-diameter`) / 2,
      stem: dim(`${key}-stem-diameter`) / 2,
      springRoom: 33.45,
      lifterLean: dim('lifter-angle') * RAD,
      peak: name === 'intake' ? dim('inlet-peak') : -dim('exhaust-peak'),
      drive: {
        cam: [s * camZ, camY], baseRadius: base, rollerRadius: roller, pivot, tip, axis, padRadius: 6,
        roller: [s * rollerZ, camY - Math.sqrt((base + roller) ** 2 - 9.6 ** 2)],
        maxLift: dim(`${key}-lift`), duration: dim(`${key}-duration`),
      },
    }
  }
  const intake = side('intake')
  const exhaust = side('exhaust')

  // ------------------------------------------------------------ roof of the combustion chamber
  const slope = (v: ValveSide, z: number) => v.faceY - headBottom + v.s * (v.faceZ - z) * Math.tan(v.tilt)
  /** Height of the chamber roof above the bottom of the head. It lies level with the closed valves. */
  const roofHeight = (z: number) => Math.min(slope(intake, z), slope(exhaust, z))
  let ridge = 0
  for (let z = -15; z <= 15; z += 0.05) if (roofHeight(z) > roofHeight(ridge)) ridge = z

  return {
    dim, text, spacing, stroke, rodLength, pinToCrown, mainRadius, crankpinRadius, shell, oilGap, deck, gasket, headBottom, camY, camZ, intake, exhaust, roofHeight, ridge,
    crankRadius: stroke / 2,
    boreRadius: dim('bore-honed') / 2,
    pistonRadius: dim('piston-diameter') / 2,
    pinRadius: dim('pin-diameter') / 2,
    cylinders: [1, 2, 3, 4] as const,
    /** Cylinder 1 is at the pulley end. */
    cylinderX: (c: number) => (c - 2.5) * spacing,
    mainX: [-2, -1, 0, 1, 2].map((i) => i * spacing),
    /** Places between two cylinders and at both ends, where the head bolts are */
    boltX: [-2, -1, 0, 1, 2].map((i) => i * spacing),
    boltZ: dim('head-bolt-offset'),
    firingOrder: parseFiringOrder(text('firing-order')),
    mainBore: mainRadius + oilGap + shell,
    bigEndBore: crankpinRadius + oilGap + shell,
    bulkhead: 10.5,
    mainHalf: 12,
    pinHalf: 12.7,
    /** Oil drains on the exhaust side, between the cylinders */
    drainX: [-spacing, 0, spacing],
    drainZ: -68,
    /** Coolant rises into the head here, from the middle of each cylinder: clear of ports and bolts */
    waterHole: [34, 37] as const,
  }
}
export type Four = ReturnType<typeof fourLayout>

/** Cylinders 1 and 4 move together, and so do 2 and 3. */
export const crankThrowOffset = (cylinder: number): number => (cylinder === 1 || cylinder === 4 ? 0 : 180)

/** Height of a flat tappet above the camshaft, for a camshaft angle in radians. */
export const tappetHeight = (p: { base: number; lift: number; lobes: number }, angle: number) => p.base + p.lift * (0.5 + 0.5 * Math.cos(p.lobes * angle))

/** Crank angle at which a valve has its full lift */
export const peakOf = (L: Four, cylinder: number, v: ValveSide) => firingAngle(cylinder, L.firingOrder) + 360 + v.peak
