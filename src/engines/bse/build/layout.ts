import { beltPath, type BeltWheel } from '../../../core/belt'
import type { P } from '../../../core/chain'
import { parseFiringOrder } from '../../../core/kinematics'
import type { ValveDrive } from '../../../core/valvetrain'
import { dim, text } from '../facts'

/**
 * Positions that follow from the facts. 1 unit is 1 mm.
 * Origin: crank centre, midway between cylinders 2 and 3.
 * +X flywheel end, +Y up, +Z intake side and front of the car, -Z exhaust side.
 */
const spacing = dim('cylinder-spacing')
const crankRadius = dim('stroke') / 2
const rodLength = dim('rod-length')

export const layout = {
  spacing,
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
  /** Basic sizes less the middle of VW's tolerance. */
  mainRadius: (dim('main-journal-diameter') - 0.027) / 2,
  crankpinRadius: (dim('crankpin-diameter') - 0.032) / 2,
  shell: dim('bearing-shell-thickness'),
  /** Gap kept between a journal and its bearing, per side. */
  oilGap: 0.03,
  /** Half thickness of the block walls that hold the main bearings. */
  bulkhead: dim('main-journal-width') / 2 - 1.5,
  mainBoltZ: 37,
  /** Half length of the block casting between its end plates. */
  halfLength: 190,
} as const

export const mainBore = layout.mainRadius + layout.oilGap + layout.shell
export const bigEndBore = layout.crankpinRadius + layout.oilGap + layout.shell

/** Direction of each crank throw at crank angle 0: cylinders 1 and 4 up, 2 and 3 down. */
export const throwSign = (cylinder: number) => (cylinder === 1 || cylinder === 4 ? 1 : -1)
/** Crank angle between this cylinder's own top dead centre and that of cylinder 1. */
export const crankThrowOffset = (cylinder: number) => (throwSign(cylinder) > 0 ? 0 : 180)

/** Height of the studio floor: just below the oil level sender, the lowest part. */
export const floorY = -196
/** Underside of the sump. */
export const sumpBottom = -180

/** Oil drains on the exhaust side, through head and block. */
export const drainX = [-96, 0, 96]
export const drainHalf = 6
export const drainZ = -73

const gasket = dim('head-gasket-thickness')
const headBottom = layout.deck + gasket
const headTop = headBottom + dim('head-height')
/** The camshaft lies in the joint between the head and its retaining frame. */
const camY = headTop
const camZ = -10
/** All eight valves stand upright in one row. */
const valveZ = 6

export interface ValveSide {
  name: 'intake' | 'exhaust'
  /** Distance of the valve from the middle of cylinders 1 and 2, along the crank. Cylinders 3 and 4 are mirrored */
  x: number
  /** Middle of the valve face when closed */
  faceY: number
  radius: number
  stem: number
  length: number
  drive: ValveDrive
  /** Crank angle of full lift, counted from the top dead centre where the valves overlap */
  peak: number
}

function valveSide(name: 'intake' | 'exhaust', x: number): ValveSide {
  const key = name === 'intake' ? 'inlet' : 'exhaust'
  const length = dim(`${key}-valve-length`)
  const tip = [valveZ, headTop - dim('valve-depth')] as const
  const roller = dim('roller-radius')
  const base = dim('cam-base-radius')
  return {
    name, x, length,
    radius: dim(`${key}-valve-diameter`) / 2,
    stem: dim(`${key}-stem-diameter`) / 2,
    faceY: tip[1] - length,
    peak: name === 'intake' ? dim('inlet-peak') : -dim('exhaust-peak'),
    drive: {
      cam: [camZ, camY],
      baseRadius: base,
      rollerRadius: roller,
      pivot: [-29, headTop - 27],
      roller: [camZ, camY - base - roller],
      tip,
      axis: [0, 1],
      padRadius: 6,
      maxLift: dim(`${key}-lift`),
      duration: dim(`${key}-duration`),
    },
  }
}

export const top = {
  gasket, headBottom, headTop, camY, camZ, valveZ,
  intake: valveSide('intake', 18.6),
  exhaust: valveSide('exhaust', -20.8),
  /** Distance along the valve from its face to the spring seat */
  springSeat: 50,
  boltSeat: headBottom + 76,
  /** End faces of the head along the crank */
  front: -194,
  rear: 194,
} as const

