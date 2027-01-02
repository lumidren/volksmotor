import type { EngineCode, Fact, Trust } from '../../engines/types'

const from = (trust: Trust, documentedFor: EngineCode[], sources: string[], note?: string) => ({ trust, documentedFor, sources, ...(note === undefined ? {} : { note }) })
const jetta = (note?: string) => from('C', ['Jetta 5'], ['cars-data-jetta', 'auto-data-jetta'], note)
/** VW's training document about the running gear. The Jetta 5 stands on the same platform. */
const golf = (note?: string) => from('A', ['Golf 5'], ['ssp321'], note)
const manual = (source: string, note?: string) => from('A', ['Golf 5'], [source], note)
const engine = (source: string, note?: string) => from('A', ['BSE', 'BSF'], [source], note)

const documented: Fact[] = [
  { id: 'car-length', label: 'Length', value: 4554, unit: 'mm', ...jetta() },
  { id: 'car-width', label: 'Width without mirrors', value: 1781, unit: 'mm', ...jetta() },
  { id: 'car-height', label: 'Height', value: 1459, unit: 'mm', ...jetta() },
  { id: 'wheelbase', label: 'Wheelbase', value: 2578, unit: 'mm', ...jetta() },
  { id: 'track-front', label: 'Front track', value: 1534, unit: 'mm', ...from('C', ['Jetta 5'], ['cars-data-jetta']) },
  { id: 'track-rear', label: 'Rear track', value: 1512, unit: 'mm', ...from('C', ['Jetta 5'], ['cars-data-jetta']) },
  { id: 'tyre-size', label: 'Tyres in this model', value: '225/45 R17', ...from('estimated', [], [], 'Chosen to suit the rims of the car in the photos. VW names tyres from 195/65 R15 to 205/45 R17 for the Golf.') },
  { id: 'rim-size', label: 'Rims in this model', value: '7 J x 17, offset 54 mm', ...from('estimated', [], [], 'The diameter was read from a photo of the car. Width and offset are those that VW names for a 17 inch rim on the Golf.') },
  { id: 'disc-front', label: 'Front brake disc, diameter', value: 280, unit: 'mm', ...golf('For engines from 55 to 85 kW.') },
  { id: 'disc-front-thickness', label: 'Front brake disc, thickness', value: 22, unit: 'mm', ...golf() },
  { id: 'disc-rear', label: 'Rear brake disc, diameter', value: 255, unit: 'mm', ...golf('For engines from 55 to 85 kW. The document also names a disc of 260 mm.') },
  { id: 'disc-rear-thickness', label: 'Rear brake disc, thickness', value: 10, unit: 'mm', ...golf() },
  { id: 'sport-lower', label: 'Sports suspension, lower than standard by', value: 15, unit: 'mm', ...golf() },
  { id: 'rough-higher', label: 'Suspension for bad roads, higher than standard by', value: 20, unit: 'mm', ...golf() },
  { id: 'regulator-pressure', label: 'Fuel pressure regulator', value: 4, unit: 'bar', ...engine('vw-fuel-filter') },
  { id: 'holding-pressure', label: 'Pressure after ten minutes, at least', value: 3, unit: 'bar', ...engine('vw-fuel-holding') },
  { id: 'regulator-since', label: 'Regulator is part of the filter since', value: 'October 2005', ...engine('vw-fuel-filter', 'From then on it cannot be renewed on its own.') },
  { id: 'vapour-angle', label: 'Gravity valve closes at an angle of', value: 45, unit: '°', ...engine('vw-charcoal') },
  { id: 'torque-tank-ring', label: 'Locking ring of the fuel delivery unit', value: '110 Nm', ...engine('vw-fuel-tank') },
  { id: 'torque-tank-strap', label: 'Bolts of the tank straps', value: '25 Nm', ...engine('vw-fuel-tank', 'New bolts with loose washers.') },
  { id: 'torque-filter-clamp', label: 'Clamp of the fuel filter', value: '3 Nm', ...engine('vw-fuel-filter-fit') },
  { id: 'torque-charcoal', label: 'Bolt of the charcoal filter', value: '10 Nm', ...engine('vw-charcoal-overview') },
  { id: 'torque-trailing-bracket', label: 'Mounting bracket of the trailing arm', value: '50 Nm + 45°', ...manual('vw-rear-axle', 'New bolts.') },
  { id: 'torque-trailing-arm', label: 'Trailing arm on the wheel bearing housing', value: '90 Nm + 45°', ...manual('vw-rear-axle', 'New bolts. VW gives an order for tightening them.') },
  { id: 'torque-rear-hub', label: 'Rear wheel hub bolt', value: '180 Nm + 180°', ...manual('vw-rear-axle', 'New bolt.') },
  { id: 'torque-rear-link', label: 'Nut of the rear coupling rod', value: '45 Nm', ...manual('vw-rear-axle', 'New nut.') },
]

export const carFacts: ReadonlyMap<string, Fact> = new Map(documented.map((f) => [f.id, f]))
/** A documented size, as a number for the model. */
export function dim(id: string): number {
  const v = carFacts.get(id)?.value
  if (typeof v !== 'number') throw new Error(`No number for ${id}`)
  return v
}
