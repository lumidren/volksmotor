import type { DataSpec } from '../kit'

/** What the engine data page shows, by fact id. */
export const data: DataSpec = {
  core: ['layout', 'displacement', 'bore', 'stroke', 'v-angle', 'crank-offset', 'compression', 'engine-power', 'engine-power-speed', 'engine-torque', 'engine-torque-speed', 'injection', 'fuel-pressure-high', 'engine-control', 'cam-drive', 'cam-control', 'block-material', 'crank-material', 'head-material', 'firing-order', 'fuel', 'catalysts', 'weight', 'idle-speed', 'redline'],
  cars: ['car-passat-r36', 'car-passat-b7', 'car-cc'],
  carWarning: 'Check the engine code on the car. The 3.6 litre VR6 was also sold with less power and under other codes, for example BLV.',
  // VW's document has a graph, but for the version with less power
  curves: null,
  compared: null,
  workshop: [
    { title: 'Service', facts: ['oil-capacity', 'oil-grade', 'coolant-capacity', 'thermostat-opens'] },
    { title: 'Fuel system', note: 'The high-pressure side stays under pressure after the engine has stopped. It has to be let off before any pipe is opened.', facts: ['fuel-pressure-low', 'fuel-pressure-high', 'fuel-relief-pressure'] },
    { title: 'Valves', facts: ['inlet-valve-diameter', 'exhaust-valve-diameter', 'inlet-stem-diameter', 'exhaust-stem-diameter', 'valve-spacing'] },
  ],
}