/** 1 for cylinders 1 and 2, -1 for 3 and 4, whose valves and ports are mirrored. */
export const hand = (cylinder: number): 1 | -1 => (cylinder <= 2 ? 1 : -1)
export const valveX = (cylinder: number, v: ValveSide) => layout.cylinderX(cylinder) + hand(cylinder) * v.x

/** Upper face of the spring plate, along the valve from its face. */
export const retainerTop = (v: ValveSide) => v.length - 7.6
export const springOffset = top.springSeat + 0.05
/** Height the spring has when the valve is closed. */
export const springRoom = (v: ValveSide) => retainerTop(v) - 4.2 - springOffset

/** Spark plug, for a cylinder at x = 0 that is not mirrored: middle of the tip and direction outwards. */
export const plugAxis = { x: -12, y: headBottom + 9, z: 29, dy: Math.sin(0.7), dz: Math.cos(0.7) }

/** Joints of the ports at the sides of the head. */
export const joint = {
  intake: { y: headBottom + 60, z: 76, r: 15 },
  exhaust: { y: headBottom + 38, z: -86, r: 13 },
}

/** Middle and half width of each camshaft bearing. */
export const camBearings = [[-178, 9], [-88, 8], [0, 8], [88, 8], [174, 5]] as const
export const camJournal = 13
/** Studs beside the camshaft, as the distance from its middle. */
export const camStud = 21

/** Screws of the parts that bolt to head and block. */
export const screws = {
  /** [x, y] on the intake face of the head */
  intake: layout.cylinders.flatMap((c): [number, number][] => {
    const x = valveX(c, top.intake)
    return [[x + hand(c) * 9, joint.intake.y - 25], [x - hand(c) * 23, joint.intake.y + 24]]
  }),
  /** [x, y] on the exhaust face of the head */
  exhaust: layout.cylinders.flatMap((c): [number, number][] => {
    const x = valveX(c, top.exhaust)
    return [[x - 14, joint.exhaust.y - 22], [x + 14, joint.exhaust.y + 22]]
  }),
  /** [z, y] on the flywheel end of the head */
  connection: [[-36, 262], [34, 270], [0, 224]] as [number, number][],
  /** [z, y] on the pulley end of the head, for the belt guard behind the camshaft pulley */
  guard: [[-70, 288], [50, 306]] as [number, number][],
  /** [x, y] on the front of the block */
  ancillary: [[-172, 72], [-172, 2], [-100, 72], [-100, 2]] as [number, number][],
  filter: [[30, 108], [90, 108], [30, 73], [90, 73]] as [number, number][],
  /** [z, y] on the pulley end of the block */
  bracket: [[-54, 184], [-54, 108], [-72, 52]] as [number, number][],
}
/** Machined faces on the front of the block. */
export const ancillaryFace = 102
export const filterFace = 100

// ------------------------------------------------------------ belt drives

const P8 = dim('belt-pitch')
const wheel = (teeth: number) => (teeth * P8) / (2 * Math.PI)

/** Coolant pump in the block, with its suction room behind it and the thermostat in the side of that room. */
export const coolantPump = { z: 84, y: 136, r: 33, wall: 7, from: -190, divider: -163, to: -96, thermostatX: -125, thermostatFace: 128 }

/** Toothed belt: camshaft, coolant pump and crankshaft inside it, the tensioner on its back. */
export const toothed = (() => {
  const length = dim('belt-teeth') * P8
  const cam: BeltWheel = { centre: [camZ, camY], radius: wheel(dim('cam-teeth')) }
  const pump: BeltWheel = { centre: [coolantPump.z, coolantPump.y], radius: wheel(dim('pump-wheel-teeth')) }
  const crank: BeltWheel = { centre: [0, 0], radius: wheel(dim('crank-teeth')) }
  const roller = (z: number): BeltWheel => ({ centre: [z, 236], radius: 30, back: true })
  // The tensioner goes exactly as far in as the length of the belt needs
  let out = -40
  let inside = 50
  for (let i = 0; i < 50; i++) {
    const middle = (out + inside) / 2
    if (beltPath([cam, pump, crank, roller(middle)]).length > length) inside = middle
    else out = middle
  }
  const tensioner = roller(out)
  return {
    x: -223, half: dim('belt-width') / 2, pitch: P8, teeth: dim('belt-teeth'),
    cam, pump, crank, tensioner,
    path: beltPath([cam, pump, crank, tensioner]),
  }
})()

