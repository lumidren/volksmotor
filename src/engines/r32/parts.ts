import type { Family, Fault } from '../info'
import { vrFamilies, writer } from '../vr6/texts'
import { facts } from './facts'
import { partIds } from './partIds'

/** Reported by owners and databases. Trust C: nobody has measured how often. */
export const faults: Record<string, Fault> = {
  oil: { text: 'Many owners complain that the engine uses a lot of oil.', sources: ['mymotorlist-bub'] },
  chain: { text: 'The timing chains do not last for ever. They are at the gearbox end, so changing them is difficult and expensive.', sources: ['mymotorlist-bub'] },
  coils: { text: 'Ignition coils fail, and the engine then runs roughly.', sources: ['mymotorlist-bub', 'motorreviewer-vr6-32'] },
  water: { text: 'The cooling system with its two water pumps is not thought to be reliable. The second pump is electric and not in this model.', sources: ['mymotorlist-bub'] },
  belt: { text: 'The tensioner of the ribbed belt is a known weak point.', sources: ['motorreviewer-vr6-32'] },
  flywheel: { text: 'Flywheel bolts can break or come loose under high load.', sources: ['motorreviewer-vr6-32'] },
}
const ssp = ['ssp823603']
const write = writer(partIds, new Set(facts.map((f) => f.id)), faults, ssp)
const { own, general } = write
const book = (id: string, text: Omit<Parameters<typeof own>[1], 'basis'>): Family => own(id, { ...text, basis: 'manual' })

/** What VW's workshop manual and the databases add to the texts that both VR6 engines share */
const manual: Record<string, Partial<Family>> = {
  'crankshaft': { work: ['main-journal-diameter', 'crankpin-diameter', 'crank-play', 'main-play'], sources: ['vw-crank-bub'] },
  'main-shells-#': { work: ['main-play'], sources: ['vw-crank-bub'] },
  'rod-#': { work: ['rod-play', 'rod-clearance'], sources: ['vw-rods-bub'] },
  'rod-bolts-#': { work: ['torque-rod'], sources: ['vw-rods-bub'] },
  'rod-shells-#': { work: ['rod-clearance'], sources: ['vw-rods-bub'] },
  'ring-top-#': { work: ['ring-gap-1'], faults: ['oil'], sources: ['vw-pistons-bub'] }, 'ring-second-#': { work: ['ring-gap-1'], faults: ['oil'], sources: ['vw-pistons-bub'] },
  'ring-oil-#': { work: ['ring-gap-oil'], faults: ['oil'], sources: ['vw-pistons-bub'] },
  'flywheel-bolts': { faults: ['flywheel'], sources: ['motorreviewer-vr6-32'] },
  'sump': { sources: ['vw-sump-bub', 'vw-oil-bub'] }, 'sump-baffle': { sources: ['vw-sump-bub'] },
  'drain-plug': { work: ['torque-drain'], sources: ['vw-sump-bub', 'vw-oil-bub'] },
  'head-bolts': { work: ['torque-head'], notes: [{ text: 'The manual asks for new bolts. The longer ones belong in the middle row.', sources: ['vw-head-bub'] }], sources: ['vw-head-bub'] },
  'intake-valve-#': { sources: ['vw-valves-bub', 'ssp248'] }, 'exhaust-valve-#': { sources: ['vw-valves-bub', 'ssp248'] },
  'intake-follower-#': { sources: ['vw-valve-gear-bub', 'ssp248'] }, 'intake-lifter-#': { sources: ['vw-valve-gear-bub'] },
  'inlet-camshaft-cap-screws': { work: ['torque-caps'], sources: ['vw-camshafts-bub'] },
  'intermediate-shaft-bolt': { work: ['torque-intermediate'], sources: ['vw-chains-bub'] },
  'primary-chain-guide-rail-screws': { work: ['torque-guide-rail'], sources: ['vw-chains-bub'] },
  'primary-chain-tensioner-screws': { work: ['torque-primary-tensioner'], sources: ['vw-chains-bub'] },
  'cam-chain-tensioner': { work: ['torque-cam-tensioner'], sources: ['vw-chains-bub'] },
  'inlet-adjuster-housing': { sources: ['motorreviewer-vr6-32'] },
  'inlet-adjuster-bolt': { work: ['torque-adjusters'], notes: [{ text: 'The manual asks for new bolts.', sources: ['vw-chains-bub'] }], sources: ['vw-chains-bub'] },
  'control-housing': { sources: ['vw-head-parts-bub'] }, 'inlet-control-valve': { sources: ['vw-head-parts-bub'] }, 'exhaust-control-valve': { sources: ['vw-head-parts-bub'] },
  'control-housing-screws': { work: ['torque-control-housing'], sources: ['vw-camshafts-bub'] },
  'chain-cover-top-screws': { work: ['torque-cover-top'], sources: ['vw-chains-bub'] }, 'chain-cover-bottom-screws': { work: ['torque-cover-low'], sources: ['vw-chains-bub'] },
  'oil-filter': { sources: ['vw-filter-bub', 'vw-oil-bub'] }, 'oil-filter-cap': { work: ['torque-filter-cap', 'torque-filter-drain'], sources: ['vw-filter-bub'] },
  'oil-pressure-switch': { work: ['oil-switch', 'torque-oil-switch'], sources: ['vw-filter-bub'] },
  'coolant-pump-bolts': { work: ['torque-coolant-pump'], sources: ['vw-coolant-pump-bub'] }, 'coolant-pump-pulley-bolts': { work: ['torque-coolant-pulley'], sources: ['vw-coolant-pump-bub'] },
  'coolant-pump': { sources: ['mymotorlist-bub'] }, 'coolant-pump-impeller': { sources: ['mymotorlist-bub'] },
  'thermostat-housing': { sources: ['vw-head-parts-bub'] }, 'sensor-g40': { sources: ['vw-head-parts-bub'] }, 'sensor-g163': { sources: ['vw-head-parts-bub'] },
  'intake-manifold-screws': { work: ['torque-intake'], sources: ['vw-intake-bub'] },
  'exhaust-manifold-#': { sources: ['vw-exhaust-bub'] }, 'lambda-probe-#': { work: ['torque-lambda'], sources: ['vw-exhaust-bub', 'vw-data-bub'] },
  'spark-plug-#': { facts: ['spark-plug-type', 'plug-gap'], work: ['torque-spark-plug'], sources: ['vw-plugs-bub'] },
  'ignition-coil-#': { sources: ['mymotorlist-bub', 'motorreviewer-vr6-32'] },
  'sensor-g61': { sources: ['vw-data-bub'] }, 'sensor-g66': { sources: ['vw-data-bub'] }, 'sensor-g266': { sources: ['vw-sump-bub'] },
  'ribbed-belt': { sources: ['motorreviewer-vr6-32'] }, 'ribbed-belt-tensioner': { sources: ['motorreviewer-vr6-32'] },
}

