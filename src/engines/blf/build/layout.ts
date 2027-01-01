import { parseFiringOrder } from '../../../core/kinematics'
import type { ValveDrive } from '../../../core/valvetrain'
import { dim, text } from '../facts'

/**
 * Positions that follow from the facts. 1 unit is 1 mm.
 * Origin: crank centre, midway between cylinders 2 and 3.
 * +X flywheel end, +Y up, -Z intake side, +Z exhaust side.
 */
const spacing = dim('cylinder-spacing')
const stroke = dim('stroke')
const rodLength = dim('rod-length')
const crankRadius = stroke / 2

export const layout = {
  spacing,
  stroke,
  rodLength,
  crankRadius,
  boreRadius: dim('bore-honed') / 2,
  pistonRadius: dim('piston-diameter') / 2,
  pinToCrown: dim('piston-pin-height'),
  pinRadius: dim('pin-diameter') / 2,
  /** Top face of the block: the piston crown is level with it at top dead centre. */
  deck: crankRadius + rodLength + dim('piston-pin-height'),
  cylinders: [1, 2, 3, 4] as const,
  /** Cylinder 1 is at the pulley end. */
  cylinderX: (cylinder: number) => (cylinder - 2.5) * spacing,
  mainX: Array.from({ length: dim('main-bearings') }, (_, i) => (i - (dim('main-bearings') - 1) / 2) * spacing),
  firingOrder: parseFiringOrder(text('firing-order')),
  mainRadius: dim('main-journal-diameter') / 2,
  /** Basic size less the middle of VW's tolerance. */
  crankpinRadius: (dim('crankpin-diameter') - 0.03) / 2,
  shell: dim('bearing-shell-thickness'),
  /** Gap kept between a journal and its bearing, per side. */
  oilGap: 0.03,
  /** Half thickness of the block walls that hold the main bearings. */
  bulkhead: dim('main-journal-width') / 2 - 1.5,
  mainBoltZ: 38,
  /** Half length of the block casting between its end plates. */
  halfLength: 182,
} as const

export const mainBore = layout.mainRadius + layout.oilGap + layout.shell
export const bigEndBore = layout.crankpinRadius + layout.oilGap + layout.shell

/** Direction of each crank throw at crank angle 0: cylinders 1 and 4 up, 2 and 3 down. */
export const throwSign = (cylinder: number) => (cylinder === 1 || cylinder === 4 ? 1 : -1)

/** Crank angle between this cylinder's own top dead centre and that of cylinder 1. */
export const crankThrowOffset = (cylinder: number) => (throwSign(cylinder) > 0 ? 0 : 180)

/** Height of the studio floor: the bottom of the sump. */
export const floorY = -180.3

/** Oil drains between the cylinders on the exhaust side, through head and block. */
export const drainX = [-spacing, 0, spacing]
export const drainZ = 69.5

const tilt = (dim('valve-angle') * Math.PI) / 180
const gasket = dim('head-gasket-thickness')
const headBottom = layout.deck + gasket
const headTop = headBottom + dim('head-height')
const camY = headTop + dim('camshaft-height')
const camZ = dim('camshaft-spacing') / 2

export interface ValveSide {
  name: 'intake' | 'exhaust'
  /** Side of the engine: -1 is the intake, 1 the exhaust */
  s: -1 | 1
  /** Distance of each valve from the middle of its cylinder, along the crank */
  x: number
  /** Middle of the valve face when closed */
  faceY: number
  faceZ: number
  radius: number
  stem: number
  length: number
  drive: ValveDrive
  /** Crank angle of full lift, counted from the top dead centre where the valves overlap */
  peak: number
}

function valveSide(name: 'intake' | 'exhaust', s: -1 | 1, x: number, face: number): ValveSide {
  const key = name === 'intake' ? 'inlet' : 'exhaust'
  const length = dim(`${key}-valve-length`)
  const tip = [s * (face + Math.sin(tilt) * length), headTop - 8] as const
  const roller = dim('roller-radius')
  const base = dim('cam-base-radius')
  const rollerZ = camZ - 7
  return {
    name, s, x, length,
    radius: dim(`${key}-valve-diameter`) / 2,
    stem: dim(`${key}-stem-diameter`) / 2,
    faceZ: s * face,
    faceY: tip[1] - Math.cos(tilt) * length,
    peak: name === 'intake' ? dim('inlet-peak') : -dim('exhaust-peak'),
    drive: {
      cam: [s * camZ, camY],
      baseRadius: base,
      rollerRadius: roller,
      pivot: [s * 22, headTop - 6.5],
      roller: [s * rollerZ, camY - Math.sqrt((base + roller) ** 2 - 49)],
      tip,
      axis: [s * Math.sin(tilt), Math.cos(tilt)],
      padRadius: 6,
      maxLift: dim(`${key}-lift`),
      duration: dim(`${key}-duration`),
    },
  }
}

export const top = {
  tilt, gasket, headBottom, headTop, camY, camZ,
  intake: valveSide('intake', -1, 15.6, 16.4),
  exhaust: valveSide('exhaust', 1, 15.5, 18.5),
  /** Distance along the valve from its face to the spring seat, */
  springSeat: 59.5,
  /** Where the head bolts sit */
  boltSeat: headBottom + 78.5,
  /** End faces of the head along the crank */
  front: -194,
  rear: 184,
  /** Plane of the timing chain and of the oil pump chain */
  chainX: -211.5,
  pumpChainX: -199.5,
} as const

/** Upper face of the spring plate, along the valve from its face. */
export const retainerTop = (v: ValveSide) => v.length - 7.6
export const springOffset = top.springSeat + 0.05
/** Height the spring has when the valve is closed. */
export const springRoom = (v: ValveSide) => retainerTop(v) - 4.2 - springOffset

/** Double cam for the fuel pump, on the inlet camshaft. */
export const pumpCam = { x: 82, half: 7.5, base: 12.5, lift: dim('fuel-pump-stroke') }
/** Height of the flat tappet above the camshaft centre, for a camshaft angle in radians. */
export const tappetHeight = (angle: number) => pumpCam.base + pumpCam.lift * (0.5 + 0.5 * Math.cos(2 * angle))

/** Distance of the four bosses that carry the alternator bracket. */
export const bracketFace = 110

/** Screws that hold the timing cover to the camshaft housing, as [z, y]. They stay clear of the chain. */
export const coverEars: [number, number][] = [[-30, camY + 68], [30, camY + 68], [-111.5, camY + 31], [111.5, camY + 31]]

/** Screws of the parts that bolt to head and block. Both sides use the same list. */
export const screws = {
  coolantPump: [[-122, 148], [-124, 104], [-60, 146], [-100, 192]] as [number, number][],
  distribution: [[16, 246], [-56, 262], [-36, 222]] as [number, number][],
  intake: layout.cylinders.flatMap((c): [number, number][] => [[layout.cylinderX(c) - 35, 287], [layout.cylinderX(c) + 35, 265]]),
  exhaust: layout.cylinders.flatMap((c): [number, number][] => [[layout.cylinderX(c) - 34, 265], [layout.cylinderX(c) + 34, 239]]),
  bracket: [[-150, 86], [-150, 4], [-104, 84], [-104, 2]] as [number, number][],
}

/** Screws of the fuel pump, as [x, z]. */
export const pumpFeet: [number, number][] = [[pumpCam.x - 27, -camZ - 25], [pumpCam.x + 27, -camZ - 25], [pumpCam.x, -camZ + 30]]

/** Studs on the camshaft housing that carry the engine cover, as [x, z]. */
export const coverStuds: [number, number][] = [[-50, camZ], [100, camZ]]