/** Ribbed belt of a car with air conditioning. */
export const ribbed = (() => {
  const crank = { centre: [0, 0] as P, radius: 69 }
  const roller = { centre: [92, 176] as P, radius: 32 }
  const alternator = { centre: [196, 198] as P, radius: 27 }
  const compressor = { centre: [180, 28] as P, radius: 55 }
  return {
    x: -256, half: 10.5, crank, roller, alternator, compressor,
    path: beltPath([
      { centre: crank.centre, radius: crank.radius + 3 },
      { centre: roller.centre, radius: roller.radius + 1.6, back: true },
      { centre: alternator.centre, radius: alternator.radius + 3 },
      { centre: compressor.centre, radius: compressor.radius + 3 },
    ]),
  }
})()

/** Oil pump drive at the pulley end, inside the front sealing flange. */
export const oilPump = (() => {
  const pitch = 8
  const axis: P = [0, -113]
  const drive = (dim('pump-drive-teeth') * pitch) / (2 * Math.PI)
  const wheelR = (dim('pump-teeth') * pitch) / (2 * Math.PI)
  const shoe = 45
  const build = (z: number) => beltPath([{ centre: [0, 0], radius: drive }, { centre: [z + shoe, -54], radius: shoe, back: true }, { centre: axis, radius: wheelR }])
  // The smallest even number of links that leaves the tensioner some work
  const straight = beltPath([{ centre: [0, 0], radius: drive }, { centre: axis, radius: wheelR }]).length
  const links = Math.ceil((straight + 1) / pitch / 2) * 2
  let far = 28
  let near = 9
  for (let i = 0; i < 50; i++) {
    const middle = (far + near) / 2
    if (build(middle).length > pitch * links) near = middle
    else far = middle
  }
  return {
    pitch, links, axis, drive, wheel: wheelR, shoe,
    shoeCentre: [near + shoe, -54] as P,
    path: build(near),
    ratio: dim('pump-drive-teeth') / dim('pump-teeth'),
    x: -196,
  }
})()
/** Pivot of the chain tensioner, as [z, y]. */
export const chainPivot: [number, number] = [58, -22]
/** Two equal gears, one beside the other. */
export const gears = { teeth: 11, pitch: 17, outer: 19.6, root: 13.6, from: -176, to: -148 }

/** Front face of the sealing flange at the pulley end. */
export const flangeFront = -208
/** Posts that carry the middle belt guard, inside the belt loop, as [z, y]. */
export const guardPosts: P[] = [[30, 108], [44, 188]]
/** Plane in which the crankshaft carries the wheel for the speed sender. */
export const senderWheel = { x: 161.05, thick: 2, r: 79 }
/** Flywheel end of the crankshaft flange. */
export const flangeEnd = 215

/** Rooms before and behind the point where the teeth meet, as [z, y]. */
export const pumpRooms = { suction: [oilPump.axis[0] + gears.pitch, oilPump.axis[1] - 11.5] as P, pressure: [oilPump.axis[0] + gears.pitch, oilPump.axis[1] + 11.5] as P }
/** Oil leaves the pump through the foot on the front side. */
export const pumpOutlet: P[] = [pumpRooms.pressure, [30, -91], [51.5, -62], [52.5, -34]]
/** Middle of the suction pipe, from the cover of the pump. */
export const pickupPath: [number, number, number][] = [[1, 0, 0], [12, 0, 0], [24, -4, 4], [36, -13, 8], [46, -22, 8]]
/** Holes to and from the bracket of the oil filter, as [x, y] on the front of the block. */
export const oilWays: P[] = [[46, 74], [74, 74]]
/** Seat of the rubber mount of the car. */
export const mountSeat = { x: -262, y: 262, z: -78 }
