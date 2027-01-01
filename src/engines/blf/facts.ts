import type { EngineCode, Fact, Trust } from '../types'

type Origin = Pick<Fact, 'trust' | 'documentedFor' | 'sources' | 'note'>

const from = (trust: Trust, documentedFor: EngineCode[], sources: string[], note?: string): Origin => ({
  trust,
  documentedFor,
  sources,
  ...(note === undefined ? {} : { note }),
})

const family: EngineCode[] = ['BAG', 'BLP', 'BLF']
/** VW's own workshop manual, which names the BLF. */
const vw = (source: string, note?: string) => from('A', family, [source], note)
/** VW's training document, which describes the BAG only. */
const ssp = (note?: string) => from('A', ['BAG'], ['ssp296'], note)
const estimate = (note: string, sources: string[] = []) => from('estimated', [], sources, note)
const unknown = (note?: string) => ({ value: null, ...from('unconfirmed', [], [], note) })

const both = ['vw-engine-data', 'ssp296']

/** Measured facts and workshop values. */
const documented: Fact[] = [
  // Core data
  { id: 'layout', label: 'Layout', value: 'Inline 4, 16 valves, double overhead cam, no turbo', ...from('A', family, both) },
  { id: 'displacement', label: 'Displacement', value: 1598, unit: 'cc', ...from('A', family, both) },
  { id: 'bore', label: 'Bore', value: 76.5, unit: 'mm', ...from('A', family, both) },
  { id: 'stroke', label: 'Stroke', value: 86.9, unit: 'mm', ...from('A', family, both) },
  { id: 'compression', label: 'Compression ratio', value: 12, unit: ':1', ...from('A', family, both) },
  { id: 'engine-power', label: 'Maximum power', value: 85, unit: 'kW', ...vw('vw-engine-data') },
  { id: 'engine-power-speed', label: 'Speed at maximum power', value: 6000, unit: 'rpm', ...vw('vw-engine-data', 'The 2003 training document gives 5800 rpm for the BAG.') },
  { id: 'engine-power-speed-bag', label: 'Speed at maximum power, 2003 document', value: 5800, unit: 'rpm', ...ssp() },
  { id: 'engine-torque', label: 'Maximum torque', value: 155, unit: 'Nm', ...from('A', family, both) },
  { id: 'engine-torque-speed', label: 'Speed at maximum torque', value: 4000, unit: 'rpm', ...from('A', family, both) },
  { id: 'engine-control', label: 'Engine control', value: 'Bosch Motronic MED 9.5.10', ...from('A', family, both) },
  { id: 'combustion-blf', label: 'Combustion mode, BLF', value: 'Homogeneous only', ...from('A', ['BLF'], ['vw-engine-data']) },
  { id: 'combustion-bag', label: 'Combustion mode, BAG and BLP', value: 'Stratified and homogeneous', ...from('A', ['BAG', 'BLP'], ['vw-engine-data']) },
  { id: 'fuel-blf', label: 'Fuel, BLF', value: 'Unleaded, at least 95 RON', ...from('A', ['BLF'], ['vw-engine-data']) },
  { id: 'fuel-bag', label: 'Fuel, BAG and BLP', value: 'Unleaded, 98 RON; 95 RON with less power', ...from('A', ['BAG', 'BLP'], ['vw-engine-data']) },
  { id: 'cam-drive', label: 'Cam drive', value: 'Chain', ...from('A', family, ['vw-block', 'ssp296']) },
  { id: 'emissions', label: 'Emissions class', value: 'Euro 4', ...from('C', ['BLF'], ['mymotorlist-blf', 'auto-abc']) },
  { id: 'weight', label: 'Weight', value: 105, unit: 'kg', ...from('C', ['BLF'], ['mymotorlist-blf']) },
  { id: 'idle-speed', label: 'Idle speed', value: '630 to 730', unit: 'rpm', ...vw('vw-injection-data', 'Not adjustable. VW says to check the current value in its emissions test data.') },
  { id: 'governed-speed', label: 'Governed speed', value: 'from about 5700', unit: 'rpm', ...vw('vw-injection-data', 'VW lists this below the speed it gives for maximum power and does not explain it. It is not a redline.') },
  { id: 'redline', label: 'Redline', ...unknown('No VW source found.') },
  { id: 'firing-order', label: 'Firing order', value: '1-3-4-2', ...vw('vw-spark') },

  // Bottom end
  { id: 'block-material', label: 'Block material', value: 'Aluminium', ...vw('vw-flywheel-end', 'Wikipedia says grey cast iron for this family. VW names an aluminium block.') },
  { id: 'head-material', label: 'Head material', value: 'Aluminium', ...from('C', ['BLF'], ['mymotorlist-blf', 'wikipedia']) },
  { id: 'bore-honed', label: 'Honed bore, basic size', value: 76.51, unit: 'mm', ...vw('vw-piston-sizes') },
  { id: 'piston-diameter', label: 'Piston diameter, basic size', value: 76.455, unit: 'mm', ...vw('vw-piston-sizes', 'Measured about 12 mm from the lower edge.') },
  { id: 'crankpin-diameter', label: 'Conrod journal diameter, basic size', value: 47.8, unit: 'mm', ...vw('vw-crank-sizes', 'Tolerance minus 0.022 to minus 0.037 mm.') },
  { id: 'rod-bearing-clearance', label: 'Conrod bearing clearance, new', value: '0.020 to 0.060', unit: 'mm', ...vw('vw-pistons', 'Wear limit 0.090 mm.') },
  { id: 'ring-gap-1', label: 'Ring gap, first compression ring, new', value: '0.20 to 0.50', unit: 'mm', ...vw('vw-piston-check', 'Wear limit 1.0 mm.') },
  { id: 'ring-gap-2', label: 'Ring gap, second compression ring, new', value: '0.40 to 0.60', unit: 'mm', ...vw('vw-piston-check', 'Wear limit 1.0 mm.') },
  { id: 'ring-gap-oil', label: 'Ring gap, oil scraper ring, new', value: '0.20 to 1.10', unit: 'mm', ...vw('vw-piston-check', 'VW gives no wear limit.') },
  { id: 'main-cap-warning', label: 'Main bearing caps', value: 'Never loosen. The block must then be replaced together with the crankshaft.', ...vw('vw-flywheel-end') },
  { id: 'torque-main-bearing', label: 'Main bearing bolts', ...unknown('VW gives no value because these bolts must never be loosened.') },
  { id: 'torque-rod-m7', label: 'Conrod bolt, M7 x 0.75', value: '20 Nm + 90°', ...vw('vw-pistons', 'New bolt. Check which thread the engine has.') },
  { id: 'torque-rod-m8', label: 'Conrod bolt, M8 x 1', value: '30 Nm + 90°', ...vw('vw-pistons', 'New bolt. Check which thread the engine has.') },
  { id: 'torque-flywheel', label: 'Flywheel bolts', value: '60 Nm + 90°', ...vw('vw-flywheel-end', 'New bolts.') },
  { id: 'compression-pressure', label: 'Compression pressure, new', value: '10 to 15', unit: 'bar', ...vw('vw-compression', 'Wear limit 7 bar. Largest difference between cylinders 3 bar.') },

  { id: 'torque-g28', label: 'Engine speed sender G28', value: '5 Nm', ...vw('vw-g28') },
  { id: 'ring-sticking-distance', label: 'Piston rings often stick after', value: '100 000', unit: 'km', ...from('C', ['BLF'], ['mymotorlist-blf'], 'Reported by a database.') },

  // Head and valve gear
  { id: 'valve-gear', label: 'Valve operation', value: 'Roller rocker fingers with hydraulic clearance compensation', ...vw('vw-head-overview') },
  { id: 'pump-follower', label: 'Fuel pump follower', value: 'Bucket tappet', ...vw('vw-pump-blf') },
  { id: 'inlet-seat-diameter', label: 'Inlet valve seat diameter', value: 28.7, unit: 'mm', ...vw('vw-valve-seats') },
  { id: 'exhaust-seat-diameter', label: 'Exhaust valve seat diameter', value: 25.0, unit: 'mm', ...vw('vw-valve-seats') },
  { id: 'head-height', label: 'Cylinder head height, smallest allowed', value: 108.25, unit: 'mm', ...vw('vw-valve-gear') },
  { id: 'inlet-valve-diameter', label: 'Inlet valve head diameter', value: 29.5, unit: 'mm', ...vw('vw-valve-sizes') },
  { id: 'inlet-stem-diameter', label: 'Inlet valve stem diameter', value: 5.973, unit: 'mm', ...vw('vw-valve-sizes') },
  { id: 'inlet-valve-length', label: 'Inlet valve length', value: 100.9, unit: 'mm', ...vw('vw-valve-sizes') },
  { id: 'exhaust-valve-diameter', label: 'Exhaust valve head diameter', value: 26, unit: 'mm', ...vw('vw-valve-sizes') },
  { id: 'exhaust-stem-diameter', label: 'Exhaust valve stem diameter', value: 5.953, unit: 'mm', ...vw('vw-valve-sizes') },
  { id: 'exhaust-valve-length', label: 'Exhaust valve length', value: 100.5, unit: 'mm', ...vw('vw-valve-sizes') },
  { id: 'valve-seat-angle', label: 'Valve seat angle', value: 45, unit: '°', ...vw('vw-valve-sizes') },
  { id: 'head-bolt-order', label: 'Cylinder head bolts', value: '10, tightened from the middle outwards', ...vw('vw-head') },
  { id: 'torque-head', label: 'Cylinder head bolts', value: '30 Nm + 90° + 90°', ...vw('vw-head', 'New bolts, tightened in VW’s order.') },
  { id: 'torque-cam-housing', label: 'Camshaft housing bolts', value: '10 Nm + 90°', ...vw('vw-head-overview', 'New bolts, from the inside outwards.') },

  // Timing
  { id: 'torque-cam-adjuster', label: 'Inlet cam adjuster bolt', value: '40 Nm + 90°', ...from('A', family, ['vw-chain', 'vw-valve-gear', 'sealey'], 'New bolt. Left-hand thread.') },
  { id: 'torque-exhaust-sprocket', label: 'Exhaust cam sprocket bolt', value: '50 Nm + 90°', ...from('A', family, ['vw-chain', 'vw-valve-gear', 'sealey'], 'New bolt.') },
  { id: 'torque-crank-bolt-solid', label: 'Crank pulley bolt, solid head', value: '90 Nm + 90°', ...from('A', family, ['vw-crank-bolt', 'sealey'], 'New bolt. The bolt head has no drilling.') },
  { id: 'torque-crank-bolt-drilled', label: 'Crank pulley bolt, drilled head', value: '150 Nm + 180°', ...from('A', family, ['vw-crank-bolt', 'sealey'], 'New bolt. Recognised by the drilling in the bolt head.') },
  { id: 'adjuster-range-cam', label: 'Cam adjuster range at the camshaft', value: 20, unit: '°', ...ssp() },
  { id: 'adjuster-range-crank', label: 'Cam adjuster range at the crankshaft', value: 40, unit: '°', ...ssp() },

  // Oil
  { id: 'oil-capacity', label: 'Oil capacity with filter', value: 3.6, unit: 'L', ...vw('vw-oil') },
  { id: 'oil-grade', label: 'Oil grade', value: '5W-30', ...from('C', ['BLF'], ['mymotorlist-blf', 'auto-abc'], 'VW refers to the service booklet for its own oil standard.') },
  { id: 'oil-pressure', label: 'Regulated oil pressure', value: 3.5, unit: 'bar', ...ssp('About 3.5 bar across most of the speed range.') },
  { id: 'oil-pressure-min', label: 'Oil pressure at 2000 rpm and 80 °C, at least', value: 2.0, unit: 'bar', ...vw('vw-oil-pressure', 'It must not exceed 7.0 bar at higher speed.') },
  { id: 'torque-drain-plug', label: 'Oil drain plug', value: '30 Nm', ...vw('vw-oil-parts', 'New plug with its seal.') },
  { id: 'torque-sump', label: 'Sump bolts', value: '13 Nm', ...vw('vw-sump', 'Tighten all bolts lightly first. VW also gives a waiting time for the sealant.') },
  { id: 'filter-bypass-pressure', label: 'Oil filter bypass valve opens at', value: 2.5, unit: 'bar', ...vw('vw-oil-parts') },
  { id: 'oil-pump-saving', label: 'Less power to drive the oil pump, up to', value: 30, unit: '%', ...ssp() },
  { id: 'torque-filter-cap', label: 'Oil filter cap', value: '25 Nm', ...vw('vw-oil-parts') },
  { id: 'torque-oil-pump-sprocket', label: 'Oil pump sprocket bolt', value: '20 Nm + 90°', ...vw('vw-chain', 'New bolt.') },

  // Coolant
  { id: 'coolant-capacity', label: 'Coolant mixture, VW’s table', value: 5.6, unit: 'L', ...vw('vw-coolant', 'The amount varies with the equipment of the car.') },
  { id: 'torque-coolant-pump', label: 'Coolant pump bolts', value: '9 Nm', ...vw('vw-coolant-pump') },
  { id: 'torque-coolant-pulley', label: 'Coolant pump pulley bolts', value: '20 Nm', ...vw('vw-coolant-pump') },
  { id: 'thermostat-1', label: 'Thermostat 1 (head), control range', value: '87 to 102', unit: '°C', ...vw('vw-cooling-parts') },
  { id: 'thermostat-2', label: 'Thermostat 2 (block), control range', value: '103 to 120', unit: '°C', ...vw('vw-cooling-parts', 'The 2003 training document says it opens at 105 °C.') },
  { id: 'thermostat-1-opens', label: 'Thermostat 1 (head) opens at', value: 87, unit: '°C', ...ssp() },
  { id: 'thermostat-2-opens', label: 'Thermostat 2 (block) opens at', value: 105, unit: '°C', ...ssp() },

  // Fuel
  { id: 'fuel-pressure-low', label: 'Low-pressure fuel, normal running', value: 4, unit: 'bar', ...ssp() },
  { id: 'fuel-pressure-low-start', label: 'Low-pressure fuel, hot and cold starts', value: 5, unit: 'bar', ...ssp() },
  { id: 'fuel-pressure-high', label: 'High-pressure fuel', value: '50 to 100', unit: 'bar', ...ssp() },
  { id: 'fuel-relief-pressure', label: 'Pressure limiting valve opens at', value: 120, unit: 'bar', ...ssp() },
  { id: 'torque-fuel-pump', label: 'High-pressure fuel pump bolts', value: '10 Nm', ...vw('vw-pump-blf', 'Tighten all three evenly.') },
  { id: 'torque-fuel-line', label: 'High-pressure fuel line, union nuts', value: '18 Nm', ...vw('vw-pump-blf', 'VW’s page on the pump gives 18 Nm for both nuts. Its overview of the intake manifold gives 30 and 25 Nm. Check the current manual.') },
  { id: 'torque-g247', label: 'Fuel pressure sender G247', value: '20 Nm', ...vw('vw-intake-blf') },
  { id: 'fuel-sender-low', label: 'Low-pressure fuel sender G410', value: 'Dropped from model year 2006', ...from('A', ['BLF', 'BLP'], ['vw-intake-blf']) },

  // Cars
  { id: 'car-golf-5', label: 'Golf 5', value: '2004 to 2007', ...from('C', ['BLF'], ['mymotorlist-blf', 'wikipedia'], 'Sources differ by a year or two.') },
  { id: 'car-golf-plus', label: 'Golf Plus', value: '2005 to 2009', ...from('C', ['BLF'], ['vw-exhaust-blf'], 'VW’s manual names this car with the BLF but gives no years. The years are not confirmed by VW.') },
  { id: 'car-jetta-5', label: 'Jetta 5', value: '2005 to 2008', ...from('C', ['BLF'], ['mymotorlist-blf', 'auto-abc', 'wikipedia'], 'Sources differ by a year or two.') },
  { id: 'car-passat-b6', label: 'Passat B6', value: '2005 to 2010', ...from('C', ['BLF'], ['mymotorlist-blf', 'wikipedia'], 'One database ends the list in 2008.') },
  { id: 'car-touran', label: 'Touran', value: '2004 to 2006', ...from('C', ['BLF'], ['mymotorlist-blf', 'wikipedia'], 'Sources differ by a year or two.') },
  { id: 'car-eos', label: 'Eos', value: '2006 to 2008', ...from('C', ['BLF'], ['wikipedia'], 'The source names the car but not the years. The years are not confirmed.') },
  { id: 'car-audi-a3', label: 'Audi A3, second generation', value: '2004 to 2007', ...from('C', ['BLF'], ['mymotorlist-blf', 'wikipedia'], 'Sources differ by a year or two.') },
  { id: 'car-octavia-2', label: 'Skoda Octavia 2', value: '2004 to 2008', ...from('C', ['BLF'], ['mymotorlist-blf', 'wikipedia'], 'Sources differ by a year or two.') },

  // Ignition and exhaust
  { id: 'plug-part-number', label: 'Spark plug, VW part number', value: '101 000 068 AA', ...vw('vw-spark', 'Check the current number with a dealer before ordering.') },
  { id: 'plug-gap', label: 'Spark plug gap', value: '1.2 to 1.5', unit: 'mm', ...vw('vw-spark') },
  { id: 'torque-spark-plug', label: 'Spark plugs', value: '25 Nm', ...from('A', family, ['vw-spark', 'vw-ignition'], 'VW’s compression test page says 30 Nm. Two of its ignition pages say 25 Nm.') },
  { id: 'torque-g61', label: 'Knock sensor G61', value: '20 Nm', ...vw('vw-ignition', 'The value influences how the sensor works.') },
  { id: 'torque-g39', label: 'Lambda probe G39', value: '50 Nm', ...vw('vw-exhaust-blf', 'Grease the thread only. No grease may get into the slots of the probe.') },
  { id: 'plug-interval', label: 'Spark plug interval', ...unknown('VW refers to the service booklet.') },
  { id: 'exhaust-temp-sender-blf', label: 'Exhaust temperature sender G235, BLF', value: 'Not fitted', ...from('A', ['BLF'], ['vw-exhaust-blf']) },
  { id: 'nox-sender-blf', label: 'NOx sender, BLF', value: 'Not fitted; a second lambda probe G130 is used', ...from('A', ['BLF'], ['vw-exhaust-blf']) },
]

