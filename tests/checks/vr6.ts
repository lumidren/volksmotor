import type { Touching } from './clearance'

/** What may touch in both VR6 engines, and why. */
export const vrTouching: Touching = [
  [/camshaft$/, /follower/, 'the cam rolls on the roller'],
  [/follower/, /valve-\d/, 'the finger presses on the valve stem'],
  [/follower/, /lifter/, 'the finger rests on the ball of the lifter'],
  [/-chain$/, /sprocket$|adjuster-housing$|-rail$|sprockets$/, 'the chains run on their teeth and rails'],
  [/^primary-chain$/, /^crankshaft$/, 'its sprocket is one piece with the crankshaft'],
  [/^lambda-probe-\d$/, /^(catalyst|exhaust-manifold)-\d$/, 'the probes are screwed in'],
  [/^fuel-(rail-)?line$/, /^fuel-(pump|rail-(near|far))$/, 'pipe ends are screwed into their seats'],
  [/^coolant-hoses$/, /^(coolant-pipe|thermostat-housing|cylinder-block)$/, 'hoses are pushed over their pipes'],
  [/^intake-pipe$/, /^throttle-body$/, 'the hose is pushed over the throttle'],
  [/^ribbed-belt$/, /pulley$|roller$|idler$|alternator-rotor|compressor-clutch/, 'the belt runs on its wheels'],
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
  if (/^(oil-pump-(gear-2|outer-rotor)|alternator-rotor|ac-compressor-clutch|ribbed-belt-(roller|idler)|thermostat(-spring)?|cam-chain|primary-chain|throttle-plate|intake-barrel|fuel-pump-(tappet|plunger|spring|shaft|sprocket))$/.test(id)) return id
  return 'block'
}

/** What slides or presses on something else on its way off: what moves, what it touches, and why. */
export const vrSliding: readonly (readonly [RegExp, RegExp, string])[] = [
  [/(bolts?|nuts|screws?|pin|plug)(-\d)?$/, /^(cylinder-(block|head)|sump|exhaust-manifold-\d|oil-pump-housing|crankshaft|control-housing|intermediate-shaft|alternator-bracket|inlet-camshaft|exhaust-camshaft|coolant-pump-impeller|intake-manifold|oil-filter-holder|oil-pump-inner-rotor|fuel-rail-(near|far)|fuel-pump)$/, 'threads and bolt holes'],
  [/^wiring-/, /./, 'cables bend, and each connector is pulled off its own plug'],
  [/^ribbed-belt$/, /(pulley|roller|rotor|idler|clutch)$/, 'the belt lies on its wheels'],
  [/-(roller|pulley|idler|rotor|clutch)$/, /^ribbed-belt$/, 'the belt lies on its wheels'],
  [/-adjuster-(housing|rotor)$/, /-adjuster-(housing|rotor)$/, 'vanes in their chambers'],
  [/-chain$/, /sprockets?$|-adjuster-housing$|-rail$|^crankshaft$/, 'the chain comes off over the teeth'],
  [/-chain-(guide-|top-)?rail$/, /-chain$/, 'rails lie against their chain'],
  [/^(main|rod)-shells-\d$|^crankshaft$/, /^(main|rod)-shells-\d$|^crankshaft$/, 'the shaft lies in its bearings'],
  [/-(retainer|spring)-\d[ab]$/, /-valve-\d[ab]$/, 'slide along the valve stem'],
  [/^(ring-|piston|rod)/, /^cylinder-block$/, 'rings touch the bore all the way up'],
  [/^oil-pump-(gear-\d|drive-(gear|shaft))$/, /^oil-pump-(gear-\d|drive-(gear|shaft))$/, 'gears run in each other'],
  [/^(intake-pipe|coolant-hoses|coolant-pipe)$/, /./, 'hose ends are pushed onto pipes'],
  [/^fuel-rail(-near|-far)?$/, /^injector-\d$/, 'pushed together with a seal'],
  [/^fuel-(rail-)?line$|^fuel-rail-valve$/, /^fuel-(pump|rail-(near|far))$/, 'pipe ends are screwed into their seats'],
  [/^oil-pump-(inner|outer)-rotor$/, /^oil-pump-(inner|outer)-rotor$/, 'rotors run in each other'],
  [/^oil-pump-cover$/, /^oil-pump-inner-rotor$/, 'the shaft runs in the cover'],
  [/^fuel-pump-sprocket$/, /-chain$/, 'the chain comes off over the teeth'],
  [/^(oil-pump-drive-(gear|shaft)|intermediate-sprockets|(inlet|exhaust)-adjuster-rotor|coolant-pump-pulley)$/, /^(intermediate-shaft|oil-pump-inner-rotor|(inlet|exhaust)-camshaft|oil-pump-gear-1|coolant-pump-impeller)$/, 'pushed onto the shaft'],
  [/^thermostat-spring$/, /^thermostat$/, 'springs on what they press'],
]
