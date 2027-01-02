import type { EngineCode, Fact, Trust } from '../types'

type Origin = Pick<Fact, 'trust' | 'documentedFor' | 'sources' | 'note'>

const from = (trust: Trust, documentedFor: EngineCode[], sources: string[], note?: string): Origin => ({
  trust,
  documentedFor,
  sources,
  ...(note === undefined ? {} : { note }),
})

const family: EngineCode[] = ['BGU', 'BSE', 'BSF', 'CCSA', 'CMXA']
const pair: EngineCode[] = ['BSE', 'BSF']
/** VW's own workshop manual, which covers all five codes of this engine. */
const vw = (source: string, note?: string) => from('A', family, [source], note)
/** VW's manual, for a value that does not hold for every code. */
const only = (codes: EngineCode[], source: string, note?: string) => from('A', codes, [source], note)
const database = (note?: string, sources = ['mymotorlist-bse', 'mymotorlist-bsf']) => from('C', pair, sources, note)
const estimate = (note: string, sources: string[] = []) => from('estimated', [], sources, note)
const unknown = (note?: string) => ({ value: null, ...from('unconfirmed', [], [], note) })

/** Measured facts and workshop values. */
const documented: Fact[] = [
  // Core data
  { id: 'layout', label: 'Layout', value: 'Inline 4, 8 valves, single overhead cam, no turbo', ...from('A', family, ['vw-engine-data', 'vw-head-overview']) },
  { id: 'displacement', label: 'Displacement', value: 1595, unit: 'cc', ...database('VW gives 1.6 l. This is the value that bore and stroke give.') },
  { id: 'bore', label: 'Bore', value: 81, unit: 'mm', ...vw('vw-engine-data') },
  { id: 'stroke', label: 'Stroke', value: 77.4, unit: 'mm', ...vw('vw-engine-data') },
  { id: 'compression', label: 'Compression ratio', value: 10.5, unit: ':1', ...vw('vw-engine-data', 'A general database gives 10.3 for the BSF. VW gives 10.5 for every code.') },
  { id: 'engine-power', label: 'Maximum power', value: 75, unit: 'kW', ...vw('vw-engine-data', 'The same as 102 PS.') },
  { id: 'engine-power-speed', label: 'Speed at maximum power', value: 5600, unit: 'rpm', ...vw('vw-engine-data') },
  { id: 'engine-torque', label: 'Maximum torque', value: 148, unit: 'Nm', ...vw('vw-engine-data') },
  { id: 'engine-torque-speed', label: 'Speed at maximum torque', value: 3800, unit: 'rpm', ...vw('vw-engine-data') },
  { id: 'engine-control', label: 'Engine control', value: 'Simos 7', ...only(['BGU', 'BSE', 'BSF'], 'vw-engine-data', 'The CCSA and CMXA have Simos 7.7.') },
  { id: 'injection', label: 'Injection', value: 'Into the intake ports, one injector for each cylinder', ...vw('vw-fuel-rail') },
  { id: 'fuel', label: 'Fuel', value: 'Unleaded, 95 RON; 91 RON with less power', ...only(pair, 'vw-engine-data') },
  { id: 'cam-drive', label: 'Cam drive', value: 'Toothed belt', ...vw('vw-toothed-belt') },
  { id: 'emissions-bse', label: 'Emission standard, BSE', value: 'EU4', ...only(['BSE'], 'vw-engine-data') },
  { id: 'emissions-bsf', label: 'Emission standard, BSF', value: 'EU2, depending on the vapour pressure of the fuel', ...only(['BSF'], 'vw-engine-data') },
  { id: 'secondary-air-bse', label: 'Secondary air system, BSE', value: 'Yes', ...only(['BSE'], 'vw-engine-data') },
  { id: 'secondary-air-bsf', label: 'Secondary air system, BSF', value: 'No', ...only(['BSF'], 'vw-engine-data') },
  { id: 'egr', label: 'Exhaust gas recirculation', value: 'No', ...only(pair, 'vw-engine-data', 'Of the five codes, only the BGU has it.') },
  { id: 'idle-speed', label: 'Idle speed', value: '620 to 750', unit: 'rpm', ...vw('vw-injection-data', 'Not adjustable. The control unit can raise it to 1020 rpm when the battery voltage is low.') },
  { id: 'governed-speed', label: 'Governed speed', value: 'about 6500', unit: 'rpm', ...vw('vw-injection-data') },
  { id: 'redline', label: 'Redline', ...unknown('No VW source found.') },
  { id: 'firing-order', label: 'Firing order', value: '1-3-4-2', ...vw('vw-spark') },
  { id: 'weight', label: 'Weight', ...unknown('No source found.') },

  // Bottom end
  { id: 'block-material', label: 'Block material', value: 'Aluminium with cast iron liners', ...from('C', ['BSE'], ['mymotorlist-bse']) },
  { id: 'head-material', label: 'Head material', value: 'Aluminium', ...database() },
  { id: 'bore-honed', label: 'Honed bore, basic size', value: 81.01, unit: 'mm', ...vw('vw-piston-sizes') },
  { id: 'piston-diameter', label: 'Piston diameter, basic size', value: 80.965, unit: 'mm', ...vw('vw-piston-sizes', 'Without the graphite coating, which wears off.') },
  { id: 'main-journal-diameter', label: 'Main journal diameter, basic size', value: 48, unit: 'mm', ...vw('vw-crank-sizes', 'Tolerance minus 0.017 to minus 0.037 mm.') },
  { id: 'crankpin-diameter', label: 'Conrod journal diameter, basic size', value: 42, unit: 'mm', ...vw('vw-crank-sizes', 'Tolerance minus 0.022 to minus 0.042 mm.') },
  { id: 'main-bearings', label: 'Main bearings', value: 5, ...vw('vw-crankshaft') },
  { id: 'main-clearance', label: 'Main bearing clearance, new', value: '0.01 to 0.04', unit: 'mm', ...vw('vw-crankshaft', 'Wear limit 0.07 mm.') },
  { id: 'crank-end-float', label: 'End float of the crankshaft, new', value: '0.07 to 0.23', unit: 'mm', ...vw('vw-crankshaft', 'Wear limit 0.30 mm.') },
  { id: 'rod-bearing-clearance', label: 'Conrod bearing clearance, new', value: '0.01 to 0.06', unit: 'mm', ...vw('vw-pistons', 'Wear limit 0.09 mm.') },
  { id: 'rod-side-clearance', label: 'Side clearance of the conrod, new', value: '0.05 to 0.31', unit: 'mm', ...vw('vw-pistons') },
  { id: 'ring-gap-compression', label: 'Ring gap, both compression rings, new', value: '0.20 to 0.40', unit: 'mm', ...vw('vw-piston-check', 'Wear limit 0.8 mm.') },
  { id: 'ring-gap-oil', label: 'Ring gap, oil scraper ring, new', value: '0.25 to 0.50', unit: 'mm', ...vw('vw-piston-check', 'Wear limit 0.8 mm.') },
  { id: 'jets-bse', label: 'Oil jets under the pistons', value: 'No', ...only(pair, 'vw-oil-pump', 'Of the five codes, only the BGU has them.') },
  { id: 'compression-pressure', label: 'Compression pressure, new', value: '10 to 13', unit: 'bar', ...vw('vw-compression', 'Wear limit 7 bar. Largest difference between cylinders 3 bar.') },
  { id: 'torque-main-bearing', label: 'Main bearing cap bolts', value: '40 Nm + 90°', ...vw('vw-crankshaft', 'New bolts.') },
  { id: 'torque-sender-wheel', label: 'Sender wheel on the crankshaft', value: '10 Nm + 90°', ...vw('vw-crankshaft', 'New bolts. The wheel must also be renewed once its bolts have been loosened.') },
  { id: 'torque-rod', label: 'Conrod bolts', value: '30 Nm + 90°', ...vw('vw-pistons', 'New bolts.') },
  { id: 'torque-flywheel', label: 'Flywheel bolts', value: '60 Nm + 90°', ...vw('vw-flanges', 'New bolts.') },
  { id: 'torque-flange', label: 'Sealing flange, pulley end', value: '15 Nm', ...vw('vw-flanges') },

  // Head and valve gear
  { id: 'valve-gear', label: 'Valve operation', value: 'Roller rocker fingers with hydraulic clearance compensation', ...vw('vw-valve-gear') },
  { id: 'head-height', label: 'Cylinder head height, smallest allowed', value: 132.9, unit: 'mm', ...vw('vw-valve-gear') },
  { id: 'valve-depth', label: 'Valve stem below the top of the head, smallest allowed', value: 31.7, unit: 'mm', ...vw('vw-valve-seats') },
  { id: 'inlet-valve-diameter', label: 'Inlet valve head diameter', value: 39.5, unit: 'mm', ...vw('vw-valve-sizes') },
  { id: 'exhaust-valve-diameter', label: 'Exhaust valve head diameter', value: 32.9, unit: 'mm', ...vw('vw-valve-sizes') },
  { id: 'inlet-stem-diameter', label: 'Inlet valve stem diameter', value: 5.98, unit: 'mm', ...vw('vw-valve-sizes') },
  { id: 'exhaust-stem-diameter', label: 'Exhaust valve stem diameter', value: 5.965, unit: 'mm', ...vw('vw-valve-sizes') },
  { id: 'inlet-valve-length', label: 'Inlet valve length', value: 93.85, unit: 'mm', ...vw('vw-valve-sizes') },
  { id: 'exhaust-valve-length', label: 'Exhaust valve length', value: 93.85, unit: 'mm', ...vw('vw-valve-sizes') },
  { id: 'valve-face-angle', label: 'Valve face angle', value: 45, unit: '°', ...vw('vw-valve-sizes') },
  { id: 'inlet-seat-diameter', label: 'Inlet valve seat diameter', value: 39.2, unit: 'mm', ...vw('vw-inlet-seat') },
  { id: 'exhaust-seat-diameter', label: 'Exhaust valve seat diameter', value: 32.4, unit: 'mm', ...vw('vw-exhaust-seat') },
  { id: 'cam-end-float', label: 'End float of the camshaft, wear limit', value: 0.17, unit: 'mm', ...vw('vw-valve-gear') },
  { id: 'torque-head', label: 'Cylinder head bolts', value: '40 Nm + 90° + 90°', ...vw('vw-head-fitting', 'New bolts, tightened in order from the middle outwards.') },
  { id: 'torque-cam-frame', label: 'Camshaft retaining frame, nuts', value: '23 Nm', ...vw('vw-valve-gear', 'In the order that VW gives, with sealant on the frame.') },
  { id: 'torque-cam-pulley', label: 'Camshaft pulley bolt', value: '100 Nm', ...vw('vw-valve-gear') },
  { id: 'torque-cover', label: 'Cylinder head cover bolts', value: '9 Nm', ...vw('vw-head-overview') },

  // Belt drive
  { id: 'belt-interval', label: 'Toothed belt, change every', value: '120 000', unit: 'km', ...from('C', ['BSE'], ['mymotorlist-bse'], 'A database says that this comes from the manual. Check the service booklet of the car.') },
  { id: 'torque-crank-bolt', label: 'Toothed belt pulley on the crankshaft', value: '90 Nm + 90°', ...vw('vw-toothed-belt', 'New bolt, without oil.') },
  { id: 'torque-belt-tensioner', label: 'Toothed belt tensioner', value: '20 Nm', ...vw('vw-belt-fitting', 'The overview page of the same manual gives 23 Nm.') },
  { id: 'torque-pulley', label: 'Ribbed belt pulley', value: '10 Nm + 90°', ...vw('vw-ribbed-belt', 'New bolts.') },
  { id: 'torque-belt-guard', label: 'Toothed belt guards', value: '10 Nm', ...vw('vw-toothed-belt') },
  { id: 'torque-engine-bracket', label: 'Engine bracket', value: '45 Nm', ...vw('vw-toothed-belt') },
  { id: 'torque-ancillary-bracket', label: 'Bracket for the ancillaries', value: '45 Nm', ...vw('vw-ribbed-belt') },
  { id: 'torque-alternator', label: 'Alternator', value: '23 Nm', ...vw('vw-ribbed-belt') },
  { id: 'torque-compressor', label: 'Air conditioner compressor', value: '25 Nm', ...vw('vw-ribbed-belt') },

  // Lubrication
  { id: 'oil-capacity', label: 'Engine oil with filter', value: 4.5, unit: 'l', ...vw('vw-oil') },
  { id: 'oil-grade', label: 'Oil grade', value: '5W-30', ...database('A database gives only the viscosity. VW’s own oil standard stands in the service booklet.') },
  { id: 'oil-pressure', label: 'Oil pressure at 2000 rpm and 80 °C', value: '2.7 to 4.5', unit: 'bar', ...vw('vw-oil-pressure') },
  { id: 'oil-pressure-max', label: 'Oil pressure, never more than', value: 7, unit: 'bar', ...vw('vw-oil-pressure') },
  { id: 'oil-switch-pressure', label: 'Oil pressure switch F1 acts at', value: '1.2 to 1.6', unit: 'bar', ...vw('vw-oil-pressure') },
  { id: 'oil-relief', label: 'Relief valve in the filter bracket opens at about', value: 4, unit: 'bar', ...only(['BSE', 'BSF', 'CCSA', 'CMXA'], 'vw-oil-filter') },
  { id: 'oil-pump-relief', label: 'Relief valve in the oil pump opens at', value: 12, unit: 'bar', ...vw('vw-oil-pump') },
  { id: 'torque-oil-pump', label: 'Oil pump', value: '15 Nm', ...vw('vw-oil-pump') },
  { id: 'torque-oil-sprocket', label: 'Oil pump sprocket', value: '20 Nm + 90°', ...vw('vw-oil-pump', 'New bolt.') },
  { id: 'torque-sump', label: 'Sump to cylinder block', value: '15 Nm', ...vw('vw-sump', 'The bolts to the gearbox get 25 Nm.') },
  { id: 'torque-drain-plug', label: 'Oil drain plug', value: '30 Nm', ...vw('vw-oil-pump') },
  { id: 'torque-filter-bracket', label: 'Oil filter bracket', value: '15 Nm + 90°', ...vw('vw-block', 'New bolts and a new gasket.') },
  { id: 'torque-oil-switch', label: 'Oil pressure switch F1', value: '25 Nm', ...only(['BSE', 'BSF', 'CCSA', 'CMXA'], 'vw-oil-filter') },
  { id: 'torque-g266', label: 'Oil level sender G266', value: '10 Nm', ...vw('vw-oil-pump') },

  // Cooling
  { id: 'thermostat-opens', label: 'Thermostat begins to open at about', value: 85, unit: '°C', ...vw('vw-block') },
  { id: 'thermostat-full', label: 'Thermostat is fully open at about', value: 105, unit: '°C', ...vw('vw-block') },
  { id: 'thermostat-lift', label: 'Opening lift of the thermostat, at least', value: 7, unit: 'mm', ...vw('vw-block') },
  { id: 'coolant-capacity', label: 'Coolant', value: 8, unit: 'l', ...from('C', pair, ['thecarspec'], 'Given for the Jetta.') },
  { id: 'torque-coolant-pump', label: 'Coolant pump', value: '15 Nm', ...vw('vw-toothed-belt') },
  { id: 'torque-thermostat', label: 'Connection over the thermostat', value: '15 Nm', ...vw('vw-block') },
  { id: 'torque-coolant-flange', label: 'Coolant connection on the head', value: '10 Nm', ...vw('vw-head-overview') },

  // Intake and fuel
  { id: 'fuel-pressure', label: 'Fuel pressure', value: '3.8 to 4.2', unit: 'bar', ...vw('vw-fuel-pressure') },
  { id: 'fuel-hold', label: 'Fuel pressure ten minutes after switching off, at least', value: 3, unit: 'bar', ...vw('vw-fuel-pressure') },
  { id: 'torque-intake', label: 'Intake manifold to head', value: '25 Nm', ...only(['BSE', 'BSF', 'CCSA', 'CMXA'], 'vw-intake') },
  { id: 'torque-intake-upper', label: 'Upper part to lower part of the intake manifold', value: '3 Nm', ...only(['BSE', 'BSF', 'CCSA', 'CMXA'], 'vw-intake') },
  { id: 'torque-throttle', label: 'Throttle valve module', value: '8 Nm', ...only(['BSE', 'BSF', 'CCSA', 'CMXA'], 'vw-intake') },
  { id: 'torque-g71', label: 'Pressure and temperature sender', value: '3 Nm', ...only(['BSE', 'BSF', 'CCSA', 'CMXA'], 'vw-intake') },
  { id: 'torque-rail', label: 'Fuel rail', value: '8 Nm', ...vw('vw-fuel-rail') },

  // Exhaust
  { id: 'lambda-probes', label: 'Lambda probes', value: 2, ...vw('vw-engine-data') },
  { id: 'torque-manifold', label: 'Exhaust manifold nuts', value: '25 Nm', ...only(['BGU', 'BSE', 'BSF', 'CCSA'], 'vw-manifold', 'New nuts.') },
  { id: 'torque-heat-shield', label: 'Heat shield', value: '23 Nm', ...only(['BGU', 'BSE', 'BSF', 'CCSA'], 'vw-manifold') },
  { id: 'torque-probe', label: 'Lambda probes', value: '55 Nm', ...only(['BGU', 'BSE', 'BSF', 'CCSA'], 'vw-exhaust') },
  { id: 'torque-combi-valve', label: 'Secondary air valve', value: '10 Nm', ...only(['BSE', 'CCSA', 'CMXA'], 'vw-secondary-air') },

  // Ignition and senders
  { id: 'plug-part-number', label: 'Spark plug, VW part number', value: '101 000 033 AA or 101 000 041 AC', ...vw('vw-spark') },
  { id: 'plug-gap', label: 'Spark plug gap', value: '0.9 to 1.1', unit: 'mm', ...vw('vw-spark') },
  { id: 'lead-resistance', label: 'Resistance of each ignition lead', value: '4 to 8', unit: 'kΩ', ...vw('vw-ignition') },
  { id: 'torque-spark-plug', label: 'Spark plugs', value: '25 Nm', ...vw('vw-spark') },
  { id: 'torque-coil', label: 'Ignition transformer', value: '10 Nm', ...vw('vw-ignition') },
  { id: 'torque-g28', label: 'Engine speed sender G28', value: '10 Nm', ...vw('vw-block') },
  { id: 'torque-g40', label: 'Hall sender G40', value: '10 Nm', ...vw('vw-head-overview') },
  { id: 'torque-g61', label: 'Knock sensor G61', value: '20 Nm', ...vw('vw-block', 'The sensor only works as it should when this value is kept.') },

  // Reported
  { id: 'oil-use-distance', label: 'High oil consumption is often reported after', value: '150 000 to 200 000', unit: 'km', ...from('C', ['BSE'], ['mymotorlist-bse'], 'Reported by a database.') },

  // Cars
  { id: 'car-jetta-5', label: 'Jetta 5', value: '2005 to 2010', ...database(undefined, ['mymotorlist-bse', 'mymotorlist-bsf', 'thecarspec']) },
  { id: 'car-golf-5', label: 'Golf 5', value: '2005 to 2009', ...database('VW’s manual lists the Golf with both codes from April 2005.') },
  { id: 'car-golf-6', label: 'Golf 6', value: '2008 to 2013', ...database('VW’s manual lists it with both codes from June 2008.') },
  { id: 'car-golf-plus', label: 'Golf Plus', value: '2005 to 2014', ...from('C', ['BSE'], ['mymotorlist-bse'], 'VW’s manual names this car with both codes.') },
  { id: 'car-passat-b6', label: 'Passat B6', value: '2005 to 2010', ...database() },
  { id: 'car-touran', label: 'Touran', value: '2005 to 2010', ...database() },
  { id: 'car-caddy', label: 'Caddy', value: '2005 to 2010', ...database('The source gives 2015 as the last year for the BSF.') },
  { id: 'car-audi-a3', label: 'Audi A3, second generation', value: '2005 to 2013', ...database() },
  { id: 'car-octavia-2', label: 'Skoda Octavia 2', value: '2005 to 2013', ...database() },
  { id: 'car-leon-2', label: 'Seat Leon 2', value: '2005 to 2010', ...database('The source gives 2011 as the last year for the BSF.') },
]

