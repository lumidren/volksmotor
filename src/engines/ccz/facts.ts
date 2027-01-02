import { book, estimate, from, row, unknown } from '../factMakers'
import type { Fact } from '../types'

const both = ['CCZA', 'CCZB'] as const
/** VW's workshop manual for the Golf 6. Its chapter on this engine names the codes CCZA to CCZD. */
const manual = (source: string, note?: string) => from('A', [...both], [source], note)
/** VW's training document for the CCTA and CBFA, sister engines with the same size and the output of the CCZA. */
const ssp = (note?: string) => from('A', ['CCTA', 'CBFA'], ['ssp824803'], note)
const list = (sources: string[], note?: string) => from('C', [...both], sources, note)
const drawing = 'Measured from a drawing without a scale in VW’s training document for the CCTA.'
const measured = estimate(drawing, ['ssp824803'])
const asBwa = estimate('Taken from the model of the BWA. The height of the camshafts in VW’s drawing for the CCTA fits it within 2 %.', ['ssp824803'])
const shape = (note = 'No source found. Chosen so that the parts around it fit.') => estimate(note)

const documented: Fact[] = [
  row('layout', 'Layout', 'Inline 4, 16 valves, double overhead cam, turbocharger', undefined, ssp()),
  row('displacement', 'Displacement', 1984, 'cc', ssp()),
  row('bore', 'Bore', 82.5, 'mm', ssp()),
  row('stroke', 'Stroke', 92.8, 'mm', ssp()),
  row('compression', 'Compression ratio', 9.6, ':1', ssp()),
  row('engine-power', 'Maximum power, CCZA', 147, 'kW', from('C', ['CCZA'], ['motorreviewer-ea888'], 'VW documents the same value for the CCTA.')),
  row('engine-power-speed', 'Speed at maximum power, CCZA', '5100 to 6000', 'rpm', from('C', ['CCZA'], ['motorreviewer-ea888'])),
  row('engine-power-cczb', 'Maximum power, CCZB', 155, 'kW', from('C', ['CCZB'], ['motorreviewer-ea888'])),
  row('engine-power-speed-cczb', 'Speed at maximum power, CCZB', '5300 to 6200', 'rpm', from('C', ['CCZB'], ['motorreviewer-ea888'])),
  row('engine-torque', 'Maximum torque', 280, 'Nm', list(['mymotorlist-ccza', 'mymotorlist-cczb'], 'VW documents the same value for the CCTA.')),
  row('engine-torque-speed', 'Speed at maximum torque, CCZA', '1700 to 5000', 'rpm', from('C', ['CCZA'], ['motorreviewer-ea888'], 'VW documents the same for the CCTA.')),
  row('engine-torque-speed-cczb', 'Speed at maximum torque, CCZB', '1700 to 5200', 'rpm', from('C', ['CCZB'], ['motorreviewer-ea888'])),
  row('engine-torque-speed-ccta', 'Speed at maximum torque, CCTA', '1700 to 5000', 'rpm', ssp()),
  row('engine-power-ccta', 'Maximum power, CCTA', 147, 'kW', ssp()),
  row('engine-power-speed-ccta', 'Speed at maximum power, CCTA', '5100 to 6000', 'rpm', ssp()),
  row('engine-torque-ccta', 'Maximum torque, CCTA', 280, 'Nm', ssp()),
  row('engine-control', 'Engine control', 'Bosch Motronic MED 17.5', undefined, ssp()),
  row('cam-drive', 'Cam drive', 'Toothed chain at the pulley end', undefined, ssp()),
  row('firing-order', 'Firing order', '1-3-4-2', undefined, ssp()),
  row('weight', 'Weight', 142, 'kg', list(['mymotorlist-ccza', 'mymotorlist-cczb'], 'VW documents 144 kg for the CCTA.')),
  row('turbo', 'Turbocharger', 'KKK K03', undefined, list(['mymotorlist-ccza', 'mymotorlist-cczb'])),
  { id: 'boost', label: 'Boost pressure', ...unknown('No source opened gives it for these codes.') },
  row('fuel', 'Fuel', '95 RON, or 91 RON', undefined, ssp('The document only says 95/91 RON.')),
  row('emissions', 'Emissions class', 'Euro 5', undefined, list(['mymotorlist-ccza', 'mymotorlist-cczb'])),
  row('built', 'Built', '2008 to 2015', undefined, list(['mymotorlist-ccza', 'mymotorlist-cczb'], 'The CCZB from 2009.')),
  { id: 'redline', label: 'Redline', ...unknown('No VW source found.') },
  { id: 'idle-speed', label: 'Idle speed', ...unknown('No VW source found.') },

  // Bottom end
  row('block-material', 'Block material', 'Cast iron', undefined, ssp()),
  row('head-material', 'Head material', 'Cast aluminium, AlSi10Mg', undefined, ssp()),
  row('bore-honed', 'Honed bore, basic size', 82.51, 'mm', manual('vw-pistons-ccz')),
  row('piston-diameter', 'Piston diameter, basic size', 82.465, 'mm', manual('vw-pistons-ccz', 'Without the coating.')),
  row('ring-gap-1', 'Ring gap, compression rings, new', '0.20 to 0.40', 'mm', manual('vw-pistons-ccz', 'Wear limit 0.8 mm.')),
  row('ring-gap-oil', 'Ring gap, oil scraper ring, new', '0.25 to 0.50', 'mm', manual('vw-pistons-ccz', 'Wear limit 0.8 mm.')),
  row('main-bearings', 'Main bearings', 5, undefined, ssp()),
  row('rod-length', 'Conrod length', 148, 'mm', ssp()),
  row('crankpin-diameter', 'Conrod bearing, big end', 47.8, 'mm', ssp()),
  row('pin-diameter', 'Conrod bearing, small end', 21, 'mm', ssp()),
  row('main-journal-diameter', 'Main journal diameter', 52, 'mm', list(['motorreviewer-ea888'], 'Given for the second generation, to which these codes belong.')),
  row('flywheel-bolt-count', 'Flywheel bolts', 8, undefined, ssp()),
  row('torque-sump-low', 'Sump, lower part', '8 Nm + 45°', undefined, manual('vw-sump-low', 'Twenty bolts.')),
  row('torque-sump-high', 'Sump, upper part', '15 Nm + 90°', undefined, manual('vw-sump-high', 'Fourteen bolts.')),
  row('balance-speed', 'Speed of the balance shafts', 'Twice the crankshaft', undefined, ssp()),

  // Head and timing
  row('inlet-lift', 'Inlet valve lift', 10.7, 'mm', ssp()),
  row('exhaust-lift', 'Exhaust valve lift', 8, 'mm', ssp()),
  row('inlet-duration', 'Inlet opening', 190, '°', ssp('VW gives this as the dwell angle.')),
  row('exhaust-duration', 'Exhaust opening', 180, '°', ssp('VW gives this as the dwell angle.')),
  row('avs-lift', 'Two valve lifts, with Audi valvelift', '6.35 and 10', 'mm', list(['motorreviewer-ea888'], 'The database names it for the CCZA to CCZD and says that it changes over after 3100 rpm. No VW page opened confirms it, and VW’s document for the CCTA describes one lift. So the model shows one lift.')),
  row('exhaust-valve-filling', 'Exhaust valves', 'Filled with sodium', undefined, ssp()),
  row('valve-gear', 'Valve operation', 'Roller rocker fingers with hydraulic clearance compensation', undefined, ssp()),
  row('adjuster-range-crank', 'Cam adjuster range at the crankshaft', 60, '°', ssp('Inlet camshaft.')),
  row('adjuster-range-cam', 'Cam adjuster range at the camshaft', 30, '°', ssp('Half of the 60° at the crankshaft.')),
  row('cam-play', 'Camshaft end play', '0.05 to 0.17', 'mm', manual('vw-cam-play')),
  row('cam-chain-pitch', 'Chain pitch', 6.35, 'mm', ssp('VW calls all three of them quarter-inch gear chains.')),
  row('chain-rails', 'Tensioning and guide rails of the three chains', '4 and 5', undefined, ssp()),
  row('locking-pressure', 'The adjuster is released at', 0.5, 'bar', ssp()),

  // Cooling
  row('thermostat-opens', 'Thermostat starts to open at', 95, '°C', ssp()),
  row('thermostat-full', 'Thermostat fully open at', 105, '°C', ssp()),
  row('torque-coolant-pump', 'Coolant pump bolts', '9 Nm', undefined, manual('vw-coolant-pump')),

  // Oil
  row('oil-capacity', 'Oil capacity with filter', 4.6, 'L', list(['mymotorlist-ccza', 'mymotorlist-cczb'])),
  row('oil-grade', 'Oil grade', '5W-30', undefined, list(['mymotorlist-ccza', 'mymotorlist-cczb'])),

  // Fuel
  row('fuel-pressure-low', 'Low-pressure fuel', '3.5 to 6', 'bar', ssp()),
  row('fuel-pressure-high', 'High-pressure fuel', '50 to 150', 'bar', ssp()),
  row('fuel-relief-pressure', 'Pressure limiting valve opens at', 200, 'bar', ssp('It is built into the pump.')),
  row('fuel-pump-lobes', 'Lobes of the pump cam', 4, undefined, ssp()),
  row('injector-holes', 'Openings of each injector', 6, undefined, ssp('The cone of the spray is 50° wide.')),
  row('oil-control-valve', 'Oil pressure control valve', 'N428', undefined, manual('vw-sump', 'VW’s manual has a page about it for the CCZA to CCZD. The model does not show it, because no drawing of its place was found.')),
  row('vacuum-pressure', 'Vacuum pump, absolute pressure', 50, 'mbar', ssp()),

  // Cars
  row('car-golf-6', 'Golf 6 GTI', '2009 to 2012', undefined, from('C', ['CCZB'], ['mymotorlist-cczb'])),
  row('car-tiguan', 'Tiguan', '2009 to 2015', undefined, from('C', ['CCZA', 'CCZB'], ['mymotorlist-ccza', 'mymotorlist-cczb'], 'With the CCZB from 2011.')),
  row('car-scirocco', 'Scirocco', '2009 to 2014', undefined, from('C', ['CCZB'], ['mymotorlist-cczb'], 'Another database also names the CCZA for this car.')),
  row('car-passat', 'Passat B7', '2010 to 2014', undefined, from('C', ['CCZB'], ['mymotorlist-cczb'])),
  row('car-cc', 'Passat CC', '2010 to 2015', undefined, from('C', ['CCZB'], ['mymotorlist-cczb'])),
  row('car-jetta', 'Jetta 6', '2010 to 2013', undefined, from('C', ['CCZA'], ['mymotorlist-ccza'])),
  row('car-eos', 'Eos', '2008 to 2015', undefined, from('C', ['CCZA', 'CCZB'], ['mymotorlist-ccza', 'mymotorlist-cczb'], 'With the CCZA until 2009, then with the CCZB.')),
  row('car-beetle', 'Beetle', '2013 to 2014', undefined, from('C', ['CCZB'], ['mymotorlist-cczb'])),
  row('car-octavia', 'Škoda Octavia 2', '2010 to 2013', undefined, from('C', ['CCZA'], ['mymotorlist-ccza'])),
  row('car-superb', 'Škoda Superb 2', '2010 to 2013', undefined, from('C', ['CCZA'], ['mymotorlist-ccza'])),
  row('car-a3', 'Audi A3, second generation', '2008 to 2013', undefined, from('C', ['CCZA'], ['mymotorlist-ccza'])),
  row('car-tt', 'Audi TT, second generation', '2008 to 2010', undefined, from('C', ['CCZA'], ['mymotorlist-ccza'])),
  row('car-leon', 'Seat Leon 2', '2009 to 2012', undefined, from('C', ['CCZB'], ['mymotorlist-cczb'])),
]

