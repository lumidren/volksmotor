import { book, estimate, from, row, unknown } from '../factMakers'
import type { Fact } from '../types'

/** Škoda's workshop manual for the Octavia, which names the BWA. */
const manual = (source: string, note?: string) => from('A', ['BWA'], [source], note)
/** VW's training document. Its drawing of the block carries the code AXX, the forerunner with the same size and output. */
const ssp = (note?: string) => from('A', ['AXX'], ['ssp821503'], note)
const drawing = 'Measured from a drawing without a scale in VW’s training document for the AXX. Scale taken from the documented bore.'
const measured = estimate(drawing, ['ssp821503'])
const shape = (note = 'No source found. Chosen so that the parts around it fit.') => estimate(note)

const documented: Fact[] = [
  row('layout', 'Layout', 'Inline 4, 16 valves, double overhead cam, turbocharger', undefined, manual('sk-data')),
  row('displacement', 'Displacement', 1984, 'cc', manual('sk-data')),
  row('bore', 'Bore', 82.5, 'mm', manual('sk-data')),
  row('stroke', 'Stroke', 92.8, 'mm', manual('sk-data')),
  row('compression', 'Compression ratio', 10.5, ':1', manual('sk-data')),
  row('engine-power', 'Maximum power', 147, 'kW', manual('sk-data')),
  row('engine-power-speed', 'Speed at maximum power', 5700, 'rpm', manual('sk-data', 'The training document for the AXX gives 5100 to 6600 rpm.')),
  row('engine-torque', 'Maximum torque', 280, 'Nm', manual('sk-data')),
  row('engine-torque-speed', 'Speed at maximum torque', 2000, 'rpm', manual('sk-data', 'The training document for the AXX gives 1800 to 4700 rpm.')),
  row('engine-control', 'Engine control', 'Bosch Motronic MED 9.1', undefined, manual('sk-data')),
  row('combustion', 'Combustion mode', 'Homogeneous', undefined, manual('sk-data')),
  row('fuel', 'Fuel', 'Unleaded, 98 RON; 95 RON with less power', undefined, manual('sk-data')),
  row('emissions', 'Emissions class', 'Euro 4', undefined, manual('sk-data')),
  row('built', 'Built', 'October 2005 to November 2008', undefined, manual('sk-data', 'Dates of the Škoda Octavia.')),
  row('egr', 'Exhaust gas recirculation', 'None', undefined, manual('sk-data')),
  row('sensors-count', 'Knock sensors and lambda probes', '2 and 2', undefined, manual('sk-data')),
  row('cam-drive', 'Cam drive', 'Toothed belt, and a chain between the camshafts', undefined, from('C', ['BWA'], ['mymotorlist-bwa', 'motorreviewer-ea113'], 'The belt is documented by the workshop manual. The chain is named by both databases.')),
  row('turbo', 'Turbocharger', 'KKK K03', undefined, from('C', ['BWA'], ['mymotorlist-bwa', 'motorreviewer-ea113'])),
  row('boost', 'Boost pressure, at most', 0.6, 'bar', from('C', ['BWA'], ['motorreviewer-ea113'], 'Given for the K03 of this family.')),
  row('firing-order', 'Firing order', '1-3-4-2', undefined, from('C', ['BWA'], ['motorreviewer-ea113'], 'Given for the whole family, with the BWA in its list.')),
  row('weight', 'Weight', 155, 'kg', from('C', ['BWA'], ['mymotorlist-bwa'])),
  { id: 'redline', label: 'Redline', ...unknown('No VW source found.') },
  { id: 'idle-speed', label: 'Idle speed', ...unknown('No VW source found.') },
  row('code-place', 'Where the code stands', 'On the head at the right, on the block, and on a sticker on the belt guard', undefined, manual('sk-number')),

  // Bottom end
  row('block-material', 'Block material', 'Cast iron', undefined, ssp()),
  row('head-material', 'Head material', 'Aluminium', undefined, from('C', ['BWA'], ['mymotorlist-bwa'])),
  row('bore-honed', 'Honed bore, basic size', 82.51, 'mm', from('A', ['BWA'], ['vw-pistons'], 'The page is from the chapter on the 2.0 litre turbo engine. It does not repeat the code.')),
  row('piston-diameter', 'Piston diameter, basic size', 82.465, 'mm', from('A', ['BWA'], ['vw-pistons'], 'Without the 0.02 mm graphite coating.')),
  row('ring-gap-1', 'Ring gap, compression rings, new', '0.20 to 0.40', 'mm', from('A', ['BWA'], ['vw-pistons'], 'Wear limit 0.8 mm.')),
  row('ring-gap-oil', 'Ring gap, oil scraper ring, new', '0.25 to 0.50', 'mm', from('A', ['BWA'], ['vw-pistons'], 'Wear limit 0.8 mm.')),
  row('torque-crank-pulley', 'Crank pulley bolts', '10 Nm + 90°', undefined, manual('sk-belt', 'New bolts. VW’s Golf manual says 20 Nm + 90° for its later 2.0 litre turbo engines.')),

  row('main-journal-diameter', 'Main journal diameter', 54, 'mm', manual('sk-crank')),
  row('crankpin-diameter', 'Conrod journal diameter', 47.8, 'mm', manual('sk-crank')),
  row('crank-play', 'Crankshaft end play, new', '0.07 to 0.23', 'mm', manual('sk-crank', 'Wear limit 0.30 mm.')),
  row('rod-play', 'Conrod side play, new', '0.10 to 0.35', 'mm', manual('sk-rods', 'Wear limit 0.40 mm.')),
  row('oil-ring-parts', 'Oil scraper ring', 'In two parts', undefined, manual('sk-rods')),
  row('jet-pressure', 'Piston cooling valve opens at', '1.3 to 1.6', 'bar', manual('sk-rods')),
  row('torque-rod', 'Conrod bolts', '30 Nm + 90°', undefined, manual('sk-rods', 'New bolts, with oil on thread and contact face.')),
  row('torque-jet-valve', 'Piston cooling valve', '27 Nm', undefined, manual('sk-rods')),
  row('diamond-washer', 'Washer behind the crank belt sprocket', 'Coated with diamond, only on the BWA', undefined, manual('sk-drive-plate')),

  // Head
  row('torque-head', 'Cylinder head bolts', '40 Nm + 90° + 90°', undefined, manual('sk-head', 'New bolts, tightened in the order of the manual. Loosen them only when the engine is not more than warm to the touch.')),
  row('torque-cover', 'Cylinder head cover screws', '10 Nm', undefined, manual('sk-cover', 'In several steps, from the inside outwards.')),
  row('torque-frame', 'Bearing frame screws', '8 Nm + 90°', undefined, manual('sk-camshafts', 'From the inside outwards. Head and frame belong together and are only replaced as a pair.')),
  row('torque-cam-sprocket', 'Camshaft sprocket bolt', '50 Nm + 180°', undefined, manual('sk-camshafts')),
  row('torque-n205', 'Cam adjustment valve N205', '4 Nm', undefined, manual('sk-n205')),
  row('torque-intake-studs', 'Studs for the intake manifold', '10 Nm', undefined, manual('sk-head-parts')),
  row('torque-exhaust-studs', 'Studs for the exhaust manifold', '20 Nm', undefined, manual('sk-head-parts', 'With hot bolt paste.')),
  row('inlet-valve-diameter', 'Inlet valve head diameter', 33.85, 'mm', manual('sk-valves', 'Middle of 33.75 to 33.95 mm.')),
  row('inlet-stem-diameter', 'Inlet valve stem diameter', 5.98, 'mm', manual('sk-valves', '5.973 to 5.987 mm.')),
  row('inlet-valve-length', 'Inlet valve length', 103.97, 'mm', manual('sk-valves')),
  row('exhaust-valve-diameter', 'Exhaust valve head diameter', 28, 'mm', manual('sk-valves', 'Middle of 27.90 to 28.10 mm.')),
  row('exhaust-stem-diameter', 'Exhaust valve stem diameter', 5.965, 'mm', manual('sk-valves', '5.958 to 5.972 mm.')),
  row('exhaust-valve-length', 'Exhaust valve length', 101.87, 'mm', manual('sk-valves')),
  row('valve-seat-angle', 'Valve seat angle', 45, '°', manual('sk-valves')),
  row('exhaust-valve-filling', 'Exhaust valves', 'Filled with sodium', undefined, ssp()),
  row('valve-gear', 'Valve operation', 'Roller rocker fingers with hydraulic clearance compensation', undefined, ssp()),
  row('adjuster-range-crank', 'Cam adjuster range at the crankshaft', 42, '°', ssp('Inlet camshaft.')),
  row('adjuster-range-cam', 'Cam adjuster range at the camshaft', 21, '°', ssp('Half of the 42° at the crankshaft.')),

  // Belt and cooling
  row('torque-tensioner', 'Belt tensioner nut', '23 Nm', undefined, manual('sk-belt')),
  row('torque-coolant-pump', 'Coolant pump bolts', '15 Nm', undefined, manual('sk-pump')),
  row('thermostat-opens', 'Thermostat opens at', 87, '°C', manual('sk-cooling')),
  row('torque-coolant-pipe', 'Coolant pipe', '6 Nm', undefined, manual('sk-cooling')),
  row('belt-order', 'Order to put on the belt', 'Tensioner, cam sprocket, coolant pump, guide roller', undefined, manual('sk-belt')),

  // Oil
  row('oil-pressure-2000', 'Oil pressure at 2000 rpm and 80 °C', '2.7 to 4.5', 'bar', from('A', ['BWA'], ['vw-oil-pressure'], 'From the chapter on the 2.0 litre turbo engine. It must not exceed 7.0 bar at higher speed.')),
  row('oil-switch', 'Oil pressure switch F1 closes at', '1.2 to 1.6', 'bar', from('A', ['BWA'], ['vw-oil-pressure'])),
  row('torque-filter-holder', 'Oil filter holder', '15 Nm + 90°', undefined, manual('sk-oil-holder')),
  row('oil-capacity', 'Oil capacity with filter', 4.6, 'L', from('C', ['BWA'], ['mymotorlist-bwa'])),
  row('oil-grade', 'Oil grade', '5W-30', undefined, from('C', ['BWA'], ['mymotorlist-bwa'])),

  // Fuel
  row('fuel-pressure-low', 'Low-pressure fuel', '0.5 to 5', 'bar', ssp()),
  row('fuel-pressure-low-start', 'Low-pressure fuel, hot and cold starts', 6.5, 'bar', ssp()),
  row('fuel-pressure-high', 'High-pressure fuel', '30 to 110', 'bar', ssp()),
  row('fuel-relief-pressure', 'Pressure limiting valve opens at', 120, 'bar', ssp()),
  row('fuel-restrictor', 'Restrictor in the return', 1.5, 'mm', ssp()),
  row('torque-pump-high', 'High-pressure connection on the fuel pump', '40 Nm', undefined, manual('sk-fuel-pump')),
  row('torque-pump-low', 'Low-pressure connection on the fuel pump, until March 2006', '30 Nm', undefined, manual('sk-fuel-pump')),
  row('torque-relief', 'Pressure limiting valve on the rail', '30 Nm', undefined, manual('sk-rail')),
  row('catalyst-heating', 'Time to heat the catalyst to 350 °C', '30 to 40', 's', ssp()),

  // Cars
  row('car-octavia', 'Škoda Octavia RS', '2005 to 2008', undefined, from('A', ['BWA'], ['sk-data'], 'The manual gives October 2005 to November 2008.')),
  row('car-golf-5', 'Golf 5 GTI', '2005 to 2008', undefined, from('C', ['BWA'], ['mymotorlist-bwa'])),
  row('car-jetta-5', 'Jetta 5', '2005 to 2009', undefined, from('C', ['BWA'], ['mymotorlist-bwa'])),
  row('car-passat', 'Passat B6', '2005 to 2008', undefined, from('C', ['BWA'], ['mymotorlist-bwa'])),
  row('car-a3', 'Audi A3, second generation', '2005 to 2009', undefined, from('C', ['BWA'], ['mymotorlist-bwa'])),
  row('car-tt', 'Audi TT, second generation', '2006 to 2008', undefined, from('C', ['BWA'], ['mymotorlist-bwa'])),
  row('car-leon', 'Seat Leon 2', '2005 to 2009', undefined, from('C', ['BWA'], ['mymotorlist-bwa'], 'The database also names a version with less power for this car.')),
  row('car-eos', 'Eos', '2006 to 2009', undefined, from('C', ['BWA'], ['mymotorlist-bwa'], 'VW’s Golf manual names the BWA on its page about the fuel tank of the Eos.')),
]

