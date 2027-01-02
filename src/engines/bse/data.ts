import type { EngineData } from '../engine'

/** What the engine data page shows, by fact id. */
export const data: EngineData = {
  core: ['layout', 'displacement', 'bore', 'stroke', 'compression', 'engine-power', 'engine-power-speed', 'engine-torque', 'engine-torque-speed', 'firing-order', 'engine-control', 'injection', 'fuel', 'cam-drive', 'block-material', 'head-material', 'idle-speed', 'governed-speed', 'redline', 'weight'],
  cars: ['car-jetta-5', 'car-golf-5', 'car-golf-6', 'car-golf-plus', 'car-passat-b6', 'car-touran', 'car-caddy', 'car-audi-a3', 'car-octavia-2', 'car-leon-2'],
  workshop: {
    service: ['oil-capacity', 'oil-grade', 'oil-pressure', 'oil-pressure-max', 'coolant-capacity', 'plug-part-number', 'plug-gap', 'compression-pressure', 'fuel-pressure'],
    belt: ['belt-interval', 'torque-belt-tensioner', 'torque-cam-pulley', 'torque-crank-bolt', 'torque-pulley', 'torque-coolant-pump', 'torque-belt-guard', 'torque-engine-bracket'],
    engine: ['torque-head', 'torque-cam-frame', 'torque-cover', 'torque-rod', 'torque-main-bearing', 'torque-flywheel', 'torque-flange', 'torque-oil-pump', 'torque-oil-sprocket'],
    around: ['torque-drain-plug', 'torque-sump', 'torque-filter-bracket', 'torque-spark-plug', 'torque-coil', 'torque-thermostat', 'torque-coolant-flange', 'torque-intake', 'torque-intake-upper', 'torque-throttle', 'torque-rail', 'torque-manifold', 'torque-heat-shield', 'torque-combi-valve', 'torque-alternator', 'torque-compressor', 'torque-ancillary-bracket'],
    sensors: ['torque-g28', 'torque-g40', 'torque-g61', 'torque-g71', 'torque-g266', 'torque-probe', 'torque-oil-switch'],
  },
  codes: ['BSE', 'BSF'],
  compared: {
    power: ['engine-power', 'engine-power'],
    compression: ['compression', 'compression'],
    emissions: ['emissions-bse', 'emissions-bsf'],
    secondaryAir: ['secondary-air-bse', 'secondary-air-bsf'],
    egr: ['egr', 'egr'],
    jets: ['jets-bse', 'jets-bse'],
  },
  // No document with the full-load curves was found
  curves: null,
}
