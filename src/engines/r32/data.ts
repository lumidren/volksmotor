import type { DataSpec } from '../kit'

/** What the engine data page shows, by fact id. */
export const data: DataSpec = {
  core: ['layout', 'displacement', 'bore', 'stroke', 'v-angle', 'crank-offset', 'compression', 'engine-power', 'engine-power-speed', 'engine-torque', 'engine-torque-speed', 'engine-control', 'cam-control', 'firing-order', 'fuel', 'emissions', 'egr', 'secondary-air', 'sensors-count', 'weight', 'idle-speed', 'redline', 'built'],
  cars: ['car-golf-5', 'car-a3', 'car-tt', 'car-eos'],
  carWarning: 'Check the engine code on the car. The R32 of the fourth Golf has an earlier 3.2 litre VR6 with another code.',
  // No graph for this code was found
  curves: null,
  compared: null,
  workshop: [
    { title: 'Service', facts: ['oil-capacity', 'oil-grade', 'torque-drain', 'torque-filter-cap', 'torque-filter-drain', 'spark-plug-type', 'plug-gap', 'torque-spark-plug', 'thermostat-opens'] },
    { title: 'Cylinder head and camshafts', facts: ['torque-head', 'camshaft-height', 'torque-caps', 'torque-control-housing', 'torque-adjusters', 'inlet-valve-diameter', 'exhaust-valve-diameter', 'short-valve-length', 'long-valve-length'] },
    { title: 'Chains', facts: ['cam-marks', 'torque-cam-tensioner', 'torque-primary-tensioner', 'torque-guide-rail', 'torque-intermediate', 'torque-cover-low', 'torque-cover-top'] },
    { title: 'Pistons and crankshaft', facts: ['ring-gap-1', 'ring-gap-oil', 'main-journal-diameter', 'crankpin-diameter', 'crank-play', 'main-play', 'rod-play', 'rod-clearance', 'torque-rod'] },
    { title: 'Oil, coolant, intake and exhaust', facts: ['oil-relief', 'oil-pump-play', 'oil-switch', 'torque-oil-switch', 'jet-pressure', 'torque-coolant-pump', 'torque-coolant-pulley', 'torque-intake', 'torque-lambda'] },
  ],
}
