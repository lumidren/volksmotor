import type { BufferGeometry } from 'three'
import { buildExhaustMiddle, buildExhaustRear, buildGearbox } from './driveline'
import * as F from './front'
import * as T from './fuel'
import { axles, feedEnd } from './layout'
import * as R from './rear'
import { buildDisc, buildRim, buildTyre } from './wheels'

/** Every shape of the car, by name. The build step runs these. Parts of an axle are in the frame of that axle. */
export const builders = {
  tyre: buildTyre, rim: buildRim,
  lowerArm: F.buildLowerArm, ballJoint: F.buildBallJoint, knuckle: F.buildKnuckle, hub: F.buildHub, caliper: F.buildCaliper, strut: F.buildStrut, damperRod: F.buildDamperRod, bumpStop: F.buildBumpStop, topMount: F.buildTopMount, frontSpring: F.buildFrontSpring,
  frontLink: F.buildFrontLink, frontBar: F.buildFrontBar, rack: F.buildRack, trackRod: F.buildTrackRod, frontFrame: F.buildFrontFrame, shaftLeft: F.buildShaftLeft, shaftRight: F.buildShaftRight, frontHose: F.buildFrontHose,
  frontDisc: () => buildDisc(axles.front.disc.radius, axles.front.disc.thick, true), rearDisc: () => buildDisc(axles.rear.disc.radius, axles.rear.disc.thick, false),
  rearFrame: R.buildRearFrame, trailingArm: R.buildTrailingArm, trailingBracket: R.buildTrailingBracket, upperLink: R.buildUpperLink, tieLink: R.buildTieLink, lowerLink: R.buildLowerLink, rearSpring: R.buildRearSpring, springSeat: R.buildSpringSeat,
  rearDamper: R.buildRearDamper, rearRod: R.buildRearRod, rearTop: R.buildRearTop, rearKnuckle: R.buildRearKnuckle, rearHub: R.buildRearHub, rearCaliper: R.buildRearCaliper, rearBar: R.buildRearBar, rearLink: R.buildRearLink,
  tank: T.buildTank, straps: T.buildStraps, pump: T.buildPump, lockRing: T.buildLockRing, filter: T.buildFilter, filterClamp: T.buildFilterClamp, supply: T.buildSupply, returnLine: T.buildReturn, engineLine: () => T.buildEngineLine(feedEnd), fillerNeck: T.buildFillerNeck, cap: T.buildCap, breather: T.buildBreather, charcoal: T.buildCharcoal,
  gearbox: buildGearbox, exhaustMiddle: buildExhaustMiddle, exhaustRear: buildExhaustRear,
} satisfies Record<string, () => BufferGeometry>
export type Shapes = Record<keyof typeof builders, BufferGeometry>