/** Sizes of the model. Each one is an estimate, unless it stands above. */
const model: Fact[] = [
  row('cylinder-spacing', 'Distance between cylinders', 88, 'mm', estimate('A database gives this for the next generation of 2.0 litre engines with the same bore.', ['motorreviewer-ea888'])),
  row('rod-length', 'Conrod length', 144, 'mm', estimate('A database gives this for the next generation of 2.0 litre engines with the same stroke.', ['motorreviewer-ea888'])),
  row('piston-pin-height', 'Piston pin to crown', 29.6, 'mm', estimate('Follows from a block height of 220 mm, which a database gives for the next generation.', ['motorreviewer-ea888'])),
  row('piston-height', 'Piston height', 50, 'mm', shape()),
  row('pin-diameter', 'Piston pin diameter', 21, 'mm', shape()),
  row('pin-length', 'Piston pin length', 57, 'mm', shape()),
  row('main-bearings', 'Main bearings', 5, undefined, estimate('Counted in VW’s drawing of the crankshaft.', ['ssp821503'])),
  row('bearing-shell-thickness', 'Bearing shell thickness', 1.7, 'mm', shape()),
  row('counterweight-radius', 'Counterweight radius', 73, 'mm', shape()),
  row('main-bolt-thread', 'Main bearing bolt thread', 10, 'mm', shape()),
  row('head-bolt-thread', 'Head bolt thread', 11, 'mm', shape()),
  row('head-bolt-offset', 'Head bolts from the middle', 48, 'mm', shape()),
  row('block-wall', 'Wall of the block casting', 4.5, 'mm', shape()),
  row('bore-wall', 'Cylinder wall', 5.4, 'mm', shape()),
  row('jacket-width', 'Coolant jacket width', 7.5, 'mm', shape()),
  row('jacket-depth', 'Coolant jacket depth', 92, 'mm', shape()),
  row('bore-length', 'Cylinder length', 138, 'mm', shape()),
  row('block-half-width-deck', 'Half width of the block at the top', 74, 'mm', measured),
  row('head-gasket-thickness', 'Head gasket thickness', 1, 'mm', shape()),
  row('camshaft-height', 'Camshafts above the head gasket', 145, 'mm', measured),
  row('camshaft-spacing', 'Distance between camshafts', 112.8, 'mm', measured),
  row('valve-spacing', 'Distance between two valves', 35.5, 'mm', shape()),
  row('inlet-valve-angle', 'Inlet valve angle', 20, '°', measured),
  row('exhaust-valve-angle', 'Exhaust valve angle', 21.5, '°', measured),
  row('inlet-valve-offset', 'Inlet valve from the middle', 15.4, 'mm', measured),
  row('exhaust-valve-offset', 'Exhaust valve from the middle', 18.2, 'mm', measured),
  row('valve-face-height', 'Valve face above the head gasket', 11.6, 'mm', measured),
  row('lifter-angle', 'Angle of the lifters', 28, '°', measured),
  row('cam-base-radius', 'Cam base radius', 16, 'mm', measured),
  row('roller-radius', 'Roller radius of the finger', 9.2, 'mm', measured),
  row('inlet-lift', 'Inlet valve lift', 10.7, 'mm', estimate('VW documents this lift for the CCTA.', ['ssp824803'])),
  row('exhaust-lift', 'Exhaust valve lift', 8, 'mm', estimate('VW documents this lift for the CCTA.', ['ssp824803'])),
  row('inlet-duration', 'Inlet opening', 230, '°', shape('Crank angle. Chosen so that the valves stay clear of the pistons.')),
  row('exhaust-duration', 'Exhaust opening', 220, '°', shape('Crank angle. Chosen so that the valves stay clear of the pistons.')),
  row('inlet-peak', 'Inlet full lift after top dead centre', 126, '°', shape('Crank angle, with the adjuster in its basic position.')),
  row('exhaust-peak', 'Exhaust full lift before top dead centre', 114, '°', shape('Crank angle.')),
  row('belt-pitch', 'Timing belt pitch', 8, 'mm', shape('A usual pitch for a belt of this size.')),
  row('belt-crank-teeth', 'Teeth of the crank sprocket', 23, undefined, estimate('The ratio to the cam sprocket is 1 to 2. The number is chosen to fit the size in VW’s drawing.', ['ssp821503'])),
  row('belt-cam-teeth', 'Teeth of the cam sprocket', 46, undefined, estimate('The ratio to the crank sprocket is 1 to 2. The number is chosen to fit the size in VW’s drawing.', ['ssp821503'])),
  row('belt-pump-teeth', 'Teeth of the coolant pump', 19, undefined, estimate('Chosen to fit the size in VW’s drawing.', ['ssp821503'])),
  row('belt-teeth', 'Teeth of the timing belt', 138, undefined, shape('Follows from the pitch and the places of the wheels in the drawing.')),
  row('cam-chain-pitch', 'Cam chain pitch', 9.525, 'mm', shape('A usual pitch for a roller chain.')),
  row('cam-chain-teeth', 'Teeth of the cam chain sprockets', 20, undefined, shape()),
  row('cam-chain-links', 'Links of the cam chain', 44, undefined, shape()),
  row('unit-chain-pitch', 'Oil pump chain pitch', 8, 'mm', shape('A usual pitch for a roller chain.')),
  row('unit-chain-links', 'Links of the oil pump chain', 74, undefined, shape()),
  row('unit-crank-teeth', 'Oil pump chain, teeth on the crankshaft', 24, undefined, shape()),
  row('unit-pump-teeth', 'Teeth of the oil pump sprocket', 20, undefined, shape()),
  row('unit-balance-teeth', 'Teeth of the balance shaft sprocket', 18, undefined, shape('With the gears behind it the balance shafts turn twice as fast as the crankshaft.')),
]

export const facts: readonly Fact[] = [...documented, ...model]
export const { fact, dim, text } = book(facts)