const shape = 'Shape estimate for the model. Not a specification.'
const size = (id: string, label: string, value: number, note = shape, sources: string[] = []): Fact => ({
  id,
  label,
  value,
  unit: 'mm',
  ...estimate(note, sources),
})

/** Sizes the model needs that no source gives. Every one is an estimate. */
const estimated: Fact[] = [
  size('cylinder-spacing', 'Cylinder spacing', 82, 'Published for the related 1.4 TSI, not for the BLF.', ['motorreviewer-14tsi']),
  size('rod-length', 'Connecting rod length', 140, 'No source found for the BLF.'),
  size('piston-pin-height', 'Piston pin centre to crown', 29.3, 'Seen in parts listings that could not be opened and checked.'),
  size('pin-diameter', 'Piston pin diameter', 17, 'Seen in a parts listing that could not be opened and checked.'),
  size('pin-length', 'Piston pin length', 52),
  size('piston-height', 'Piston height', 49),
  size('main-journal-diameter', 'Main journal diameter', 54),
  size('main-journal-width', 'Main journal width', 23),
  size('crankpin-width', 'Conrod journal width', 25),
  size('bearing-shell-thickness', 'Bearing shell thickness', 1.8),
  size('rod-big-end-width', 'Conrod big end width', 19.4),
  size('counterweight-radius', 'Crank counterweight radius', 68),
  size('block-half-width-deck', 'Block half width at the deck', 66),
  size('block-half-width-sump', 'Block half width at the sump', 96),
  size('block-skirt-depth', 'Block depth below the crank centre', 62),
  size('block-wall', 'Block wall thickness', 5.5),
  size('bore-wall', 'Cylinder wall thickness', 6),
  size('jacket-width', 'Coolant jacket width', 8),
  size('jacket-depth', 'Coolant jacket depth', 92),
  size('bore-length', 'Cylinder length', 126),
  size('head-bolt-offset', 'Head bolt distance from the centre line', 43.5, 'Measured from a VW drawing that has no scale.', ['ssp296']),
  size('head-gasket-thickness', 'Head gasket thickness', 1),
  size('camshaft-spacing', 'Distance between the camshafts', 99, 'Measured from a VW drawing that has no scale.', ['ssp296']),
  size('camshaft-height', 'Camshaft centre above the head', 22, 'Measured from a VW drawing that has no scale.', ['ssp296']),
  size('cam-base-radius', 'Cam base circle radius', 12.7, 'Small enough for the camshaft to slide through its bearings.'),
  size('roller-radius', 'Roller radius in the finger', 9.5),
  size('inlet-lift', 'Inlet valve lift', 9, 'No source found. It sets how far the valves move in the model.'),
  size('exhaust-lift', 'Exhaust valve lift', 8, 'No source found. It sets how far the valves move in the model.'),
  size('pump-chain-pitch', 'Oil pump chain pitch', 8, 'Fits the sprockets and 54 links in a VW drawing.'),
  size('fuel-pump-stroke', 'Fuel pump plunger stroke', 3.5),
  size('crank-pulley-radius', 'Crank pulley radius', 66, 'Measured from a VW drawing that has no scale.', ['vw-crank-bolt']),
  size('coolant-pulley-radius', 'Coolant pump pulley radius', 60, 'Measured from a VW drawing that has no scale.', ['vw-crank-bolt']),
  size('alternator-pulley-radius', 'Alternator pulley radius', 28, 'Measured from a VW drawing that has no scale.', ['vw-crank-bolt']),
  size('chain-pitch', 'Timing chain pitch', 8, 'Fits the sprocket size in a VW drawing and a length of 130 links.'),
]
const counts: Fact[] = [
  { id: 'main-bearings', label: 'Main bearings', value: 5, ...estimate('Wikipedia gives five for this family, but it also gives the wrong block material.', ['wikipedia']) },
  { id: 'crank-rotation', label: 'Crank rotation', value: 'Clockwise, looking at the pulley end', ...estimate('No source found.') },
  { id: 'counterweights', label: 'Crank counterweights', value: 8, ...estimate(shape) },
  { id: 'valve-angle', label: 'Valve angle from upright', value: 23, unit: '°', ...estimate('From a VW sketch that is not to scale.', ['ssp296']) },
  { id: 'inlet-duration', label: 'Inlet valve open for', value: 240, unit: '° of crank', ...estimate('No source found.') },
  { id: 'exhaust-duration', label: 'Exhaust valve open for', value: 236, unit: '° of crank', ...estimate('No source found.') },
  { id: 'inlet-peak', label: 'Full inlet lift, basic position', value: 125, unit: '° after TDC', ...estimate('No source found.') },
  { id: 'exhaust-peak', label: 'Full exhaust lift', value: 115, unit: '° before TDC', ...estimate('No source found.') },
  { id: 'chain-links', label: 'Timing chain links', value: 130, ...estimate('Seen in a parts listing that could not be opened and checked.') },
  { id: 'crank-teeth', label: 'Crank sprocket teeth, timing chain', value: 18, ...estimate('Seen in a parts listing that could not be opened and checked.') },
  { id: 'pump-chain-links', label: 'Oil pump chain links', value: 54, ...estimate('Seen in a parts listing that could not be opened and checked.') },
  { id: 'pump-drive-teeth', label: 'Crank sprocket teeth, oil pump chain', value: 18, ...estimate('No source found.') },
  { id: 'pump-teeth', label: 'Oil pump sprocket teeth', value: 27, ...estimate('From the sprocket sizes in a VW drawing. It sets the pump speed in the model.', ['ssp296']) },
  { id: 'cam-teeth', label: 'Camshaft sprocket teeth', value: 36, ...estimate('Seen in a parts listing. Twice the crank sprocket, as half speed needs.') },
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
