import { book, estimate, from, row, unknown } from '../factMakers'
import type { Fact } from '../types'

/** VW's training document about the V6 FSI with 3.2 and 3.6 litres. It names no engine codes, and its 3.6 has less power than the one in the R36. */
const vw = (note?: string) => from('A', ['V6 FSI'], ['ssp823603'], note)
/** Two car magazines that tested the Passat R36 agree */
const two = (sources: string[], note?: string) => from('A', ['BWS'], sources, note)
/** One car magazine, and a general database that says the same */
const one = (sources: string[], note?: string) => from('B', ['BWS'], sources, note)
const list = (sources: string[], note?: string) => from('C', ['BWS'], sources, note)
const head = estimate('Measured from a drawing without a scale in VW’s document about the W engines, which share their valve gear with the VR engines. Scale taken from the documented height of the R32’s head.', ['ssp248'])
const drive = estimate('Measured from VW’s drawing of the chain drive, which has no scale. Scale taken from the distance between the camshafts.', ['ssp823603'])
const older = (note: string) => from('A', ['BUB'], ['vw-crank-bub'], note)
const shape = (note = 'No source found. Chosen so that the parts around it fit.') => estimate(note)

const documented: Fact[] = [
  row('layout', 'Layout', 'VR6, 24 valves, double overhead cam, one cylinder head', undefined, vw()),
  row('displacement', 'Displacement', 3597, 'cc', one(['goauto-r36', 'mymotorlist-bws'])),
  row('bore', 'Bore', 89, 'mm', one(['km77-r36', 'mymotorlist-bws'])),
  row('stroke', 'Stroke', 96.4, 'mm', one(['km77-r36', 'mymotorlist-bws'])),
  row('v-angle', 'Angle between the rows', 10.6, '°', vw()),
  row('crank-offset', 'Offset of the cylinders', 22, 'mm', vw()),
  row('compression', 'Compression ratio', 11.4, ':1', one(['km77-r36', 'mymotorlist-bws'], 'VW’s document gives 12 to 1 for the version with less power.')),
  row('engine-power', 'Maximum power', 220, 'kW', two(['goauto-r36', 'km77-r36'])),
  row('engine-power-speed', 'Speed at maximum power', 6600, 'rpm', two(['goauto-r36', 'km77-r36'])),
  row('engine-torque', 'Maximum torque', 350, 'Nm', two(['goauto-r36', 'km77-r36'], 'Another database says 400 Nm. Two pages about the car and a third database say 350.')),
  row('engine-torque-speed', 'Speed at maximum torque', '2400 to 5300', 'rpm', two(['goauto-r36', 'km77-r36'])),
  row('firing-order', 'Firing order', '1-5-3-6-2-4', undefined, from('C', ['BWS'], ['motorreviewer-vr6-36'])),
  row('engine-control', 'Engine control', 'Motronic MED 9.1', undefined, vw()),
  row('fuel', 'Fuel', 'Petrol, 98 RON', undefined, from('C', ['BWS'], ['goauto-r36'])),
  row('injection', 'Injection', 'FSI, straight into the cylinders', undefined, vw()),
  row('cam-control', 'Camshaft control', 'Inlet and exhaust, continuous', undefined, vw()),
  row('cam-drive', 'Camshaft drive', 'Two chains, at the gearbox end', undefined, vw()),
  row('block-material', 'Cylinder block', 'Cast iron', undefined, vw()),
  row('crank-material', 'Crankshaft', 'Cast iron', undefined, vw()),
  row('head-material', 'Cylinder head', 'Aluminium alloy', undefined, vw()),
  row('weight', 'Weight', 188, 'kg', list(['mymotorlist-bws'])),
  { id: 'redline', label: 'Redline', ...unknown('No VW source found.') },
  { id: 'idle-speed', label: 'Idle speed', ...unknown('No VW source found.') },
  { id: 'thermostat-opens', label: 'Thermostat opens at', ...unknown('VW’s document does not give it.') },

  // Bottom end. VW's document says that the crankshaft has seven bearings, as in the 3.2 with manifold injection
  row('main-bearings', 'Main bearings', 7, undefined, vw()),
  row('main-journal-diameter', 'Main journal diameter', 59.968, 'mm', older('Documented for the R32. Taken over for this model, because no value for the 3.6 was found.')),
  row('crankpin-diameter', 'Conrod journal diameter', 53.968, 'mm', older('Documented for the R32. Taken over for this model, because no value for the 3.6 was found.')),

  // Head
  row('camshaft-height', 'Height of the cylinder head', 139.9, 'mm', from('A', ['BUB'], ['vw-valve-gear-bub'], 'Documented for the R32. Taken over for this model.')),
  row('valve-spacing', 'Distance between two valves', 36.5, 'mm', vw('The earlier 3.2 had 34.5 mm. The valves were moved apart to give the injectors room.')),
  row('inlet-valve-diameter', 'Inlet valve head diameter', 33.2, 'mm', list(['motorreviewer-vr6-36'])),
  row('exhaust-valve-diameter', 'Exhaust valve head diameter', 30.2, 'mm', list(['motorreviewer-vr6-36'])),
  row('inlet-stem-diameter', 'Inlet valve stem diameter', 6, 'mm', list(['motorreviewer-vr6-36'])),
  row('exhaust-stem-diameter', 'Exhaust valve stem diameter', 6, 'mm', list(['motorreviewer-vr6-36'])),
  row('short-valve-length', 'Short valve, length', 102.46, 'mm', from('A', ['BUB'], ['vw-valves-bub'], 'Documented for the R32. Taken over for this model.')),
  row('long-valve-length', 'Long valve, length', 136.36, 'mm', from('A', ['BUB'], ['vw-valves-bub'], 'Documented for the R32. Taken over for this model.')),
  row('valve-gear', 'Valve operation', 'Roller rocker arms', undefined, vw()),
  row('adjuster-range-crank', 'Inlet adjuster range at the crankshaft', 52, '°', vw()),
  row('adjuster-range-exhaust', 'Exhaust adjuster range at the crankshaft', 42, '°', vw('The model does not move this adjuster.')),

  // Oil, coolant, air and fuel
  row('oil-capacity', 'Oil capacity', 6.7, 'L', list(['mymotorlist-bws'])),
  row('oil-grade', 'Oil grade', '5W-30', undefined, list(['mymotorlist-bws'])),
  row('oil-tank', 'Oil tank behind the pump', 280, 'ml', vw('The cavity in the model is smaller.')),
  row('coolant-capacity', 'Coolant capacity', 9, 'L', vw('In the whole cooling system.')),
  row('barrel-low', 'Intake flaps close at about', 1200, 'rpm', vw('Below this speed they are open.')),
  row('barrel-high', 'Intake flaps open again at about', 4000, 'rpm', vw()),
  row('fuel-pressure-high', 'Fuel pressure, high side', 110, 'bar', vw()),
  row('fuel-pressure-low', 'Fuel pressure, low side', '2 to 5', 'bar', vw()),
  row('fuel-relief-pressure', 'Relief valve of the rail opens at', 120, 'bar', vw('Above this pressure.')),
  row('catalysts', 'Catalysts', 'Two close to the engine, two main ones', undefined, vw()),
  row('lambda-count', 'Lambda probes', 4, undefined, vw()),

  // Cars
  row('car-passat-r36', 'Passat R36', '2008 to 2010', undefined, list(['mymotorlist-bws'], 'The database gives these years for the Passat B6 with this engine. Another page says that the R36 was sold in Spain in 2008.')),
  row('car-passat-b7', 'Passat B7', '2010 to 2014', undefined, list(['mymotorlist-bws'])),
  row('car-cc', 'Passat CC', '2008 to 2015', undefined, list(['mymotorlist-bws'])),
]

