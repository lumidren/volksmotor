import { book, estimate, from, row, unknown } from '../factMakers'
import type { Fact } from '../types'

/** VW's workshop manual for the Golf 5, chapter on the 6-cylinder engine. Its page of engine data names the BUB. */
const manual = (source: string, note?: string) => from('A', ['BUB'], [source], note)
const list = (sources: string[], note?: string) => from('C', ['BUB'], sources, note)
const head = estimate('Measured from a drawing without a scale in VW’s document about the W engines, which share their valve gear with the VR engines. Scale taken from the documented height of the head.', ['ssp248'])
const drive = estimate('Measured from a drawing without a scale in VW’s document about the later VR6 with direct injection. Scale taken from the distance between the camshafts.', ['ssp823603'])
const shape = (note = 'No source found. Chosen so that the parts around it fit.') => estimate(note)

const documented: Fact[] = [
  row('layout', 'Layout', 'VR6, 24 valves, double overhead cam, one cylinder head', undefined, manual('vw-data-bub')),
  row('displacement', 'Displacement', 3189, 'cc', manual('vw-data-bub')),
  row('bore', 'Bore', 84, 'mm', manual('vw-data-bub')),
  row('stroke', 'Stroke', 95.9, 'mm', manual('vw-data-bub')),
  row('v-angle', 'Angle between the rows', 15, '°', manual('vw-data-bub')),
  row('compression', 'Compression ratio', 10.85, ':1', manual('vw-data-bub')),
  row('engine-power', 'Maximum power', 184, 'kW', manual('vw-data-bub')),
  row('engine-power-speed', 'Speed at maximum power', 6300, 'rpm', manual('vw-data-bub')),
  row('engine-torque', 'Maximum torque', 320, 'Nm', manual('vw-data-bub')),
  row('engine-torque-speed', 'Speed at maximum torque', '2500 to 3000', 'rpm', manual('vw-data-bub')),
  row('firing-order', 'Firing order', '1-5-3-6-2-4', undefined, manual('vw-data-bub')),
  row('engine-control', 'Engine control', 'Bosch Motronic ME 7.1.1', undefined, manual('vw-data-bub')),
  row('fuel', 'Fuel', 'Unleaded, 98 RON; 95 RON with less power', undefined, manual('vw-data-bub')),
  row('emissions', 'Emissions class', 'Euro 4', undefined, manual('vw-data-bub')),
  row('built', 'Built from', 'June 2005', undefined, manual('vw-data-bub')),
  row('egr', 'Exhaust gas recirculation', 'None', undefined, manual('vw-data-bub')),
  row('secondary-air', 'Secondary air system', 'Yes', undefined, manual('vw-data-bub')),
  row('sensors-count', 'Knock sensors and lambda probes', '2 and 4', undefined, manual('vw-data-bub')),
  row('cam-control', 'Camshaft control', 'Inlet and exhaust, independent of each other', undefined, manual('vw-data-bub')),
  row('weight', 'Weight', 180, 'kg', list(['mymotorlist-bub'])),
  { id: 'redline', label: 'Redline', ...unknown('No VW source found.') },
  { id: 'idle-speed', label: 'Idle speed', ...unknown('No VW source found.') },
  { id: 'thermostat-opens', label: 'Thermostat opens at', ...unknown('The page that gives it was not read.') },

  // Bottom end
  row('crank-offset', 'Offset of the cylinders', 12.5, 'mm', from('A', ['BUB'], ['ssp823603'], 'VW gives this for the 3.2 with manifold injection, in a document about its successor.')),
  row('main-bearings', 'Main bearings', 7, undefined, manual('vw-crank-bub')),
  row('main-journal-diameter', 'Main journal diameter', 59.968, 'mm', manual('vw-crank-bub', 'Middle of 59.958 to 59.978 mm.')),
  row('crankpin-diameter', 'Conrod journal diameter', 53.968, 'mm', manual('vw-crank-bub', 'Middle of 53.958 to 53.978 mm.')),
  row('crank-play', 'Crankshaft end play, new', '0.07 to 0.23', 'mm', manual('vw-crank-bub', 'Wear limit 0.30 mm.')),
  row('main-play', 'Main bearing clearance, new', '0.02 to 0.06', 'mm', manual('vw-crank-bub', 'Wear limit 0.10 mm.')),
  row('rod-play', 'Conrod side play, new', '0.05 to 0.31', 'mm', manual('vw-rods-bub', 'Wear limit 0.40 mm.')),
  row('rod-clearance', 'Conrod bearing clearance, new', '0.02 to 0.07', 'mm', manual('vw-rods-bub', 'Wear limit 0.10 mm.')),
  row('torque-rod', 'Conrod bolts', '30 Nm + 90°', undefined, manual('vw-rods-bub', 'New bolts.')),
  row('ring-gap-1', 'Ring gap, compression rings, new', '0.20 to 0.40', 'mm', manual('vw-pistons-bub', 'Wear limit 1.0 mm.')),
  row('ring-gap-oil', 'Ring gap, oil scraper ring, new', '0.25 to 0.50', 'mm', manual('vw-pistons-bub', 'Wear limit 1.0 mm.')),
  row('jet-pressure', 'Oil spray jets open at', 2, 'bar', manual('vw-crank-bub')),

  // Head
  row('camshaft-height', 'Height of the cylinder head, at least', 139.9, 'mm', manual('vw-valve-gear-bub', 'The camshafts lie in the top face of the head.')),
  row('valve-spacing', 'Distance between two valves', 34.5, 'mm', from('A', ['BUB'], ['ssp823603'], 'VW gives this for the 3.2 with manifold injection, in a document about its successor.')),
  row('inlet-valve-diameter', 'Inlet valve head diameter', 33.2, 'mm', manual('vw-valves-bub')),
  row('exhaust-valve-diameter', 'Exhaust valve head diameter', 30.2, 'mm', manual('vw-valves-bub')),
  row('inlet-stem-diameter', 'Inlet valve stem diameter', 5.98, 'mm', manual('vw-valves-bub')),
  row('exhaust-stem-diameter', 'Exhaust valve stem diameter', 5.97, 'mm', manual('vw-valves-bub')),
  row('short-valve-length', 'Short valve, length', 102.46, 'mm', manual('vw-valves-bub', 'The short exhaust valve is 102.20 mm long.')),
  row('long-valve-length', 'Long valve, length', 136.36, 'mm', manual('vw-valves-bub', 'The long exhaust valve is 136.20 mm long.')),
  row('valve-gear', 'Valve operation', 'Roller rocker fingers with hydraulic clearance compensation', undefined, manual('vw-valve-gear-bub')),
  row('torque-head', 'Cylinder head bolts', '30 Nm, 50 Nm, + 90° + 90°', undefined, manual('vw-head-bub', 'New bolts, from the inside outwards. The longer bolts belong in the middle row.')),
  row('torque-caps', 'Camshaft bearing caps', '5 Nm + 45°', undefined, manual('vw-camshafts-bub')),
  row('torque-control-housing', 'Valve timing housing', '8 Nm', undefined, manual('vw-camshafts-bub')),

  // Chains
  row('torque-adjusters', 'Camshaft adjusters on the camshafts', '60 Nm + 90°', undefined, manual('vw-chains-bub', 'New bolts.')),
  row('torque-intermediate', 'Sprockets on the intermediate shaft', '60 Nm + 90°', undefined, manual('vw-chains-bub')),
  row('torque-cam-tensioner', 'Tensioner of the cam chain', '40 Nm', undefined, manual('vw-chains-bub')),
  row('torque-primary-tensioner', 'Tensioner of the lower chain', '8 Nm', undefined, manual('vw-chains-bub')),
  row('torque-guide-rail', 'Guide rail on the block', '10 Nm', undefined, manual('vw-chains-bub')),
  row('torque-cover-low', 'Lower chain cover', '10 Nm', undefined, manual('vw-chains-bub')),
  row('torque-cover-top', 'Upper chain cover', 'M6 10 Nm, M8 23 Nm', undefined, manual('vw-chains-bub')),
  row('cam-marks', 'Rollers between the marks of the two adjusters', 16, undefined, manual('vw-timing-bub')),

  // Oil, coolant, air, exhaust, ignition
  row('oil-capacity', 'Oil capacity with filter', 5.5, 'L', manual('vw-oil-bub', '5.0 L without changing the filter.')),
  row('oil-grade', 'Oil grade', '5W-30', undefined, list(['mymotorlist-bub'])),
  row('barrel-low', 'Second intake chamber closes at', 900, 'rpm', from('A', ['V6 FSI'], ['ssp823603'], 'VW’s document about the later VR6 engines describes this barrel. Below this speed the chamber is open.')),
  row('barrel-high', 'Second intake chamber opens again at', 4100, 'rpm', from('A', ['V6 FSI'], ['ssp823603'], 'VW’s document about the later VR6 engines describes this barrel.')),
  row('oil-relief', 'Oil pump relief valve opens at', '5.3 to 5.7', 'bar', manual('vw-oil-pump-bub')),
  row('oil-pump-play', 'Oil pump gears, play between the teeth at most', 0.2, 'mm', manual('vw-oil-pump-bub', 'End play at most 0.10 mm.')),
  row('oil-switch', 'Oil pressure switch F1 works at', 0.9, 'bar', manual('vw-filter-bub')),
  row('torque-oil-switch', 'Oil pressure switch F1', '20 Nm', undefined, manual('vw-filter-bub')),
  row('torque-filter-cap', 'Cap of the oil filter', '25 Nm', undefined, manual('vw-filter-bub')),
  row('torque-filter-drain', 'Drain plug of the oil filter', '10 Nm', undefined, manual('vw-filter-bub')),
  row('torque-drain', 'Oil drain plug of the sump', '30 Nm', undefined, manual('vw-sump-bub')),
  row('torque-coolant-pump', 'Coolant pump bolts', '8 Nm', undefined, manual('vw-coolant-pump-bub')),
  row('torque-coolant-pulley', 'Pulley of the coolant pump', '20 Nm', undefined, manual('vw-coolant-pump-bub')),
  row('torque-intake', 'Intake manifold on the head', '13 Nm', undefined, manual('vw-intake-bub')),
  row('torque-lambda', 'Lambda probes', '50 Nm', undefined, manual('vw-exhaust-bub')),
  row('spark-plug-type', 'Spark plug', '101 905 606 A', undefined, manual('vw-plugs-bub')),
  row('plug-gap', 'Spark plug gap', '0.8 to 0.9', 'mm', manual('vw-plugs-bub')),
  row('torque-spark-plug', 'Spark plugs', '18 Nm', undefined, manual('vw-plugs-bub')),

  // Cars
  row('car-golf-5', 'Golf 5 R32', '2005 to 2008', undefined, list(['mymotorlist-bub'])),
  row('car-a3', 'Audi A3', '2005 to 2009', undefined, list(['mymotorlist-bub'])),
  row('car-tt', 'Audi TT', '2006 to 2010', undefined, list(['mymotorlist-bub'])),
  row('car-eos', 'Eos', '2005 to 2008', undefined, list(['mymotorlist-bub'])),
]

