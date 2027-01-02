import { back, down, front, gearbox, pulley, steps, up, type Row } from '../fours/removal'
import type { Side, Vr } from './layout'

const block = 'cylinder-block'
const head = 'cylinder-head'
const list = (id: string, n: number) => Array.from({ length: n }, (_, i) => `${id}-${i + 1}`)
const covers = ['chain-cover-top', 'chain-cover-bottom']
const caps = ['inlet-camshaft-caps', 'exhaust-camshaft-caps']
const coils = list('ignition-coil', 6)
const upFront = [0, 0.6, 0.8] as const
/** Each probe leaves along its own axis */
const probeOut = (n: string) => (Number(n) % 2 ? ([-0.22, 0.44, -0.87] as const) : ([-0.17, 0.09, -0.98] as const))

/** How a VR6 comes apart for viewing. This is not a repair procedure. Steps are in order, first part off first. `own` holds the parts that only one of the two engines has. */
export function vrRemoval(L: Vr, own: { shaft: string; manifold?: Row[1]; boltNeeds?: string[]; first: Row[]; fuel: Row[]; chains: Row[]; pump: Row[]; headNeeds: string[]; blockNeeds: string[] }) {
  const sideOf = (n: string): Side => L.rowOf(Number(n[0])) as Side
  const sloped = (angle: number, sign = 1) => [0, sign * Math.cos(angle), sign * Math.sin(angle)] as const
  const bore = (n: string) => sloped(sideOf(n) * L.half)
  const plug = (n: string) => sloped((-sideOf(n) * L.dim('plug-angle') * Math.PI) / 180)
  /** Along the rod, down from its big end */
  const rod = (n: string) => sloped(L.motion(Number(n), 0).rodTurn, -1)
  const valves = (['intake', 'exhaust'] as const).flatMap((s): Row[] => {
    const cam = s === 'intake' ? 'inlet-camshaft' : 'exhaust-camshaft'
    const v = (n: string) => L.valves[s][sideOf(n)]
    /** Along the stem. The two sides part very slightly along the engine, so that the long valves do not meet. */
    const off = (n: string) => [s === 'intake' ? 0.015 : -0.015, Math.cos(v(n).tilt), Math.sin(v(n).tilt)] as const
    return [
      [`${s}-follower-#`, up, head, [cam]],
      [`${s}-lifter-#`, (n) => sloped(v(n).lean), head, [`${s}-follower-#`]],
      [`${s}-retainer-#`, (n) => off(n), `${s}-valve-#`, [`${s}-follower-#`]],
      [`${s}-spring-#`, (n) => off(n), `${s}-valve-#`, [`${s}-retainer-#`]],
      [`${s}-valve-#`, (n) => sloped(v(n).tilt, -1), head, [`${s}-retainer-#`, `${s}-spring-#`, head]],
    ]
  })
  const rows: Row[] = [
    // Dipstick and cables
    ['dipstick', up, 'dipstick-tube'],
    ['dipstick-tube', front, block, ['dipstick']],
    ['wiring-front', front, block, ['dipstick-tube']],
    // Intake
    ['intake-pipe', gearbox, 'throttle-body'],
    ['throttle-screws', gearbox, 'throttle-body', ['intake-pipe']],
    ['throttle-plate', gearbox, 'throttle-body', ['intake-pipe', 'throttle-body']],
    ['throttle-body-lid', back, 'throttle-body'],
    ['throttle-body', gearbox, 'intake-manifold', ['throttle-screws', 'intake-pipe']],
    ['sensor-g42', pulley, 'intake-manifold'],
    ...own.first,
    ['intake-manifold-screws', front, 'intake-manifold'],
    ['intake-manifold', own.manifold ?? upFront, head, ['intake-manifold-screws', 'throttle-body', 'dipstick', 'dipstick-tube']],
    ['intake-manifold-gasket', front, head, ['intake-manifold']],
    ...own.fuel,
    // Top
    ['oil-filler-cap', up, 'cylinder-head-cover', ['intake-manifold']],
    ['wiring-rear', [0.8, 0.6, 0], 'cylinder-head-cover', ['intake-manifold']],
    ['ignition-coil-#', plug, 'cylinder-head-cover', ['intake-manifold', 'wiring-rear']],
    ['spark-plug-insulator-#', plug, 'spark-plug-#', ['ignition-coil-#']],
    ['spark-plug-#', plug, head, ['ignition-coil-#', 'spark-plug-insulator-#', 'intake-manifold']],
    // Ribbed belt and alternator
    ['ribbed-belt', pulley, block, ['ribbed-belt-tensioner']],
    ['ribbed-belt-tensioner-bolt', pulley, 'ribbed-belt-tensioner'],
    ['ac-compressor-clutch', pulley, 'ac-compressor', ['ribbed-belt']],
    ['ac-compressor-bolts', front, 'ac-compressor'],
    ['ac-compressor', front, block, ['ribbed-belt', 'ac-compressor-bolts', 'ac-compressor-clutch']],
    ['ribbed-belt-roller', pulley, 'ribbed-belt-tensioner', ['ribbed-belt-tensioner']],
    ['ribbed-belt-tensioner', pulley, head, ['ribbed-belt-tensioner-bolt']],
    ['ribbed-belt-idler-bolt', pulley, 'ribbed-belt-idler', ['ribbed-belt']],
    ['ribbed-belt-idler', pulley, 'alternator-bracket', ['ribbed-belt', 'ribbed-belt-idler-bolt']],
    ['alternator-bolts', pulley, 'alternator', ['ribbed-belt', 'ribbed-belt-idler']],
    ['alternator-rotor', pulley, 'alternator', ['ribbed-belt']],
    ['alternator', front, 'alternator-bracket', ['ribbed-belt', 'alternator-bolts', 'alternator-rotor']],
    ['alternator-bracket-bolts', front, 'alternator-bracket', ['alternator']],
    ['alternator-bracket', front, block, ['alternator', 'alternator-bracket-bolts', 'ribbed-belt-idler', 'ribbed-belt']],
    // Oil filter and cooler
    ['oil-pressure-switch', front, 'oil-filter-holder', ['wiring-front']],
    ['oil-filter-cap', down, 'oil-filter-holder'],
    ['oil-filter', down, 'oil-filter-holder', ['oil-filter-cap']],
    ['oil-cooler', front, 'oil-filter-holder'],
    ['oil-filter-holder-bolts', front, 'oil-filter-holder', ['oil-cooler', 'oil-filter', 'oil-filter-cap']],
    ['oil-filter-holder', front, block, ['oil-filter-holder-bolts', 'oil-cooler', 'wiring-front', 'dipstick-tube']],
    // Exhaust
    ['lambda-probe-#', probeOut, 'catalyst-1'],
    ['catalyst-bolts-1', down, 'catalyst-1'], ['catalyst-bolts-2', down, 'catalyst-2'],
    ['catalyst-core-1', down, 'catalyst-1', ['catalyst-1']], ['catalyst-core-2', down, 'catalyst-2', ['catalyst-2']],
    ['catalyst-1', down, 'exhaust-manifold-1', ['catalyst-bolts-1', 'lambda-probe-1', 'lambda-probe-2']], ['catalyst-2', down, 'exhaust-manifold-2', ['catalyst-bolts-2', 'lambda-probe-3', 'lambda-probe-4']],
    ['exhaust-manifold-nuts-1', back, 'exhaust-manifold-1'], ['exhaust-manifold-nuts-2', back, 'exhaust-manifold-2'],
    ['exhaust-manifold-1', back, head, ['exhaust-manifold-nuts-1']], ['exhaust-manifold-2', back, head, ['exhaust-manifold-nuts-2']],
    ['exhaust-manifold-gasket', back, head, ['exhaust-manifold-1', 'exhaust-manifold-2']],
    // Coolant
    ['sensor-g62', down, 'thermostat-housing', ['ribbed-belt', 'ribbed-belt-tensioner']],
    ['coolant-hoses', pulley, 'thermostat-housing', ['ribbed-belt-tensioner']],
    ['coolant-pipe', pulley, block, ['coolant-hoses', 'ribbed-belt-tensioner']],
    ['thermostat-housing-screws', pulley, 'thermostat-housing', ['sensor-g62']],
    ['thermostat', pulley, 'thermostat-housing', ['thermostat-housing']],
    ['thermostat-spring', pulley, 'thermostat', ['thermostat', 'thermostat-housing']],
    ['thermostat-housing', pulley, head, ['thermostat-housing-screws', 'coolant-hoses']],
    ['coolant-pump-pulley-bolts', pulley, 'coolant-pump-pulley', ['ribbed-belt']],
    ['coolant-pump-pulley', pulley, 'coolant-pump', ['ribbed-belt', 'coolant-pump-pulley-bolts', 'ribbed-belt-tensioner']],
    ['coolant-pump-bolts', pulley, 'coolant-pump', ['coolant-pump-pulley']],
    ['coolant-pump-impeller', gearbox, 'coolant-pump', ['coolant-pump', 'coolant-pump-pulley']],
    ['coolant-pump', pulley, block, ['coolant-pump-bolts', 'coolant-pump-pulley']],
    // Pulley end
    ['crank-bolt', pulley, 'crank-pulley', ['ribbed-belt']],
    ['crank-pulley', pulley, block, ['ribbed-belt', 'crank-bolt']],
    ['front-flange-screws', pulley, 'front-flange', ['crank-pulley']],
    ['crank-seal-front', pulley, 'front-flange', ['crank-pulley']],
    ['front-flange', pulley, block, ['front-flange-screws', 'crank-pulley']],
    // Sensors
    ['sensor-g61', front, block, ['wiring-front']], ['sensor-g66', back, block, ['catalyst-1']], ['sensor-g28', front, block, ['wiring-rear']],
    ['sensor-g40', gearbox, 'chain-cover-top', ['wiring-rear']], ['sensor-g163', gearbox, 'chain-cover-top', ['wiring-rear']],
    // Cover of the head
    ['cylinder-head-cover-screws', up, 'cylinder-head-cover', ['intake-manifold']],
    ['cylinder-head-cover', up, head, ['cylinder-head-cover-screws', 'intake-manifold', ...coils]],
    // Flywheel, then the covers over the chains
    ['flywheel-second-mass', gearbox, 'flywheel'],
    ['flywheel-springs', gearbox, 'flywheel', ['flywheel-second-mass']],
    ['flywheel-bolts', gearbox, 'flywheel', ['flywheel-second-mass']],
    ['flywheel', gearbox, block, ['flywheel-bolts']],
    ['chain-cover-top-screws', gearbox, 'chain-cover-top', ['flywheel', 'wiring-rear']],
    ['inlet-control-valve', gearbox, 'control-housing'],
    ['exhaust-control-valve', gearbox, 'control-housing'],
    ['chain-cover-top', gearbox, head, ['chain-cover-top-screws', 'cylinder-head-cover', 'inlet-control-valve', 'exhaust-control-valve', 'flywheel']],
    ['crank-seal-rear', gearbox, 'chain-cover-bottom', ['flywheel']],
    ['chain-cover-bottom-screws', gearbox, 'chain-cover-bottom', ['flywheel']],
    ['chain-cover-bottom', gearbox, block, ['chain-cover-bottom-screws', 'flywheel', 'crank-seal-rear', 'chain-cover-top']],
    // Cam chain
    ['cam-chain-top-rail-screws', gearbox, 'cam-chain-top-rail', [...covers]],
    ['cam-chain-top-rail', gearbox, 'control-housing', [...covers, 'cam-chain-top-rail-screws']],
    ['cam-chain-tensioner', back, head, ['exhaust-manifold-2', 'catalyst-2']],
    ['cam-chain-tensioner-spring', back, 'cam-chain-tensioner', ['cam-chain-tensioner']],
    ['cam-chain-tensioner-piston', back, 'cam-chain-tensioner', ['cam-chain-tensioner', 'cam-chain-tensioner-spring']],
    ['cam-chain-rail-pin', gearbox, 'cam-chain-rail', [...covers]],
    ['cam-chain-rail', gearbox, head, [...covers, 'cam-chain-rail-pin']],
    ['cam-chain-guide-rail-screws', gearbox, 'cam-chain-guide-rail', [...covers]],
    ['cam-chain-guide-rail', gearbox, head, [...covers, 'cam-chain-guide-rail-screws']],
    ...own.chains,
    ['cam-chain', gearbox, block, [...covers, 'cam-chain-rail', 'cam-chain-guide-rail', 'cam-chain-top-rail', 'cam-chain-tensioner']],
    ...(['inlet', 'exhaust'] as const).flatMap((s): Row[] => [
      [`${s}-adjuster-bolt`, gearbox, `${s}-adjuster-rotor`, [...covers]],
      [`${s}-adjuster-cover`, gearbox, `${s}-adjuster-housing`, [...covers, `${s}-adjuster-bolt`]],
      [`${s}-adjuster-rotor`, gearbox, `${s}-camshaft`, [`${s}-adjuster-bolt`, `${s}-adjuster-cover`]],
      [`${s}-adjuster-housing`, gearbox, `${s}-camshaft`, ['cam-chain', `${s}-adjuster-cover`, `${s}-adjuster-rotor`]],
    ]),
    ['control-housing-screws', gearbox, 'control-housing', [...covers, 'cam-chain-top-rail', 'inlet-adjuster-housing', 'exhaust-adjuster-housing']],
    ['control-housing', gearbox, head, ['control-housing-screws', 'cam-chain', 'cam-chain-top-rail', 'inlet-adjuster-housing', 'exhaust-adjuster-housing', 'inlet-control-valve', 'exhaust-control-valve']],
    // Lower chain
    ['intermediate-shaft-bolt', gearbox, 'intermediate-sprockets', [...covers]],
    ['intermediate-sprockets', gearbox, own.shaft, ['intermediate-shaft-bolt', 'cam-chain', 'primary-chain']],
    ['primary-chain-tensioner-screws', gearbox, 'primary-chain-tensioner', [...covers]],
    ['primary-chain-tensioner-piston', gearbox, 'primary-chain-tensioner', ['primary-chain-tensioner']],
    ['primary-chain-tensioner-spring', gearbox, 'primary-chain-tensioner', ['primary-chain-tensioner-piston', 'primary-chain-tensioner']],
    ['primary-chain-tensioner', gearbox, block, [...covers, 'primary-chain-tensioner-screws']],
    ['primary-chain-rail-pin', gearbox, 'primary-chain-rail', [...covers]],
    ['primary-chain-rail', gearbox, block, [...covers, 'primary-chain-rail-pin']],
    ['primary-chain-guide-rail-screws', gearbox, 'primary-chain-guide-rail', [...covers]],
    ['primary-chain-guide-rail', gearbox, block, [...covers, 'primary-chain-guide-rail-screws', 'cam-chain', 'cam-chain-guide-rail']],
    ['primary-chain', gearbox, block, [...covers, 'primary-chain-rail', 'primary-chain-guide-rail', 'cam-chain']],
    // Sump
    ['drain-plug', back, 'sump'],
    ['sensor-g266', down, 'sump'],
    ['sump-bolts', down, 'sump'],
    ['sump', down, block, ['sump-bolts', 'flywheel', 'chain-cover-bottom']],
    ['sump-baffle', down, block, ['sump', ...own.pump.map((r) => r[0]).filter((id) => /pickup|housing/.test(id))]],
    ...own.pump,
    // Camshafts and valves
    ['inlet-camshaft-cap-screws', up, 'inlet-camshaft-caps', ['cylinder-head-cover']],
    ['exhaust-camshaft-cap-screws', up, 'exhaust-camshaft-caps', ['cylinder-head-cover']],
    ['inlet-camshaft-caps', up, head, ['inlet-camshaft-cap-screws', 'cylinder-head-cover']],
    ['exhaust-camshaft-caps', up, head, ['exhaust-camshaft-cap-screws', 'cylinder-head-cover']],
    ['inlet-camshaft', up, head, [caps[0]!, 'inlet-adjuster-rotor', 'inlet-adjuster-housing', 'control-housing']],
    ['exhaust-camshaft', up, head, [caps[1]!, 'exhaust-adjuster-rotor', 'exhaust-adjuster-housing', 'control-housing']],
    ...valves,
    ['head-bolts', up, head, ['inlet-camshaft', 'exhaust-camshaft', ...(own.boltNeeds ?? [])]],
    [head, up, block, ['head-bolts', 'cam-chain', 'cam-chain-rail', 'cam-chain-guide-rail', 'chain-cover-top', 'coolant-hoses', 'exhaust-manifold-1', 'exhaust-manifold-2', ...own.headNeeds]],
    ['head-gasket', up, block, [head]],
    // Pistons and crankshaft
    ['ring-top-#', bore, 'piston-#', [head, 'head-gasket', 'rod-cap-#', 'piston-#']],
    ['ring-second-#', bore, 'piston-#', ['ring-top-#', 'piston-#']],
    ['ring-oil-#', bore, 'piston-#', ['ring-second-#', 'piston-#']],
    ['pin-clips-#', gearbox, 'piston-#', ['piston-#']],
    ['piston-pin-#', gearbox, 'piston-#', ['pin-clips-#', 'piston-#']],
    ['rod-bolts-#', rod, 'rod-cap-#', own.blockNeeds],
    ['rod-cap-#', rod, block, ['rod-bolts-#']],
    ['rod-shells-#', down, 'rod-#', ['rod-cap-#', 'piston-#']],
    ['piston-#', bore, block, [head, 'head-gasket', 'rod-cap-#']],
    ['rod-#', down, 'piston-#', ['piston-pin-#', 'rod-cap-#', 'piston-#']],
    ['main-cap-bolts-#', down, 'main-cap-#', own.blockNeeds],
    ['main-cap-#', down, block, ['main-cap-bolts-#']],
    ['speed-sender-ring', gearbox, 'crankshaft', ['crankshaft', 'sensor-g28']],
    ['crankshaft', down, block, [...list('main-cap', 7), ...list('piston', 6), 'flywheel', 'crank-pulley', 'crank-seal-front', 'front-flange', 'primary-chain', 'sensor-g28', 'chain-cover-bottom', ...own.blockNeeds]],
    ['main-shells-#', down, block, ['crankshaft']],
  ]
  const all = steps(rows, { [head]: [1500, 0, 0], 'piston-#': [-1500, 0, 0] }, 6)
  // Two probes sit in each half of the exhaust
  return all.filter((s) => !/^lambda-probe-[56]$/.test(s.id)).map((s) => {
    const probe = /^lambda-probe-(\d)$/.exec(s.id)
    return probe ? { ...s, on: Number(probe[1]) % 2 ? `exhaust-manifold-${Number(probe[1]) < 3 ? 1 : 2}` : `catalyst-${Number(probe[1]) < 3 ? 1 : 2}` } : s
  })
}
