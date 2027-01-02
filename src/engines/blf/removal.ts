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
const intake = [0, 0, -1] as const
const exhaust = [0, 0, 1] as const
const upAndBack = [0.35, 1, 0] as const
const upAndOut = [0, 1, -0.6] as const
const alongInjector = [0, 0.407, -0.9135] as const
const block = 'cylinder-block'
const head = 'cylinder-head'
const cams = 'camshaft-housing'

const steps: [id: string, towards: Removal['towards'], on: string, needs?: string[]][] = [
  // Air filter and covers
  ['engine-cover', up, 'engine-cover-base'],
  ['sensor-g299', up, 'engine-cover-base', ['engine-cover']],
  ['hot-air-regulator', up, 'engine-cover-base', ['engine-cover']],
  ['air-filter', up, 'engine-cover-base', ['engine-cover']],
  ['engine-cover-base', up, cams, ['engine-cover', 'air-filter', 'sensor-g299', 'hot-air-regulator']],
  ['engine-cover-mounts', up, cams, ['engine-cover-base']],
  ['oil-filler-cap', up, 'timing-cover', []],
  // Cables and dipstick
  ['dipstick', up, 'dipstick-tube'],
  ['dipstick-tube', exhaust, block, ['dipstick']],
  ['wiring-front', exhaust, block, ['dipstick-tube']],
  // Ignition
  ['ignition-coil-#', up, head, ['engine-cover-base']],
  ['spark-plug-insulator-#', up, 'spark-plug-#', ['ignition-coil-#']],
  ['spark-plug-#', up, head, ['ignition-coil-#', 'spark-plug-insulator-#']],
  // Belt drive
  ['belt', pulley, block],
  ['belt-tensioner-bolt', pulley, 'belt-tensioner'],
  ['belt-tensioner-roller', pulley, 'belt-tensioner', ['belt']],
  ['belt-tensioner', pulley, block, ['belt', 'belt-tensioner-bolt']],
  ['alternator-bolts', pulley, 'alternator-bracket', ['belt']],
  ['alternator-rotor', pulley, 'alternator', ['belt']],
  ['alternator', exhaust, block, ['belt', 'alternator-bolts', 'alternator-rotor']],
  ['alternator-bracket', exhaust, block, ['alternator', 'alternator-bolts']],
  // Exhaust
  ['lambda-probe-g39', exhaust, 'catalyst'],
  ['catalyst-bolts', up, 'catalyst'],
  ['catalyst-core', up, 'catalyst', ['exhaust-manifold', 'lambda-probe-g39']],
  ['catalyst', exhaust, block, ['catalyst-bolts', 'lambda-probe-g39']],
  ['exhaust-manifold-nuts', exhaust, 'exhaust-manifold'],
  ['exhaust-manifold', exhaust, head, ['exhaust-manifold-nuts', 'catalyst-bolts', 'wiring-front']],
  // Exhaust gas recirculation and coolant at the flywheel end
  ['egr-pipe', upAndBack, head, ['engine-cover-base', 'intake-manifold-upper']],
  ['egr-sensor-g212', up, 'egr-valve-n18', ['engine-cover-base']],
  ['egr-valve-plunger', up, 'egr-valve-n18', ['egr-sensor-g212']],
  ['egr-valve-n18', gearbox, head, ['egr-pipe', 'coolant-hoses']],
  ['coolant-hoses', gearbox, head],
  ['sensor-g62', gearbox, 'coolant-distribution-housing'],
  ['thermostat-covers', gearbox, 'coolant-distribution-housing', ['coolant-hoses']],
  ['thermostat-1-spring', gearbox, 'coolant-distribution-housing', ['thermostat-covers']],
  ['thermostat-2-spring', gearbox, 'coolant-distribution-housing', ['thermostat-covers']],
  ['thermostat-1', gearbox, 'coolant-distribution-housing', ['thermostat-1-spring']],
  ['thermostat-2', gearbox, 'coolant-distribution-housing', ['thermostat-2-spring']],
  ['coolant-distribution-bolts', gearbox, 'coolant-distribution-housing', ['coolant-hoses', 'thermostat-covers']],
  ['coolant-distribution-housing', gearbox, head, ['coolant-distribution-bolts', 'coolant-hoses', 'coolant-pipe']],
  // Intake
  ['throttle-plate', up, 'throttle-unit-j338', ['engine-cover-base']],
  ['throttle-bolts', up, 'throttle-unit-j338'],
  ['throttle-unit-j338', up, 'intake-manifold-upper', ['throttle-bolts', 'engine-cover-base']],
  ['flap-valve-n316', intake, 'intake-manifold-upper'],
  ['sensor-g71-g42', intake, 'intake-manifold-upper'],
  ['intake-manifold-screws', intake, 'intake-manifold-upper', ['flap-valve-n316']],
  ['flap-vacuum-unit', pulley, 'intake-manifold-lower', ['flap-valve-n316', 'intake-manifold-screws']],
  ['intake-manifold-upper', intake, head, ['flap-vacuum-unit', 'intake-manifold-screws', 'flap-valve-n316', 'engine-cover-base', 'throttle-bolts']],
  ['fuel-line', upAndOut, head, ['engine-cover-base', 'intake-manifold-upper']],
  ['sensor-g247', down, 'fuel-rail'],
  ['fuel-relief-valve', pulley, 'fuel-rail'],
  ['sensor-g336', gearbox, 'intake-manifold-lower', ['fuel-line', 'egr-pipe']],
  ['fuel-rail', intake, head, ['fuel-line', 'intake-manifold-upper']],
  ['intake-flaps', pulley, 'intake-manifold-lower', ['flap-vacuum-unit', 'sensor-g336']],
  ['intake-manifold-bolts', intake, 'intake-manifold-lower', ['fuel-rail', 'intake-flaps']],
  ['intake-manifold-lower', alongInjector, head, ['intake-manifold-bolts', 'intake-manifold-upper', 'fuel-rail', 'intake-flaps']],
  ['injector-#', alongInjector, head, ['fuel-rail', 'intake-manifold-lower']],
  // High-pressure fuel pump
  ['sensor-g410', up, 'fuel-pump', ['engine-cover-base']],
  ['fuel-pump-valve-n276', up, 'fuel-pump', ['engine-cover-base']],
  ['fuel-pump-screws', up, 'fuel-pump', ['engine-cover-base']],
  ['fuel-pump-outlet-valve', gearbox, 'fuel-pump', ['fuel-line', 'egr-sensor-g212']],
  ['fuel-pump-inlet-valve', up, 'fuel-pump', ['engine-cover-base']],
  ['fuel-pump', up, cams, ['fuel-pump-screws', 'fuel-line', 'engine-cover-base']],
  ['fuel-pump-spring', down, 'fuel-pump-plunger', ['fuel-pump-plunger']],
  ['fuel-pump-plunger', up, cams, ['fuel-pump']],
  ['fuel-pump-tappet', up, cams, ['fuel-pump-plunger']],
  // Coolant pump and oil cooler
  ['coolant-pump-pulley-bolts', pulley, block],
  ['coolant-pump-pulley', pulley, block, ['belt', 'coolant-pump-pulley-bolts']],
  ['coolant-pipe', intake, block, ['intake-manifold-upper']],
  ['coolant-pump-bolts', pulley, block, ['coolant-pump-pulley']],
  ['coolant-pump', pulley, block, ['coolant-pump-bolts', 'coolant-pump-pulley', 'coolant-pipe']],
  ['coolant-pump-impeller', gearbox, 'coolant-pump', ['coolant-pump']],
  ['oil-cooler-pipes', exhaust, block, ['exhaust-manifold', 'catalyst', 'coolant-hoses']],
  ['oil-cooler', exhaust, block, ['oil-cooler-pipes']],
  // Senders
  ['sensor-g40', up, cams, ['engine-cover-base', 'fuel-line']],
  ['sensor-g61', intake, block],
  // Timing drive
  ['oil-filter-cap', up, 'timing-cover'],
  ['oil-filter', up, 'timing-cover', ['oil-filter-cap']],
  ['crank-pulley-bolt', pulley, block],
  ['crank-pulley', pulley, block, ['belt', 'crank-pulley-bolt']],
  ['crank-seal', pulley, 'timing-cover', ['crank-pulley']],
  ['timing-cover-bolts', pulley, 'timing-cover', ['belt']],
  ['timing-cover', pulley, block, ['timing-cover-bolts', 'crank-pulley', 'belt-tensioner', 'coolant-pump-pulley', 'alternator', 'engine-cover']],
  ['timing-cover-gasket', pulley, block, ['timing-cover']],
  ['crank-pulley-bush', pulley, block, ['crank-pulley']],
  ['cam-adjuster-valve-coil', up, cams, ['engine-cover-base']],
  ['cam-adjuster-valve', up, cams, ['cam-adjuster-valve-coil']],
  ['chain-tensioner-bolts', pulley, 'chain-tensioner', ['timing-cover']],
  ['chain-tensioner-piston', exhaust, 'chain-tensioner', ['tensioning-rail', 'timing-chain']],
  ['chain-tensioner', pulley, block, ['chain-tensioner-bolts', 'timing-cover']],
  ['rail-pins', pulley, block, ['timing-cover']],
  ['tensioning-rail', pulley, block, ['rail-pins']],
  ['guide-rail', pulley, block, ['rail-pins']],
  ['cam-adjuster-bolt', pulley, cams, ['timing-cover']],
  ['cam-adjuster-cover', pulley, cams, ['cam-adjuster-bolt']],
  ['cam-adjuster-housing', pulley, cams, ['cam-adjuster-cover', 'timing-chain']],
  ['cam-adjuster-rotor', pulley, cams, ['cam-adjuster-bolt', 'cam-adjuster-cover']],
  ['timing-chain', pulley, block, ['timing-cover', 'chain-tensioner', 'tensioning-rail', 'guide-rail']],
  ['exhaust-sprocket-bolt', pulley, cams, ['timing-cover']],
  ['exhaust-sprocket', pulley, cams, ['exhaust-sprocket-bolt', 'timing-chain']],
  // Camshafts
  ['inlet-camshaft-cover', gearbox, cams, ['egr-valve-n18']],
  ['exhaust-camshaft-cover', gearbox, cams],
  ['camshaft-housing-bolts', up, cams, ['engine-cover-base', 'fuel-pump']],
  ['inlet-camshaft', down, cams, ['camshaft-housing', 'cam-adjuster-rotor']],
  ['exhaust-camshaft', down, cams, ['camshaft-housing', 'exhaust-sprocket']],
  ['camshaft-housing', up, head, ['camshaft-housing-bolts', 'egr-sensor-g212', 'timing-cover-gasket', 'engine-cover-base', 'engine-cover-mounts', 'ignition-coil-1', 'ignition-coil-2', 'ignition-coil-3', 'ignition-coil-4', 'timing-cover', 'exhaust-sprocket', 'cam-adjuster-housing', 'cam-adjuster-rotor', 'fuel-pump', 'fuel-line']],
  // Cylinder head
  ['exhaust-follower-#', up, head, ['camshaft-housing', 'exhaust-camshaft']],
  ['intake-follower-#', up, head, ['camshaft-housing', 'inlet-camshaft']],
  ['exhaust-lifter-#', up, head, ['exhaust-follower-#']],
  ['intake-lifter-#', up, head, ['intake-follower-#']],
  ['exhaust-retainer-#', up, head, ['exhaust-follower-#']],
  ['intake-retainer-#', up, head, ['intake-follower-#']],
  ['exhaust-spring-#', up, head, ['exhaust-retainer-#']],
  ['intake-spring-#', up, head, ['intake-retainer-#']],
  ['exhaust-valve-#', down, head, ['exhaust-retainer-#', 'cylinder-head']],
  ['intake-valve-#', down, head, ['intake-retainer-#', 'cylinder-head']],
  ['head-bolts', up, head, ['camshaft-housing']],
  ['cylinder-head', up, block, ['head-bolts', 'camshaft-housing', 'timing-cover', 'coolant-pipe', 'oil-cooler-pipes']],
  ['head-gasket', down, head, ['cylinder-head']],
  // Flywheel end
  ['flywheel-bolts', gearbox, block],
  ['flywheel', gearbox, block, ['flywheel-bolts']],
  ['sensor-g28', gearbox, block, ['flywheel']],
  ['crank-seal-flange', gearbox, block, ['flywheel']],
  // Oil
  ['drain-plug', down, 'sump'],
  ['sump-bolts', down, 'sump'],
  ['sump', down, block, ['sump-bolts']],
  ['oil-pump-tensioner-spring', pulley, block, ['timing-cover']],
  ['oil-pump-chain-tensioner', pulley, block, ['oil-pump-tensioner-spring', 'sump']],
  ['oil-pump-sprocket-bolt', pulley, 'oil-pump-housing', ['sump']],
  ['oil-pump-sprocket', pulley, 'oil-pump-housing', ['oil-pump-sprocket-bolt', 'oil-pump-chain']],
  ['oil-pump-chain', pulley, block, ['oil-pump-chain-tensioner', 'timing-chain', 'timing-cover', 'sump']],
  ['oil-pump-pickup', gearbox, 'oil-pump-housing', ['sump', 'oil-pump-bolts']],
  ['oil-pump-bolts', gearbox, 'oil-pump-housing', ['sump']],
  ['oil-pump-cover', gearbox, 'oil-pump-housing', ['oil-pump-bolts', 'oil-pump-pickup']],
  ['oil-pump-control-spring', gearbox, 'oil-pump-housing', ['oil-pump-cover']],
  ['oil-pump-inner-rotor', gearbox, 'oil-pump-housing', ['oil-pump-cover', 'oil-pump-sprocket']],
  ['oil-pump-outer-rotor', gearbox, 'oil-pump-housing', ['oil-pump-cover']],
  ['oil-pump-control-ring', gearbox, 'oil-pump-housing', ['oil-pump-outer-rotor', 'oil-pump-control-spring']],
  ['oil-pump-housing', down, block, ['sump', 'oil-pump-bolts', 'oil-pump-chain']],
  // Pistons and crankshaft
  ['rod-bolts-#', down, 'rod-cap-#', ['sump']],
  ['rod-cap-#', down, 'rod-#', ['rod-bolts-#']],
  ['rod-shells-#', down, 'rod-#', ['rod-cap-#']],
  ['ring-top-#', up, 'piston-#', ['head-gasket']],
  ['ring-second-#', up, 'piston-#', ['ring-top-#']],
  ['ring-oil-#', up, 'piston-#', ['ring-second-#']],
  ['pin-clips-#', down, 'piston-#', ['piston-#']],
  ['piston-pin-#', down, 'piston-#', ['pin-clips-#']],
  ['rod-#', down, 'piston-#', ['piston-pin-#', 'rod-cap-#']],
  ['piston-#', up, block, ['head-gasket', 'rod-cap-#']],
  ['main-cap-bolts-#', down, 'main-cap-#', ['sump']],
  ['main-cap-#', down, block, ['main-cap-bolts-#']],
  ['crank-sprocket', pulley, block, ['timing-chain', 'oil-pump-chain', 'crank-pulley-bush']],
  ['crankshaft', down, block, ['main-cap-1', 'main-cap-2', 'main-cap-3', 'main-cap-4', 'main-cap-5', 'rod-cap-1', 'rod-cap-2', 'rod-cap-3', 'rod-cap-4', 'flywheel', 'crank-seal-flange', 'crank-sprocket', 'oil-pump-housing']],
  ['main-shells-#', down, block, ['crankshaft']],
]

/** Assemblies that are set down beside the block in the end, so that everything fits on a screen. */
const aside: Record<string, readonly [number, number, number]> = { [head]: [1250, 0, 0], 'piston-#': [-1250, 0, 0] }

/** The oil pump hangs under cylinder 1 only. */
const alsoNeeds: Record<string, string[]> = { 'main-cap-bolts-1': ['oil-pump-housing'], 'rod-bolts-1': ['oil-pump-housing'] }

/** Numbers that `#` can stand for, by family. */
const numbers = (id: string): string[] => {
  if (/^(intake|exhaust)-/.test(id)) return [1, 2, 3, 4].flatMap((c) => [`${c}a`, `${c}b`])
  return id.startsWith('main') ? ['1', '2', '3', '4', '5'] : ['1', '2', '3', '4']
}

export const removal: readonly Step[] = steps.flatMap(([id, towards, on, needs = []]) =>
  (id.includes('#') ? numbers(id) : ['']).map((n): Step => {
    const own = (s: string) => s.replace('#', n)
    return { id: own(id), towards, on: own(on), ...(id in aside ? { aside: aside[id]! } : {}), needs: [...needs.map(own), ...(alsoNeeds[own(id)] ?? [])] }
  }),
)