/** Sizes of the model. Each one is an estimate, unless it stands above. */
const model: Fact[] = [
  row('cylinder-spacing', 'Distance between cylinders along the crankshaft', 65, 'mm', shape()),
  row('rod-length', 'Conrod length', 164, 'mm', shape('With this length the deck lies 241 mm above the crankshaft, which fits the distance between the rows in VW’s drawing.')),
  row('piston-pin-height', 'Piston pin to crown', 32.6, 'mm', shape()),
  row('piston-height', 'Piston height', 52, 'mm', shape()), row('piston-play', 'Play of the piston in the bore', 0.05, 'mm', shape()),
  row('crown-below-deck', 'Crown below the deck at top dead centre', 0.4, 'mm', shape()),
  row('pin-diameter', 'Piston pin diameter', 21, 'mm', shape()), row('pin-length', 'Piston pin length', 58, 'mm', shape()),
  row('bearing-shell-thickness', 'Bearing shell thickness', 1.7, 'mm', shape()), row('counterweight-radius', 'Counterweight radius', 76, 'mm', shape()),
  row('main-bolt-thread', 'Main bearing bolt thread', 10, 'mm', shape()), row('head-bolt-thread', 'Head bolt thread', 10, 'mm', shape()),
  row('head-bolt-offset', 'Outer head bolts from the middle', 102, 'mm', shape()),
  row('block-wall', 'Wall of the block casting', 4.5, 'mm', shape()), row('bore-wall', 'Cylinder wall', 5, 'mm', shape()), row('jacket-width', 'Coolant jacket width', 7, 'mm', shape()),
  row('jacket-depth', 'Coolant jacket depth', 92, 'mm', shape()), row('bore-start', 'Lower end of the cylinders, along their axis', 110, 'mm', shape()),
  row('block-half-width-deck', 'Half width of the block at the top', 114, 'mm', head), row('head-half-width', 'Half width of the head', 118, 'mm', head),
  row('intake-flange-z', 'Intake flange from the middle', 140, 'mm', head), row('exhaust-flange-z', 'Exhaust flange from the middle', 125, 'mm', head),
  row('head-gasket-thickness', 'Head gasket thickness', 1, 'mm', shape()), row('camshaft-spacing', 'Distance between camshafts', 140.8, 'mm', head),
  row('valve-row-offset', 'Valves from the middle of their cylinder', 17.8, 'mm', head), row('valve-face-height', 'Valve face above the head gasket', 7.4, 'mm', head),
  row('short-valve-angle', 'Short valves from upright', 15.6, '°', head), row('long-valve-angle', 'Long valves from upright', 25.4, '°', head),
  row('short-pivot-z', 'Lifter of a short valve from the middle', 42.3, 'mm', head), row('short-pivot-y', 'Lifter of a short valve above the gasket', 114.8, 'mm', head),
  row('long-pivot-z', 'Lifter of a long valve from the middle', 82, 'mm', head), row('long-pivot-y', 'Lifter of a long valve above the gasket', 103, 'mm', head),
  row('short-roller-inset', 'Roller of a short valve beside its camshaft', 4.4, 'mm', head), row('long-roller-inset', 'Roller of a long valve beside its camshaft', 13.4, 'mm', head),
  row('short-lifter-angle', 'Lifter of a short valve from upright', 14, '°', head), row('long-lifter-angle', 'Lifter of a long valve from upright', 38, '°', head),
  row('cam-base-radius', 'Cam base radius', 16, 'mm', head), row('roller-radius', 'Roller radius of the finger', 9.2, 'mm', head), row('plug-angle', 'Spark plugs from upright', 10, '°', shape()),
  row('valve-pocket', 'Valve pockets in the crown', 1, 'mm', shape()),
  row('inlet-lift', 'Inlet valve lift', 9.5, 'mm', shape()), row('exhaust-lift', 'Exhaust valve lift', 9, 'mm', shape()),
  row('inlet-duration', 'Inlet opening', 225, '°', shape('Crank angle. Chosen so that the valves stay clear of the pistons.')), row('exhaust-duration', 'Exhaust opening', 220, '°', shape('Crank angle. Chosen so that the valves stay clear of the pistons.')),
  row('inlet-peak', 'Inlet full lift after top dead centre', 130, '°', shape('Crank angle, with the adjuster in its basic position.')), row('exhaust-peak', 'Exhaust full lift before top dead centre', 112, '°', shape('Crank angle, with the adjuster in its basic position.')),
  row('adjuster-range-crank', 'Inlet adjuster range at the crankshaft', 52, '°', from('C', ['BUB'], ['motorreviewer-vr6-32'], 'A database gives 52° for the inlet and 22° for the exhaust camshaft.')),
  row('adjuster-range-cam', 'Inlet adjuster range at the camshaft', 26, '°', estimate('Half of the 52° at the crankshaft.', ['motorreviewer-vr6-32'])),
  row('adjuster-range-exhaust', 'Exhaust adjuster range at the crankshaft', 22, '°', from('C', ['BUB'], ['motorreviewer-vr6-32'], 'A database. The model does not move this adjuster.')),
  row('chain-pitch', 'Chain pitch', 9.525, 'mm', shape('A usual pitch for a roller chain.')),
  row('primary-crank-teeth', 'Lower chain, teeth on the crankshaft', 24, undefined, drive), row('primary-teeth', 'Lower chain, teeth on the intermediate shaft', 32, undefined, drive),
  row('cam-drive-teeth', 'Cam chain, teeth on the intermediate shaft', 18, undefined, estimate('With the other wheels the camshafts turn at half the speed of the crankshaft.', ['ssp823603'])), row('cam-teeth', 'Cam chain, teeth on each adjuster', 27, undefined, drive),
  row('primary-links', 'Links of the lower chain', 70, undefined, shape('Follows from the pitch and the places of the wheels in the drawing.')), row('cam-links', 'Links of the cam chain', 96, undefined, shape('Follows from the pitch and the places of the wheels in the drawing.')),
]

export const facts: readonly Fact[] = [...documented, ...model]
export const { fact, dim, text } = book(facts)
