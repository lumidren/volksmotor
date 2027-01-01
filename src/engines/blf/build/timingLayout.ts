import { chainPath, type P } from '../../../core/chain'
import { dim } from '../facts'
import { top } from './layout'

/** Pitch circles are measured along the arc, so the chain never slips against the teeth. */
const pitch = dim('chain-pitch')
export const wheelRadius = (teeth: number) => (teeth * pitch) / (2 * Math.PI)

const cam = wheelRadius(dim('cam-teeth'))
const crank = wheelRadius(dim('crank-teeth'))
export const timing = {
  pitch,
  links: dim('chain-links'),
  crankTeeth: dim('crank-teeth'),
  camTeeth: dim('cam-teeth'),
  camRadius: cam,
  crankRadius: crank,
  inlet: [-top.camZ, top.camY] as P,
  exhaust: [top.camZ, top.camY] as P,
  path: chainPath({ centre: [-top.camZ, top.camY], radius: cam }, { centre: [top.camZ, top.camY], radius: cam }, { centre: [0, 0], radius: crank }, pitch * dim('chain-links')),
  /** Half the width of the sprocket teeth */
  toothHalf: 5,
  /** Height of the chain back above its pin line */
  back: 3.5,
  tensioner: { y: 64, bolts: [[-64, 46], [-50, 83]] as P[] },
  /** Pins that hold the rails: on the intake side one pivot, on the exhaust side two fixed points */
  pivot: [-75, 262] as P,
  guidePins: [[61.5, 250], [35, 86]] as P[],
  /** Front and rear face of the vane adjuster's ring */
  adjuster: { rear: -216.6, front: -240.4, cover: -245, hub: 20.5, vane: 36.5, outer: 44 },
}

/** Turn of a wheel, from +y towards +z, that puts its teeth between the chain pins at crank angle 0. */
export function toothPhase(centre: P, radius: number, teeth: number): number {
  const { path } = timing
  let best = 0
  let depth = -Infinity
  for (let i = 0; i < timing.links; i++) {
    const { point } = path.at(i * pitch)
    const away = Math.abs(Math.hypot(point[0] - centre[0], point[1] - centre[1]) - radius)
    if (-away > depth + 1e-6) {
      depth = -away
      best = Math.atan2(point[0] - centre[0], point[1] - centre[1])
    }
  }
  return best + Math.PI / teeth
}