export const families: readonly Family[] = [
  own('cylinder-block', {
    name: 'Cylinder block', group: 'bottom', basis: 'manual', what: 'The large casting that holds the cylinders and the crankshaft.',
    how: 'Six cylinders stand in two rows, but the rows lean apart by only a small angle. They are pushed into each other like the teeth of a zip. So a six-cylinder engine is hardly longer than one with four, and both rows fit under one cylinder head. That is what the name VR means: a V engine that is built like one in a row.',
    links: ['cylinder-head', 'crankshaft', 'piston-1', 'primary-chain', 'coolant-pump'], facts: ['layout', 'displacement', 'bore', 'stroke', 'v-angle', 'crank-offset', 'cylinder-spacing'], faults: ['oil'], sources: ['vw-data-bub', ...ssp, 'mymotorlist-bub'],
  }),
  general('piston-#', {
    name: 'Piston #', group: 'bottom', what: 'Turns the pressure of the burning mixture into a push on the crankshaft.',
    how: 'The piston draws mixture in, compresses it, is pushed down by the fire and pushes the exhaust gas out. This takes two turns of the crankshaft. Its crown is slanted, because the cylinder leans but the head above it lies flat. So a piston of one row does not fit into the other row the same way round. Its exact shape is an estimate.',
    links: ['ring-top-#', 'piston-pin-#', 'rod-#', 'cylinder-block', 'spark-plug-#'], facts: ['bore', 'stroke', 'compression', 'v-angle'], faults: ['oil'], sources: ['vw-data-bub', 'vw-pistons-bub', 'mymotorlist-bub'],
  }),
  own('cylinder-head', {
    name: 'Cylinder head', group: 'head', basis: 'manual', what: 'Closes all six cylinders and lets air in and exhaust gas out.',
    how: 'One head covers both rows. All the air comes in at the front and all the exhaust gas leaves at the back. So each row has one short way and one long way through the head. Long valves reach across to the far row. The fuel injectors stand in the head and spray into the inlet ports.',
    links: ['head-gasket', 'inlet-camshaft', 'exhaust-camshaft', 'intake-valve-1a', 'intake-valve-2a', 'intake-manifold', 'exhaust-manifold-1'], facts: ['valve-gear', 'compression', 'valve-spacing', 'camshaft-height'], work: ['camshaft-height'], sources: ['vw-valve-gear-bub', 'vw-head-parts-bub', ...ssp, 'ssp248'],
  }),
  general('cylinder-head-cover', {
    name: 'Cylinder head cover', group: 'head', what: 'Closes the top of the engine and carries the ignition coils.', how: 'Oil splashes around the camshafts below it. Gas that leaks past the pistons is led from here back to the intake to be burned. The model does not show that hose. Its shape is an estimate.',
    links: ['inlet-camshaft', 'exhaust-camshaft', 'ignition-coil-1', 'oil-filler-cap', 'cylinder-head-cover-screws'],
  }),
  own('cam-chain', {
    name: 'Cam chain', group: 'timing', what: 'Brings the drive from the intermediate wheel to both camshafts.', how: 'This is the second of two stages. The chain runs over both cam adjusters, so the two camshafts always keep time with each other and with the pistons. When it stretches, the valves open too late.',
    links: ['intermediate-sprockets', 'inlet-adjuster-housing', 'exhaust-adjuster-housing', 'cam-chain-rail', 'cam-chain-tensioner'], facts: ['chain-pitch', 'cam-links', 'cam-teeth', 'cam-drive-teeth'], work: ['cam-marks'], faults: ['chain'], sources: [...ssp, 'vw-timing-bub', 'mymotorlist-bub'],
  }),
  // ------------------------------------------------------------ oil pump and its drive
  book('intermediate-shaft', {
    name: 'Intermediate shaft', group: 'oil', what: 'Carries the two wheels between the chains and drives the oil pump.', how: 'It turns in the side of the block. A small gear behind its wheels turns an upright shaft that reaches down to the oil pump.',
    links: ['intermediate-sprockets', 'oil-pump-drive-gear', 'oil-pump-drive-shaft', 'primary-chain'], facts: ['primary-crank-teeth', 'primary-teeth'], sources: ['vw-sump-bub', 'vw-chains-bub'],
  }),
  book('oil-pump-drive-gear', { name: 'Drive gear for the oil pump', group: 'oil', what: 'Turns the upright shaft of the oil pump.', how: 'The two shafts cross each other. So the real gears have slanted teeth, like a screw and its wheel. The model shows straight teeth, and their numbers and sizes are estimated.', links: ['intermediate-shaft', 'oil-pump-drive-shaft'], sources: ['vw-sump-bub'] }),
  book('oil-pump-drive-shaft', { name: 'Drive shaft of the oil pump', group: 'oil', what: 'Brings the drive down to the oil pump in the sump.', how: 'It passes through the block beside the last main bearing. Its lower end turns the first gear of the pump. The places and the lean of the shaft are estimated.', links: ['oil-pump-drive-gear', 'oil-pump-gear-1', 'oil-pump-drive-cover'], sources: ['vw-sump-bub'] }),
  book('oil-pump-drive-cover', { name: 'Cover of the oil pump drive', group: 'oil', what: 'Closes the opening above the upright shaft.', how: 'A seal ring under it keeps the oil in. With the cover off, the drive can be lifted out upwards.', links: ['oil-pump-drive-shaft', 'cylinder-block'], sources: ['vw-sump-bub'] }),
  book('oil-pump-housing', { name: 'Oil pump', group: 'oil', what: 'Presses oil to all bearings.', how: 'It sits in the sump and draws oil in through the pickup. Two gears press it up to the filter. A valve inside opens when the pressure gets too high. The model does not show that valve, nor the pipe from the pump to the block.', links: ['oil-pump-gear-1', 'oil-pump-pickup', 'oil-pump-drive-shaft', 'oil-pump-cover', 'sump'], facts: ['oil-relief'], work: ['oil-relief', 'oil-pump-play'], sources: ['vw-oil-pump-bub', 'vw-sump-bub'] }),
  book('oil-pump-gear-#', { name: 'Oil pump gear #', group: 'oil', what: 'Two gears that run in each other and move the oil.', how: 'The upright shaft turns the first gear, and that turns the second. Oil fills the gaps between the teeth and is carried around the outside. In the middle the teeth mesh, so the oil cannot go back and is pressed out.', links: ['oil-pump-housing', 'oil-pump-drive-shaft', 'oil-pump-cover'], work: ['oil-pump-play'], sources: ['vw-oil-pump-bub'] }),
  book('oil-pump-cover', { name: 'Oil pump cover', group: 'oil', what: 'Closes the room of the gears.', how: 'It lies very close to the gears, so that little oil can slip back.', links: ['oil-pump-housing', 'oil-pump-cover-screws', 'oil-pump-gear-1'], work: ['oil-pump-play'], sources: ['vw-oil-pump-bub'] }),
  general('oil-pump-screws', { name: 'Screws of the oil pump', group: 'oil', what: 'Hold the pump under the block.', how: 'The pump hangs from two legs. Its places in the model are estimated.', links: ['oil-pump-housing', 'cylinder-block'], sources: ['vw-oil-pump-bub'] }),
  // ------------------------------------------------------------ intake and fuel
  own('intake-manifold', {
    name: 'Intake manifold', group: 'intake', what: 'Shares the air between the six cylinders, on two ways of different length.',
    how: 'Long pipes lead the air from the main chamber over the engine to the head. Each time a valve opens or shuts, a pressure wave runs through the pipe and back. At the right speed it pushes extra air into the cylinder. For high speed the way has to be shorter. Then a barrel opens a second chamber close to the head.',
    links: ['intake-barrel', 'throttle-body', 'intake-barrel-motor', 'cylinder-head', 'sensor-g42'], facts: ['barrel-low', 'barrel-high'], sources: [...ssp, 'vw-data-bub'],
  }),
  own('intake-barrel', { name: 'Change-over barrel', group: 'intake', what: 'Opens and closes the second chamber of the manifold.', how: 'It is a tube with six windows. When it turns, the windows line up with the short pipes. VW’s document says it is open at idle, shuts at {barrel-low} and opens again at {barrel-high}. Shut means more torque, open means more power.', links: ['intake-manifold', 'intake-barrel-motor'], facts: ['barrel-low', 'barrel-high'] }),
  own('intake-barrel-motor', { name: 'Vacuum motor of the barrel', group: 'intake', what: 'Turns the change-over barrel.', how: 'Vacuum pulls a diaphragm in the can, and a rod turns the barrel. An electric valve switches the vacuum. A small tank stores it, because at full throttle there is hardly any in the manifold. Valve and tank are not in this model.', links: ['intake-barrel', 'intake-manifold'] }),
  general('sensor-g42', { name: 'Intake air temperature sender G42', code: 'G42', group: 'sensors', what: 'Measures how warm the incoming air is.', how: 'Warm air is thinner than cold air. So the engine computer needs the temperature to work out how much air the cylinders get. Its place in the model is an estimate.', links: ['intake-manifold'], sources: ['vw-intake-bub'] }),
  book('fuel-rail', { name: 'Fuel rail', group: 'fuel', what: 'Brings fuel to all six injectors.', how: 'This engine still sprays its fuel into the inlet ports, not into the cylinders. A low pressure is enough for that. An electric pump in the fuel tank makes it, so there is no high-pressure pump on this engine.', links: ['injector-1', 'fuel-rail-valve', 'intake-manifold'], sources: ['vw-fuel-rail-bub'] }),
  book('fuel-rail-valve', { name: 'Bleeder valve of the fuel rail', group: 'fuel', what: 'Lets air out of the rail.', how: 'It is closed with a cap. The rail is under pressure, so nobody should press on it without care.', links: ['fuel-rail'], sources: ['vw-fuel-rail-bub'] }),
  general('injector-#', { name: 'Injector #', group: 'fuel', what: 'Sprays fuel onto the two inlet valves of its cylinder.', how: 'A magnet lifts a needle for a few thousandths of a second. The fuel hits the warm valves and mixes with the air on its way in. It also washes the valves, so carbon does not build up on them as it does with direct injection. The moment of spraying in the animation is an estimate.', links: ['fuel-rail', 'cylinder-head', 'intake-valve-#a'], sources: ['vw-fuel-rail-bub'] }),
  // ------------------------------------------------------------ exhaust
  book('catalyst-#', { name: 'Catalyst #', group: 'exhaust', what: 'Cleans the exhaust gas of three cylinders.', how: 'There is one for the first three cylinders and one for the other three. It sits close to the engine, because most of the cleaning only starts when it is hot. The pipes that follow belong to the car and are not in this model. Its shape is an estimate.', links: ['catalyst-core-#', 'exhaust-manifold-#', 'catalyst-bolts-#'], facts: ['emissions', 'secondary-air'], sources: ['vw-exhaust-bub', 'vw-data-bub'] }),
  ...vrFamilies(write, manual),
]
