import type { DataSpec } from '../kit'

/** What the engine data page shows, by fact id. */
export const data: DataSpec = {
  core: ['layout', 'displacement', 'bore', 'stroke', 'compression', 'engine-power', 'engine-power-speed', 'engine-torque', 'engine-torque-speed', 'turbo', 'boost', 'block-material', 'head-material', 'engine-control', 'combustion', 'cam-drive', 'firing-order', 'fuel', 'emissions', 'weight', 'idle-speed', 'redline', 'built', 'code-place'],
  cars: ['car-octavia', 'car-golf-5', 'car-jetta-5', 'car-passat', 'car-eos', 'car-a3', 'car-tt', 'car-leon'],
  carWarning: 'Check the engine code on the car. The AXX and the later chain-driven CAWB, CCTA and CCZB were sold in some of the same models.',
  // Torque and the top of the power line are read by eye from the full-load graph on page 2 of the training document, for the AXX
  curves: {
    source: 'ssp821503', note: 'Read from VW’s graph for the AXX, approximate. Below 5100 rpm the power is calculated from the torque, because the two lines of the graph do not fit each other exactly there.', start: 2000, kwTop: 150, nmTop: 300,
    points: [[1000, 17, 163], [1500, 37, 237], [1800, 53, 280], [2000, 59, 280], [2500, 73, 280], [3000, 88, 280], [3500, 103, 280], [4000, 117, 280], [4700, 138, 280], [5100, 147, 276], [5500, 147, 260], [6000, 147, 240], [6500, 147, 221], [7000, 144, 201]],
  },
  compared: {
    title: 'AXX and BWA compared', codes: ['AXX', 'BWA'],
    rows: [
      { label: 'Power', facts: ['engine-power-axx', 'engine-power'] },
      { label: 'Speed at maximum power', facts: ['engine-power-speed-axx', 'engine-power-speed'] },
      { label: 'Torque', facts: ['engine-torque-axx', 'engine-torque'] },
      { label: 'Speed at maximum torque', facts: ['engine-torque-speed-axx', 'engine-torque-speed'] },
      { label: 'Compression ratio', facts: ['compression-axx', 'compression'] },
      { label: 'Washer behind the belt sprocket', facts: [null, 'diamond-washer'] },
    ],
  },
  workshop: [
    { title: 'Service', facts: ['oil-capacity', 'oil-grade', 'oil-pressure-2000', 'oil-switch', 'thermostat-opens', 'belt-order'] },
    { title: 'Belt drive', note: 'Turn the engine only when the belt is on. Without it the pistons can hit the valves.', facts: ['torque-tensioner', 'torque-cam-sprocket', 'torque-crank-pulley', 'torque-coolant-pump'] },
    { title: 'Head', facts: ['torque-head', 'torque-frame', 'torque-cover', 'torque-n205', 'torque-intake-studs', 'torque-exhaust-studs'] },
    { title: 'Crankshaft and pistons', facts: ['torque-rod', 'torque-jet-valve', 'crank-play', 'rod-play', 'ring-gap-1', 'ring-gap-oil', 'piston-diameter', 'bore-honed', 'main-journal-diameter', 'crankpin-diameter'] },
    { title: 'Outside parts', facts: ['torque-filter-holder', 'torque-pump-high', 'torque-pump-low', 'torque-relief', 'torque-coolant-pipe'] },
  ],
}
