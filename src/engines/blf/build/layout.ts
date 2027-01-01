import { parseFiringOrder } from '../../../core/kinematics'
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

/** Height of the studio floor. The crank needs room because the sump is not modelled yet. */
export const floorY = -112
