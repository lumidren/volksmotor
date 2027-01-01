import { beltPath } from '../../../core/belt'
import type { P } from '../../../core/chain'
import { dim } from '../facts'
import { top } from './layout'
import { wheelRadius } from './timingLayout'

/** Oil pump drive. The spring-loaded tensioner takes up exactly the slack that the chain has. */
export const oilPump = (() => {
  const pitch = dim('pump-chain-pitch')
  const links = dim('pump-chain-links')
  const axis: P = [0, -122]
  const drive = (dim('pump-drive-teeth') * pitch) / (2 * Math.PI)
  const wheel = wheelRadius(dim('pump-teeth')) * (pitch / dim('chain-pitch'))
  const shoe = 70
  const build = (z: number) =>
    beltPath([
      { centre: [0, 0], radius: drive },
      { centre: [z + shoe, -52], radius: shoe, back: true },
      { centre: axis, radius: wheel },
    ])
  let far = 40
  let near = 5
  for (let i = 0; i < 50; i++) {
    const middle = (far + near) / 2
    if (build(middle).length > pitch * links) near = middle
    else far = middle
  }
  return {
    pitch, links, axis, drive, wheel, shoe,
    /** Middle of the tensioner's curved face */
    shoeCentre: [near + shoe, -52] as P,
    path: build(near),
    ratio: dim('pump-drive-teeth') / dim('pump-teeth'),
    x: top.pumpChainX,
  }
})()

/** Rotor set of the oil pump: six lobes inside seven. */
export const rotors = { lobes: 6, pitch: 20.5, arc: 6, offset: 2.05, outer: 27, ring: 33, from: -184, to: -160.5 }

/** Belt drive of a car without air conditioning. */
export const belt = {
  x: -276,
  half: 10.5,
  crank: { centre: [0, 0] as P, radius: dim('crank-pulley-radius') },
  coolant: { centre: [-90, 124] as P, radius: dim('coolant-pulley-radius') },
  roller: { centre: [30, 138] as P, radius: 30 },
  alternator: { centre: [186, 110] as P, radius: dim('alternator-pulley-radius') },
}
export const beltRun = beltPath([
  { centre: belt.coolant.centre, radius: belt.coolant.radius + 3 },
  { centre: belt.roller.centre, radius: belt.roller.radius + 1.6, back: true },
  { centre: belt.alternator.centre, radius: belt.alternator.radius + 3 },
  { centre: belt.crank.centre, radius: belt.crank.radius + 3 },
])

/** Front of the timing cover, where the crank seal sits. */
export const coverFront = -262
/** Joint between the lower and the upper part of the intake manifold. */
export const intakeJoint = { y: 303, z: -152 }
export const plenum = { y: 226, z: -196, r: 30 }
export const throttle = { x: 200, z: -196, y: 292, r: 26 }
/** Distance of the fuel rail along the injector axis. */
export const railDistance = 118
