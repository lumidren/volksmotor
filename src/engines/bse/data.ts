import type { DataSpec } from '../kit'

/** What the engine data page shows, by fact id. */
export const data: DataSpec = {
  core: ['layout', 'displacement', 'bore', 'stroke', 'compression', 'engine-power', 'engine-power-speed', 'engine-torque', 'engine-torque-speed', 'firing-order', 'engine-control', 'injection', 'fuel', 'cam-drive', 'block-material', 'head-material', 'idle-speed', 'governed-speed', 'redline', 'weight'],
  cars: ['car-jetta-5', 'car-golf-5', 'car-golf-6', 'car-golf-plus', 'car-passat-b6', 'car-touran', 'car-caddy', 'car-audi-a3', 'car-octavia-2', 'car-leon-2'],
  carWarning: 'Check the engine code on the car. The Jetta was also sold with the 1.6 FSI in the same years.',
  workshop: [
    { title: 'Service', facts: ['oil-capacity', 'oil-grade', 'oil-pressure', 'oil-pressure-max', 'coolant-capacity', 'plug-part-number', 'plug-gap', 'compression-pressure', 'fuel-pressure'] },
    { title: 'Toothed belt', note: 'If the belt jumps or breaks, the valves and the pistons can hit each other. Belt, tensioner and coolant pump are usually changed together.', facts: ['belt-interval', 'torque-belt-tensioner', 'torque-cam-pulley', 'torque-crank-bolt', 'torque-pulley', 'torque-coolant-pump', 'torque-belt-guard', 'torque-engine-bracket'] },
    { title: 'Engine block and head', facts: ['torque-head', 'torque-cam-frame', 'torque-cover', 'torque-rod', 'torque-main-bearing', 'torque-flywheel', 'torque-flange', 'torque-oil-pump', 'torque-oil-sprocket'] },
    { title: 'Outside parts', facts: ['torque-drain-plug', 'torque-sump', 'torque-filter-bracket', 'torque-spark-plug', 'torque-coil', 'torque-thermostat', 'torque-coolant-flange', 'torque-intake', 'torque-intake-upper', 'torque-throttle', 'torque-rail', 'torque-manifold', 'torque-heat-shield', 'torque-combi-valve', 'torque-alternator', 'torque-compressor', 'torque-ancillary-bracket'] },
    { title: 'Sensors', facts: ['torque-g28', 'torque-g40', 'torque-g61', 'torque-g71', 'torque-g266', 'torque-probe', 'torque-oil-switch'] },
  ],
  compared: {
    title: 'BSE and BSF compared', codes: ['BSE', 'BSF'], rows: [
      { label: 'Power', facts: ['engine-power', 'engine-power'] },
      { label: 'Compression ratio', facts: ['compression', 'compression'] },
      { label: 'Emission standard', facts: ['emissions-bse', 'emissions-bsf'] },
      { label: 'Secondary air system', facts: ['secondary-air-bse', 'secondary-air-bsf'] },
      { label: 'Exhaust gas recirculation', facts: ['egr', 'egr'] },
      { label: 'Oil jets under the pistons', facts: ['jets-bse', 'jets-bse'] },
    ],
  },
  // No document with the full-load curves was found
  curves: null,
}