const shape = 'Chosen so that the parts fit together. Not a measurement.'
const size = (id: string, label: string, value: number, note = shape): Fact => ({ id, label, value, unit: 'mm', ...estimate(note) })

/** Sizes that the model needs and no document gives. */
const estimated: Fact[] = [
  size('cylinder-spacing', 'Cylinder spacing', 88, 'Usual for this engine family. No document was found that confirms it.'),
  size('rod-length', 'Conrod length', 144),
  size('piston-pin-height', 'Piston pin centre to crown', 32.3),
  size('piston-height', 'Piston height', 52),
  size('pin-diameter', 'Piston pin diameter', 20),
  size('pin-length', 'Piston pin length', 54),
  size('main-journal-width', 'Main journal width', 24),
  size('crankpin-width', 'Conrod journal width', 25),
  size('bearing-shell-thickness', 'Bearing shell thickness', 1.6),
  size('rod-big-end-width', 'Conrod big end width', 24.7),
  size('counterweight-radius', 'Counterweight radius', 66),
  size('block-half-width-deck', 'Block half width at the top', 68),
  size('block-half-width-sump', 'Block half width at the sump', 92),
  size('block-skirt-depth', 'Block below the crank centre', 60),
  size('block-wall', 'Block wall thickness', 5.5),
  size('bore-wall', 'Cylinder wall thickness', 6.5),
  size('jacket-width', 'Water jacket width', 7),
  size('jacket-depth', 'Water jacket depth', 96),
  size('bore-length', 'Cylinder length', 128),
  size('head-bolt-offset', 'Head bolts from the middle', 48),
  size('head-gasket-thickness', 'Head gasket thickness', 1),
  size('cam-base-radius', 'Cam base circle radius', 14),
  size('roller-radius', 'Roller radius', 9),
  size('inlet-lift', 'Inlet valve lift', 9.8, 'No source found.'),
  size('exhaust-lift', 'Exhaust valve lift', 9.4, 'No source found.'),
]
const counts: Fact[] = [
  { id: 'crank-rotation', label: 'Crank rotation', value: 'Clockwise, looking at the pulley end', ...estimate('No source found.') },
  { id: 'inlet-duration', label: 'Inlet valve open for', value: 232, unit: '° of crank', ...estimate('No source found.') },
  { id: 'exhaust-duration', label: 'Exhaust valve open for', value: 232, unit: '° of crank', ...estimate('No source found.') },
  { id: 'inlet-peak', label: 'Full inlet lift', value: 112, unit: '° after TDC', ...estimate('No source found.') },
  { id: 'exhaust-peak', label: 'Full exhaust lift', value: 112, unit: '° before TDC', ...estimate('No source found.') },
  { id: 'belt-teeth', label: 'Teeth of the toothed belt', value: 138, ...estimate('Known from parts catalogues, but not checked against a source.') },
  { id: 'belt-pitch', label: 'Distance between the belt teeth', value: 8, unit: 'mm', ...estimate('No source found.') },
  { id: 'belt-width', label: 'Width of the toothed belt', value: 23, unit: 'mm', ...estimate('Known from parts catalogues, but not checked against a source.') },
  { id: 'crank-teeth', label: 'Crankshaft pulley teeth', value: 26, ...estimate('From the sizes of the pulleys in a VW drawing.') },
  { id: 'cam-teeth', label: 'Camshaft pulley teeth', value: 52, ...estimate('Twice the crankshaft pulley, as half speed needs.') },
  { id: 'pump-wheel-teeth', label: 'Coolant pump wheel teeth', value: 22, ...estimate('No source found.') },
  { id: 'pump-drive-teeth', label: 'Crankshaft sprocket teeth, oil pump chain', value: 20, ...estimate('No source found.') },
  { id: 'pump-teeth', label: 'Oil pump sprocket teeth', value: 26, ...estimate('No source found.') },
]

export const facts: readonly Fact[] = [...documented, ...estimated, ...counts]

const byId = new Map(facts.map((f) => [f.id, f]))

export function fact(id: string): Fact {
  const found = byId.get(id)
  if (!found) throw new Error(`Unknown fact: ${id}`)
  return found
}

/** A number for the builders. */
export function dim(id: string): number {
  const { value } = fact(id)
  if (typeof value !== 'number') throw new Error(`Fact is not a number: ${id}`)
  return value
}

export function text(id: string): string {
  const { value } = fact(id)
  if (typeof value !== 'string') throw new Error(`Fact is not text: ${id}`)
  return value
}
