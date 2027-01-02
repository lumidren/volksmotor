import type { DataSpec } from '../kit'

/** What the engine data page shows, by fact id. */
export const data: DataSpec = {
  core: ['layout', 'displacement', 'bore', 'stroke', 'compression', 'engine-power', 'engine-power-speed', 'engine-torque', 'engine-torque-speed', 'turbo', 'boost', 'block-material', 'head-material', 'engine-control', 'cam-drive', 'firing-order', 'fuel', 'emissions', 'weight', 'idle-speed', 'redline', 'built'],
  cars: ['car-golf-6', 'car-tiguan', 'car-scirocco', 'car-passat', 'car-cc', 'car-jetta', 'car-eos', 'car-beetle', 'car-octavia', 'car-superb', 'car-a3', 'car-tt', 'car-leon'],
  carWarning: 'Check the engine code on the car. The older CAWB and CCTA and the belt-driven BWA were sold in some of the same models.',
  // Read by eye from the full-load graph on page 2 of the training document, for the CCTA. Its two lines fit each other
  curves: {
    source: 'ssp824803', note: 'Read from VW’s graph for the CCTA, approximate. It has the output of the CCZA. No graph for the CCZB was found.', start: 2000, kwTop: 150, nmTop: 300,
    points: [[1000, 18, 171], [1500, 39, 246], [1700, 50, 280], [2000, 59, 280], [2500, 73, 280], [3000, 88, 280], [3500, 103, 280], [4000, 117, 280], [4500, 132, 280], [5000, 147, 280], [5500, 147, 256], [6000, 147, 233], [6600, 143, 207]],
  },
  compared: {
    title: 'CCZA and CCZB compared', codes: ['CCZA', 'CCZB'],
    rows: [
      { label: 'Power', facts: ['engine-power', 'engine-power-cczb'] },
      { label: 'Speed at maximum power', facts: ['engine-power-speed', 'engine-power-speed-cczb'] },
      { label: 'Torque', facts: ['engine-torque', 'engine-torque'] },
      { label: 'Speed at maximum torque', facts: ['engine-torque-speed', 'engine-torque-speed-cczb'] },
    ],
  },
  workshop: [
    { title: 'Service', facts: ['oil-capacity', 'oil-grade', 'thermostat-opens', 'thermostat-full'] },
    { title: 'Sump and coolant pump', facts: ['torque-sump-low', 'torque-sump-high', 'torque-coolant-pump'] },
    { title: 'Pistons, crankshaft and camshafts', facts: ['ring-gap-1', 'ring-gap-oil', 'piston-diameter', 'bore-honed', 'main-journal-diameter', 'crankpin-diameter', 'cam-play'] },
  ],
}
