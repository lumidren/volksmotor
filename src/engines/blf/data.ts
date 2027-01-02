/** What the engine data page shows, by fact id. */
export const core = ['layout', 'displacement', 'bore', 'stroke', 'compression', 'engine-power', 'engine-power-speed', 'engine-torque', 'engine-torque-speed', 'firing-order', 'engine-control', 'cam-drive', 'block-material', 'head-material', 'idle-speed', 'governed-speed', 'redline', 'emissions', 'weight']
export const cars = ['car-golf-5', 'car-golf-plus', 'car-jetta-5', 'car-passat-b6', 'car-touran', 'car-eos', 'car-audi-a3', 'car-octavia-2']

export const workshop: Record<string, readonly string[]> = {
  service: ['oil-capacity', 'oil-grade', 'oil-pressure-min', 'coolant-capacity', 'plug-part-number', 'plug-gap', 'plug-interval', 'compression-pressure'],
  crankBolt: ['torque-crank-bolt-solid', 'torque-crank-bolt-drilled'],
  timing: ['torque-cam-adjuster', 'torque-exhaust-sprocket', 'torque-oil-pump-sprocket'],
  engine: ['torque-head', 'head-bolt-order', 'torque-cam-housing', 'torque-rod-m7', 'torque-rod-m8', 'torque-flywheel', 'torque-main-bearing', 'main-cap-warning'],
  around: ['torque-drain-plug', 'torque-filter-cap', 'torque-sump', 'torque-spark-plug', 'torque-coolant-pump', 'torque-coolant-pulley', 'torque-fuel-pump', 'torque-fuel-line'],
  sensors: ['torque-g28', 'torque-g39', 'torque-g61', 'torque-g247'],
}

export const codes = ['BAG', 'BLP', 'BLF'] as const
/** Differences between the three codes: fact for the BAG, the BLP and the BLF. null where nothing was found. */
export const compared: Record<string, readonly [bag: string | null, blp: string | null, blf: string | null]> = {
  power: ['engine-power', 'engine-power', 'engine-power'],
  combustion: ['combustion-bag', 'combustion-bag', 'combustion-blf'],
  fuel: ['fuel-bag', 'fuel-bag', 'fuel-blf'],
  exhaustSender: [null, null, 'exhaust-temp-sender-blf'],
  nox: [null, null, 'nox-sender-blf'],
  lowPressureSender: [null, 'fuel-sender-low', 'fuel-sender-low'],
}

/** Read by eye from the full-load graph on page 5 of the training document, for the BAG. */
export const curves = {
  source: 'ssp296',
  points: [
    [1000, 12, 114.5], [1500, 20.5, 130], [2000, 29, 138], [2500, 38, 144], [3000, 45.5, 144], [3500, 54.5, 149],
    [4000, 65, 155], [4500, 70.7, 150], [5000, 78, 148.5], [5500, 83, 144], [5800, 85, 140], [6000, 84.3, 135],
  ] as readonly (readonly [rpm: number, kw: number, nm: number])[],
}
