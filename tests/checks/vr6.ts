import type { Touching } from './clearance'

/** What may touch in both VR6 engines, and why. */
export const vrTouching: Touching = [
  [/camshaft$/, /follower/, 'the cam rolls on the roller'],
  [/follower/, /valve-\d/, 'the finger presses on the valve stem'],
  [/follower/, /lifter/, 'the finger rests on the ball of the lifter'],
  [/-chain$/, /sprocket$|adjuster-housing$|-rail$|sprockets$/, 'the chains run on their teeth and rails'],
  [/^primary-chain$/, /^crankshaft$/, 'its sprocket is one piece with the crankshaft'],
  [/^lambda-probe-\d$/, /^(catalyst|exhaust-manifold)-\d$/, 'the probes are screwed in'],
  [/^coolant-hoses$/, /^(coolant-pipe|thermostat-housing|cylinder-block)$/, 'hoses are pushed over their pipes'],
  [/^intake-pipe$/, /^throttle-body$/, 'the hose is pushed over the throttle'],
  [/^ribbed-belt$/, /pulley$|roller$|idler$|alternator-rotor/, 'the belt runs on its wheels'],
]
/** What a part moves with. */
export const vrBody = (id: string): string => {
  const number = id.match(/\d[ab]?$/)?.[0] ?? ''
  if (/^(crankshaft|crank-(bolt|pulley)|flywheel|speed-sender)/.test(id)) return 'crankshaft'
  if (/^rod/.test(id)) return `rod ${number}`
  if (/^(piston|pin|ring)-/.test(id)) return `piston ${number}`
  if (/^(intake|exhaust)-(valve|retainer)/.test(id)) return id.replace('retainer', 'valve')
  if (/^(intake|exhaust)-(spring|follower)/.test(id)) return id
  if (/^(inlet-camshaft|inlet-adjuster-(rotor|bolt))$/.test(id)) return 'inlet camshaft'
  if (/^(exhaust-camshaft|exhaust-adjuster-(rotor|bolt))$/.test(id)) return 'exhaust camshaft'
  if (/^inlet-adjuster-/.test(id)) return 'inlet adjuster'
  if (/^exhaust-adjuster-/.test(id)) return 'exhaust adjuster'
  if (/^intermediate-/.test(id) || id === 'oil-pump-drive-gear') return 'intermediate shaft'
  if (/^(oil-pump-drive-shaft|oil-pump-gear-1|oil-pump-inner-rotor)$/.test(id)) return id === 'oil-pump-inner-rotor' ? 'intermediate shaft' : 'oil pump shaft'
  if (/^coolant-pump-(pulley|impeller)/.test(id)) return 'coolant pump shaft'
  if (/^(oil-pump-(gear-2|outer-rotor)|alternator-rotor|ribbed-belt-(roller|idler)|thermostat(-spring)?|cam-chain|primary-chain|throttle-plate|intake-barrel|fuel-pump-(tappet|plunger|spring|shaft|sprocket))$/.test(id)) return id
  return 'block'
}
