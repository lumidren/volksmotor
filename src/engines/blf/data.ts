import type { DataSpec } from '../kit'

/** What the engine data page shows, by fact id. */
export const data: DataSpec = {
  core: ['layout', 'displacement', 'bore', 'stroke', 'compression', 'engine-power', 'engine-power-speed', 'engine-torque', 'engine-torque-speed', 'firing-order', 'engine-control', 'cam-drive', 'block-material', 'head-material', 'idle-speed', 'governed-speed', 'redline', 'emissions', 'weight'],
  cars: ['car-golf-5', 'car-golf-plus', 'car-jetta-5', 'car-passat-b6', 'car-touran', 'car-eos', 'car-audi-a3', 'car-octavia-2'],
  carWarning: 'Check the engine code on the car. The BAG and BLP were sold in some of the same models and years.',
  // Read by eye from the full-load graph on page 5 of the training document, for the BAG
  curves: {
    source: 'ssp296', note: 'Read from VW’s graph for the BAG, approximate.', start: 4000, kwTop: 90, nmTop: 180,
    points: [
      [1000, 12, 114.5], [1500, 20.5, 130], [2000, 29, 138], [2500, 38, 144], [3000, 45.5, 144], [3500, 54.5, 149],
      [4000, 65, 155], [4500, 70.7, 150], [5000, 78, 148.5], [5500, 83, 144], [5800, 85, 140], [6000, 84.3, 135],
    ],
  },
  // null where nothing was found
  compared: {
    title: 'BAG, BLP and BLF compared', codes: ['BAG', 'BLP', 'BLF'],
    rows: [
      { label: 'Power', facts: ['engine-power', 'engine-power', 'engine-power'] },
      { label: 'Combustion', facts: ['combustion-bag', 'combustion-bag', 'combustion-blf'] },
      { label: 'Fuel', facts: ['fuel-bag', 'fuel-bag', 'fuel-blf'] },
      { label: 'Exhaust temperature sender', facts: [null, null, 'exhaust-temp-sender-blf'] },
      { label: 'Sensor after the second catalyst', facts: [null, null, 'nox-sender-blf'] },
      { label: 'Low fuel pressure sender', facts: [null, 'fuel-sender-low', 'fuel-sender-low'] },
    ],
  },
  workshop: [
    { title: 'Service', facts: ['oil-capacity', 'oil-grade', 'oil-pressure-min', 'coolant-capacity', 'plug-part-number', 'plug-gap', 'plug-interval', 'compression-pressure'] },
    { title: 'Crankshaft pulley bolt', note: 'Two bolt types exist, with very different values. Look at the bolt head: a plain head is the solid type, a hole drilled in the head marks the other type. Never use one value for the other bolt.', facts: ['torque-crank-bolt-solid', 'torque-crank-bolt-drilled'] },
    { title: 'Timing drive', facts: ['torque-cam-adjuster', 'torque-exhaust-sprocket', 'torque-oil-pump-sprocket'] },
    { title: 'Engine block and head', facts: ['torque-head', 'head-bolt-order', 'torque-cam-housing', 'torque-rod-m7', 'torque-rod-m8', 'torque-flywheel', 'torque-main-bearing', 'main-cap-warning'] },
    { title: 'Outside parts', facts: ['torque-drain-plug', 'torque-filter-cap', 'torque-sump', 'torque-spark-plug', 'torque-coolant-pump', 'torque-coolant-pulley', 'torque-fuel-pump', 'torque-fuel-line'] },
    { title: 'Sensors', facts: ['torque-g28', 'torque-g39', 'torque-g61', 'torque-g247'] },
  ],
}