/** Sizes of the model. Each one is an estimate, unless it stands above. */
const model: Fact[] = [
  row('cylinder-spacing', 'Distance between cylinders along the crankshaft', 65, 'mm', shape()),
  row('rod-length', 'Conrod length', 164, 'mm', shape('With this length the deck lies as high as on the R32. VW says that the outer size of the engine did not change.')),
  row('piston-pin-height', 'Piston pin to crown', 32.5, 'mm', shape()),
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
  row('adjuster-range-cam', 'Inlet adjuster range at the camshaft', 26, '°', estimate('Half of the 52° at the crankshaft.', ['ssp823603'])),
  row('chain-pitch', 'Chain pitch', 9.525, 'mm', shape('A usual pitch for a roller chain.')),
  row('primary-crank-teeth', 'Lower chain, teeth on the crankshaft', 24, undefined, drive), row('primary-teeth', 'Lower chain, teeth on the intermediate shaft', 32, undefined, drive),
  row('cam-drive-teeth', 'Cam chain, teeth on the intermediate shaft', 18, undefined, estimate('With the other wheels the camshafts turn at half the speed of the crankshaft.', ['ssp823603'])), row('cam-teeth', 'Cam chain, teeth on each adjuster', 27, undefined, drive),
  row('primary-links', 'Links of the lower chain', 70, undefined, shape('Follows from the pitch and the places of the wheels in the drawing.')), row('cam-links', 'Links of the cam chain', 98, undefined, shape('Follows from the pitch and the places of the wheels in the drawing.')),
]

const fuel: Fact[] = [
  row('pump-teeth', 'Cam chain, teeth on the wheel of the fuel pump', 16, undefined, drive),
  row('fuel-pump-lobes', 'Lobes on the cam of the fuel pump', 2, undefined, vw('VW calls it a dual cam.')),
  row('fuel-pump-stroke', 'Stroke of the fuel pump', 5, 'mm', shape()),
]

export const facts: readonly Fact[] = [...documented, ...model, ...fuel]
export const { fact, dim, text } = book(facts)
