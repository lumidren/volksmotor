import type { Removal, Step } from '../../core/apart'

/**
 * How the engine comes apart for viewing. This is not a repair procedure.
 *
 * Steps are in order, first part off first. `on` is the part that carries this
 * one: when the head is lifted, its valves go along. `needs` lists the parts
 * that hold it in place. `#` stands for the number in the part's own id.
 */
const up = [0, 1, 0] as const
const down = [0, -1, 0] as const
const pulley = [-1, 0, 0] as const
const gearbox = [1, 0, 0] as const
const front = [0, 0, 1] as const
const rear = [0, 0, -1] as const
const upAndBack = [0, 1, -0.5] as const
const alongInjector = [0, 0.9, 0.4359] as const
const alongPlug = [0, 0.6442, 0.7648] as const
const block = 'cylinder-block'
const head = 'cylinder-head'
const lower = 'intake-manifold-lower'
const upper = 'intake-manifold-upper'
const four = (id: string) => [1, 2, 3, 4].map((n) => `${id}-${n}`)

const steps: [id: string, towards: Removal['towards'], on: string, needs?: string[]][] = [
  // Hoses and throttle
  ['breather-hose', up, head],
  ['intake-hose', gearbox, upper, ['breather-hose']],
  ['throttle-plate', up, 'throttle-unit-j338', ['intake-hose']],
  ['throttle-bolts', gearbox, 'throttle-unit-j338', ['intake-hose']],
  ['throttle-unit-j338', gearbox, upper, ['throttle-bolts', 'intake-hose']],
  // Secondary air
  ['air-hose', gearbox, head, ['intake-hose', 'throttle-unit-j338']],
  ['air-pump-bolts', front, 'air-pump-v101', [upper]],
  ['air-pump-v101', front, lower, ['air-pump-bolts', 'air-hose', upper]],
  ['air-valve-bolts', gearbox, 'air-valve', ['air-hose']],
  ['air-valve', gearbox, 'exhaust-manifold', ['air-valve-bolts', 'air-hose']],
  // Upper part of the intake manifold
  ['change-over-valve-n156', pulley, upper],
  ['change-over-vacuum-unit', pulley, upper, ['change-over-valve-n156']],
  ['change-over-flaps', pulley, upper, ['change-over-vacuum-unit']],
  ['sensor-g71-g42', pulley, upper, ['change-over-valve-n156']],
  ['intake-manifold-screws', front, upper, ['change-over-vacuum-unit', 'change-over-flaps', 'throttle-bolts']],
  ['intake-manifold-upper', front, head, ['intake-manifold-screws', 'throttle-bolts', 'intake-hose', 'change-over-vacuum-unit', 'change-over-valve-n156', 'fuel-feed']],
  // Fuel and lower part of the intake manifold
  ['fuel-feed', gearbox, head, ['breather-hose']],
  ['fuel-rail-bolts', up, 'fuel-rail'],
  ['fuel-rail', alongInjector, lower, ['fuel-rail-bolts', 'fuel-feed', 'breather-hose']],
  ['injector-#', alongInjector, lower, ['fuel-rail', upper]],
  ['intake-manifold-bolts', front, lower, ['intake-manifold-upper', 'air-pump-v101', ...four('ignition-lead')]],
  ['intake-manifold-lower', front, head, ['intake-manifold-bolts', 'intake-manifold-upper', 'fuel-rail', 'air-pump-v101', ...four('ignition-lead')]],
  // Ignition
  ['ignition-lead-#', alongPlug, head, [upper, 'fuel-rail']],
  ['ignition-transformer-bolts', front, 'ignition-transformer-n152', four('ignition-lead')],
  ['ignition-transformer-n152', front, block, ['ignition-transformer-bolts', ...four('ignition-lead')]],
  ['spark-plug-insulator-#', alongPlug, 'spark-plug-#', ['ignition-lead-#', lower]],
  ['spark-plug-#', alongPlug, head, ['ignition-lead-#', lower, 'spark-plug-insulator-#']],
  // Ribbed belt and what it drives
  ['ribbed-belt', pulley, block, ['ribbed-belt-tensioner']],
  ['ribbed-belt-tensioner-bolt', pulley, 'ribbed-belt-tensioner'],
  ['ribbed-belt-roller', gearbox, 'ribbed-belt-tensioner', ['ribbed-belt-tensioner']],
  ['ribbed-belt-tensioner', pulley, block, ['ribbed-belt-tensioner-bolt']],
  ['alternator-rotor', pulley, 'alternator', ['ribbed-belt']],
  ['alternator-bolts', pulley, 'alternator', ['ribbed-belt']],
  ['alternator', pulley, block, ['alternator-bolts', 'ribbed-belt']],
  ['compressor-pulley', pulley, 'compressor', ['ribbed-belt']],
  ['compressor-bolts', pulley, 'compressor', ['ribbed-belt', 'compressor-pulley']],
  ['compressor', pulley, block, ['compressor-bolts', 'ribbed-belt']],
  ['ancillary-bracket-bolts', front, 'ancillary-bracket', ['alternator', 'compressor']],
  ['ancillary-bracket', front, block, ['ancillary-bracket-bolts', 'alternator', 'compressor', 'ribbed-belt-tensioner']],
  // Toothed belt
  ['crank-pulley-bolts', pulley, 'crank-pulley', ['ribbed-belt']],
  ['crank-pulley', pulley, block, ['crank-pulley-bolts', 'ribbed-belt']],
  ['belt-guard-bolts', pulley, block, ['ribbed-belt', 'crank-pulley']],
  ['belt-guard-upper', pulley, head],
  ['belt-guard-middle', pulley, block, ['belt-guard-bolts', 'ribbed-belt']],
  ['belt-guard-lower', pulley, block, ['belt-guard-bolts', 'crank-pulley']],
  ['toothed-belt', pulley, block, ['belt-guard-upper', 'belt-guard-middle', 'belt-guard-lower', 'belt-tensioner-nut']],
  ['belt-tensioner-nut', pulley, 'belt-tensioner', ['belt-guard-middle', 'belt-guard-upper']],
  ['belt-tensioner-roller', pulley, 'belt-tensioner', ['belt-tensioner-nut', 'toothed-belt']],
  ['belt-tensioner', pulley, head, ['belt-tensioner-nut', 'toothed-belt']],
  ['camshaft-pulley-bolt', pulley, 'camshaft-pulley', ['belt-guard-upper']],
  ['camshaft-pulley', pulley, head, ['camshaft-pulley-bolt', 'toothed-belt']],
  ['belt-guard-rear-bolts', pulley, 'belt-guard-rear', ['belt-guard-upper', 'camshaft-pulley']],
  ['belt-guard-rear', pulley, head, ['belt-guard-rear-bolts', 'camshaft-pulley', 'belt-tensioner']],
  ['crank-pulley-bolt', pulley, 'crank-belt-pulley', ['crank-pulley']],
  ['crank-belt-pulley', pulley, block, ['crank-pulley-bolt', 'toothed-belt']],
  ['engine-bracket-bolts', pulley, 'engine-bracket'],
  ['engine-bracket', pulley, block, ['engine-bracket-bolts']],
  // Cooling
  ['coolant-pump-wheel', pulley, 'coolant-pump', ['toothed-belt']],
  ['coolant-pump-bolts', pulley, 'coolant-pump', ['toothed-belt', 'ancillary-bracket']],
  ['coolant-pump', pulley, block, ['coolant-pump-bolts', 'toothed-belt']],
  ['coolant-pump-impeller', gearbox, 'coolant-pump', ['coolant-pump']],
  ['thermostat-cover-bolts', front, 'thermostat-cover', ['alternator']],
  ['thermostat-cover', front, block, ['thermostat-cover-bolts', 'alternator']],
  ['thermostat-frame', front, block, ['thermostat-cover']],
  ['thermostat', rear, 'thermostat-frame', ['thermostat-frame']],
  ['thermostat-spring', rear, 'thermostat-frame', ['thermostat']],
  ['oil-cooler-hoses', front, block, ['ignition-transformer-n152', 'air-pump-v101', 'intake-manifold-lower']],
  ['sensor-g62', up, 'coolant-connection', ['air-hose', 'sensor-g40']],
  ['coolant-connection-bolts', gearbox, 'coolant-connection', ['oil-cooler-hoses', 'air-hose']],
  ['coolant-connection', gearbox, head, ['coolant-connection-bolts', 'oil-cooler-hoses', 'air-hose']],
  ['coolant-pipe', front, block, ['coolant-connection', 'thermostat-cover', 'thermostat-frame', 'ignition-transformer-n152', 'intake-manifold-lower', 'air-pump-v101']],
  // Oil filter
  ['oil-filter-paper', down, 'oil-filter', ['oil-filter']],
  ['oil-filter', down, block],
  ['oil-cooler', down, block, ['oil-filter', 'oil-cooler-hoses']],
  ['oil-pressure-switch-f1', [0.585, 0.715, 0.39], 'oil-filter-bracket', ['oil-cooler-hoses']],
  ['oil-filter-bracket-bolts', front, 'oil-filter-bracket', ['oil-pressure-switch-f1']],
  ['oil-filter-bracket', front, block, ['oil-filter-bracket-bolts', 'oil-cooler']],
  // Exhaust
  ['lambda-probe-g39', [0.9, 0.39, 0.17], 'front-pipe'],
  ['lambda-probe-g130', [0.61, 0.7, -0.37], 'front-pipe'],
  ['front-pipe-nuts', down, 'front-pipe'],
  ['catalyst-core', up, 'front-pipe', ['front-pipe']],
  ['front-pipe', down, block, ['front-pipe-nuts', 'lambda-probe-g39', 'lambda-probe-g130']],
  ['heat-shield-bolts', up, 'heat-shield', ['breather-hose']],
  ['heat-shield', upAndBack, 'exhaust-manifold', ['heat-shield-bolts']],
  ['exhaust-manifold-nuts', rear, 'exhaust-manifold', ['heat-shield', 'front-pipe', 'air-valve']],
  ['exhaust-manifold', rear, head, ['exhaust-manifold-nuts', 'heat-shield', 'front-pipe-nuts', 'air-hose']],
  // Senders
  ['sensor-g40', gearbox, head, ['air-hose']],
  ['sensor-g61', front, block, ['coolant-pipe', 'thermostat-cover']],
  ['sensor-g28', front, block, ['coolant-pipe']],
  ['sensor-g266', down, 'sump'],
  // Cover and camshaft
  ['oil-filler-cap', up, 'head-cover'],
  ['head-cover-bolts', up, 'head-cover', ['breather-hose']],
  ['head-cover', up, head, ['head-cover-bolts', 'breather-hose']],
  ['head-cover-gasket', up, head, ['head-cover']],
  ['camshaft-seal', pulley, head, ['camshaft-pulley', 'belt-guard-rear']],
  ['camshaft-frame-nuts', up, 'camshaft-frame', ['head-cover', 'head-cover-gasket']],
  ['camshaft-frame', up, head, ['camshaft-frame-nuts', 'head-cover-gasket', 'camshaft-seal', 'belt-guard-rear']],
  ['camshaft', up, head, ['camshaft-frame', 'camshaft-pulley', 'camshaft-seal', 'sensor-g40']],
  // Cylinder head
  ['exhaust-follower-#', up, head, ['camshaft']],
  ['intake-follower-#', up, head, ['camshaft']],
  ['exhaust-lifter-#', up, head, ['exhaust-follower-#']],
  ['intake-lifter-#', up, head, ['intake-follower-#']],
  ['exhaust-retainer-#', up, head, ['exhaust-follower-#']],
  ['intake-retainer-#', up, head, ['intake-follower-#']],
  ['exhaust-spring-#', up, head, ['exhaust-retainer-#']],
  ['intake-spring-#', up, head, ['intake-retainer-#']],
  ['exhaust-stem-seal-#', up, head, ['exhaust-spring-#']],
  ['intake-stem-seal-#', up, head, ['intake-spring-#']],
  ['exhaust-valve-#', down, head, ['exhaust-retainer-#', 'cylinder-head']],
  ['intake-valve-#', down, head, ['intake-retainer-#', 'cylinder-head']],
  ['head-bolts', up, head, ['camshaft']],
  ['cylinder-head', up, block, ['head-bolts', 'belt-tensioner', 'belt-guard-rear', 'engine-bracket', 'coolant-connection', 'coolant-pipe', 'front-pipe-nuts', ...four('ignition-lead')]],
  ['head-gasket', down, head, ['cylinder-head']],
  // Flywheel end
  ['flywheel-bolts', gearbox, block],
  ['flywheel', gearbox, block, ['flywheel-bolts']],
  ['crank-seal-flange-bolts', gearbox, 'crank-seal-flange', ['flywheel']],
  ['crank-seal-flange', gearbox, block, ['flywheel', 'crank-seal-flange-bolts']],
  // Sump and oil pump
  ['drain-plug', front, 'sump'],
  ['sump-bolts', down, 'sump'],
  ['sump', down, block, ['sump-bolts', 'front-pipe']],
  ['front-crank-seal', pulley, 'front-flange', ['crank-belt-pulley']],
  ['front-flange-bolts', pulley, 'front-flange', ['belt-guard-lower', 'crank-belt-pulley']],
  ['front-flange', pulley, block, ['front-flange-bolts', 'crank-belt-pulley', 'sump', 'belt-guard-lower']],
  ['oil-pump-tensioner-bolt', pulley, block, ['front-flange']],
  ['oil-pump-chain-tensioner', pulley, block, ['oil-pump-tensioner-bolt', 'front-flange']],
  ['oil-pump-sprocket-bolt', pulley, 'oil-pump-housing', ['front-flange']],
  ['oil-pump-chain', pulley, block, ['oil-pump-chain-tensioner', 'front-flange', 'sump', 'oil-pump-sprocket-bolt']],
  ['oil-pump-sprocket', pulley, 'oil-pump-housing', ['oil-pump-sprocket-bolt', 'oil-pump-chain']],
  ['oil-pump-bolts', down, 'oil-pump-housing', ['sump']],
  ['oil-pump-cover-bolts', gearbox, 'oil-pump-cover', ['sump', 'sump-baffle']],
  ['oil-pump-pickup', gearbox, 'oil-pump-housing', ['sump']],
  ['oil-pump-cover', gearbox, 'oil-pump-housing', ['oil-pump-cover-bolts', 'oil-pump-pickup', 'sump-baffle']],
  ['oil-pump-drive-gear', gearbox, 'oil-pump-housing', ['oil-pump-cover', 'oil-pump-sprocket']],
  ['oil-pump-idle-gear', gearbox, 'oil-pump-housing', ['oil-pump-cover']],
  ['oil-pump-housing', down, block, ['sump', 'oil-pump-bolts', 'oil-pump-chain']],
  ['sump-baffle', down, block, ['sump', 'oil-pump-pickup']],
  // Pistons and crankshaft
  ['rod-bolts-#', down, 'rod-cap-#', ['sump', 'sump-baffle']],
  ['rod-cap-#', down, 'rod-#', ['rod-bolts-#']],
  ['rod-shells-#', down, 'rod-#', ['rod-cap-#']],
  ['ring-top-#', up, 'piston-#', ['head-gasket']],
  ['ring-second-#', up, 'piston-#', ['ring-top-#']],
  ['ring-oil-#', up, 'piston-#', ['ring-second-#']],
  ['pin-clips-#', down, 'piston-#', ['piston-#']],
  ['piston-pin-#', down, 'piston-#', ['pin-clips-#']],
  ['rod-#', down, 'piston-#', ['piston-pin-#', 'rod-cap-#']],
  ['piston-#', up, block, ['head-gasket', 'rod-cap-#']],
  ['main-cap-bolts-#', down, 'main-cap-#', ['sump', 'sump-baffle']],
  ['main-cap-#', down, block, ['main-cap-bolts-#']],
  ['crank-sprocket', pulley, block, ['oil-pump-chain', 'crank-belt-pulley']],
  ['crankshaft', down, block, [...[1, 2, 3, 4, 5].map((n) => `main-cap-${n}`), ...four('rod-cap'), 'flywheel', 'crank-seal-flange', 'crank-sprocket', 'oil-pump-housing', 'front-flange']],
  ['crank-sender-screws', gearbox, 'crankshaft', ['crankshaft']],
  ['crank-sender-wheel', gearbox, 'crankshaft', ['crank-sender-screws']],
  ['thrust-washers', down, block, ['crankshaft']],
  ['main-shells-#', down, block, ['crankshaft']],
]

/** Assemblies that are set down beside the block in the end, so that everything fits on a screen. */
const aside: Record<string, readonly [number, number, number]> = { [head]: [1250, 0, 0], 'piston-#': [-1250, 0, 0] }

/** The oil pump hangs under cylinder 1 only. */
const alsoNeeds: Record<string, string[]> = { 'main-cap-bolts-1': ['oil-pump-housing'], 'rod-bolts-1': ['oil-pump-housing'] }

/** Numbers that `#` can stand for. */
const numbers = (id: string): string[] => (id.startsWith('main') ? ['1', '2', '3', '4', '5'] : ['1', '2', '3', '4'])

export const removal: readonly Step[] = steps.flatMap(([id, towards, on, needs = []]) =>
  (id.includes('#') ? numbers(id) : ['']).map((n): Step => {
    const own = (s: string) => s.replace('#', n)
    return { id: own(id), towards, on: own(on), ...(id in aside ? { aside: aside[id]! } : {}), needs: [...needs.map(own), ...(alsoNeeds[own(id)] ?? [])] }
  }),
)