/** Sizes of the model. Each one is an estimate, unless it stands above. */
const model: Fact[] = [
  row('cylinder-spacing', 'Distance between cylinders', 88, 'mm', estimate('A database gives this for the next generation of 2.0 litre engines with the same bore.', ['motorreviewer-ea888'])),
  row('piston-pin-height', 'Piston pin to crown', 25.6, 'mm', estimate('Keeps the height of the block at 220 mm, which a database gives for the next generation.', ['motorreviewer-ea888'])),
  row('piston-height', 'Piston height', 46, 'mm', shape()),
  row('pin-length', 'Piston pin length', 57, 'mm', shape()),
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
  row('block-half-width-deck', 'Half width of the block at the top', 74, 'mm', asBwa),
  row('head-gasket-thickness', 'Head gasket thickness', 1, 'mm', shape()),
  row('camshaft-height', 'Camshafts above the head gasket', 145, 'mm', asBwa),
  row('camshaft-spacing', 'Distance between camshafts', 112.8, 'mm', asBwa),
  row('valve-spacing', 'Distance between two valves', 35.5, 'mm', shape()),
  row('inlet-valve-angle', 'Inlet valve angle', 20, '°', asBwa),
  row('exhaust-valve-angle', 'Exhaust valve angle', 21.5, '°', asBwa),
  row('inlet-valve-offset', 'Inlet valve from the middle', 15.4, 'mm', asBwa),
  row('exhaust-valve-offset', 'Exhaust valve from the middle', 18.2, 'mm', asBwa),
  row('valve-face-height', 'Valve face above the head gasket', 11.6, 'mm', asBwa),
  row('lifter-angle', 'Angle of the lifters', 28, '°', asBwa),
  row('cam-base-radius', 'Cam base radius', 16, 'mm', asBwa),
  row('roller-radius', 'Roller radius of the finger', 9.2, 'mm', asBwa),
  row('inlet-peak', 'Inlet full lift after top dead centre', 130, '°', shape('Crank angle, with the adjuster in its basic position.')),
  row('exhaust-peak', 'Exhaust full lift before top dead centre', 108, '°', shape('Crank angle.')),
  row('inlet-valve-diameter', 'Inlet valve head diameter', 33.85, 'mm', asBwa),
  row('inlet-stem-diameter', 'Inlet valve stem diameter', 5.98, 'mm', asBwa),
  row('inlet-valve-length', 'Inlet valve length', 103.97, 'mm', asBwa),
  row('exhaust-valve-diameter', 'Exhaust valve head diameter', 28, 'mm', asBwa),
  row('exhaust-stem-diameter', 'Exhaust valve stem diameter', 5.965, 'mm', asBwa),
  row('exhaust-valve-length', 'Exhaust valve length', 101.87, 'mm', asBwa),
  row('cam-chain-crank-teeth', 'Cam chain, teeth on the crankshaft', 23, undefined, measured),
  row('cam-chain-teeth', 'Cam chain, teeth on each camshaft', 46, undefined, estimate('Twice the number on the crankshaft. Fits the size in VW’s drawing for the CCTA.', ['ssp824803'])),
  row('cam-chain-links', 'Links of the cam chain', 172, undefined, shape('Follows from the pitch and the places of the wheels in the drawing.')),
  row('balance-chain-crank-teeth', 'Balance shaft chain, teeth on the crankshaft', 46, undefined, measured),
  row('balance-chain-teeth', 'Balance shaft chain, teeth on shaft and idler', 23, undefined, estimate('Half the number on the crankshaft, because the shafts turn twice as fast.', ['ssp824803'])),
  row('balance-chain-links', 'Links of the balance shaft chain', 98, undefined, shape('Follows from the pitch and the places of the wheels in the drawing.')),
  row('pump-chain-teeth', 'Teeth of the oil pump sprocket', 18, undefined, measured),
  row('pump-chain-links', 'Links of the oil pump chain', 58, undefined, shape('Follows from the pitch and the places of the wheels in the drawing.')),
  row('coolant-belt-pitch', 'Pitch of the coolant pump belt', 8, 'mm', shape()),
  row('coolant-belt-teeth', 'Teeth of the coolant pump belt', 31, undefined, shape()),
  row('coolant-drive-teeth', 'Coolant belt, teeth on the balance shaft', 12, undefined, shape()),
  row('coolant-pump-teeth', 'Coolant belt, teeth on the pump', 18, undefined, shape('More than on the balance shaft, because VW calls it a speed reducer.')),
]

export const facts: readonly Fact[] = [...documented, ...model]
export const { fact, dim, text } = book(facts)
