import type { FlowName } from './core/flows'
import type { Basis } from './engines/info'
import type { EngineId } from './route'

/** Interface text that is about one engine. */
export interface EngineWords {
  title: string
  basis: Readonly<Record<Basis, string>>
  curveNote: string
  carWarning: string
  compare: string
  compared: Readonly<Record<string, string>>
  /** Warnings above a table of workshop data, by its key */
  workNotes: Readonly<Record<string, string>>
  flowBasis: string
  /** Buttons that change the way of a flow. The labels get the values of the facts */
  switches: Partial<Record<FlowName, { title: string; labels: (values: readonly string[]) => readonly string[]; texts: readonly string[] }>>
}
const golf = 'Documented for the Golf 5, which stands on the same platform as the Jetta 5'
const general = 'How such a part works in any engine. Not taken from a document about this engine.'
const engines: Record<EngineId, EngineWords> = {
  blf: {
    title: '1.6 FSI (BLF)',
    basis: { bag: 'Documented for the BAG', vw: 'Documented for the BAG, BLP and BLF', golf, general },
    curveNote: 'Read from VW’s graph for the BAG, approximate.',
    carWarning: 'Check the engine code on the car. The BAG and BLP were sold in some of the same models and years.',
    compare: 'BAG, BLP and BLF compared',
    compared: { power: 'Power', combustion: 'Combustion', fuel: 'Fuel', exhaustSender: 'Exhaust temperature sender', nox: 'Sensor after the second catalyst', lowPressureSender: 'Low fuel pressure sender' },
    workNotes: { crankBolt: 'Two bolt types exist, with very different values. Look at the bolt head: a plain head is the solid type, a hole drilled in the head marks the other type. Never use one value for the other bolt.' },
    flowBasis: 'Documented for the BAG',
    switches: {
      coolant: {
        title: 'Coolant',
        labels: ([one, two]) => [`Below ${one}`, `${one} to ${two}`, `Above ${two}`],
        texts: [
          'Both thermostats are closed. Coolant goes through the head, the oil cooler and the heater. It stands still around the cylinders.',
          'Thermostat one is open. Coolant from the head goes to the radiator. It still stands around the cylinders.',
          'Both thermostats are open. Coolant also flows around the cylinders and to the radiator.',
        ],
      },
      oil: {
        title: 'Oil pressure',
        labels: ([p]) => [`Below ${p}`, `Above ${p}`],
        texts: ['The spring holds the control ring. The pump delivers as much as it can.', 'The oil pushes the control ring against its spring. The pump delivers less.'],
      },
    },
  },
  bse: {
    title: '1.6 MPI (BSE, BSF)',
    basis: { bag: '', vw: 'Documented for the BGU, BSE, BSF, CCSA and CMXA', golf, general },
    curveNote: 'No document with the full-load curves of this engine was found, so none are drawn. The two peaks stand in the core data.',
    carWarning: 'Check the engine code on the car. The Jetta was also sold with the 1.6 FSI in the same years.',
    compare: 'BSE and BSF compared',
    compared: { power: 'Power', compression: 'Compression ratio', emissions: 'Emission standard', secondaryAir: 'Secondary air system', egr: 'Exhaust gas recirculation', jets: 'Oil jets under the pistons' },
    workNotes: { belt: 'If the belt jumps or breaks, the valves and the pistons can hit each other. Belt, tensioner and coolant pump are usually changed together.' },
    flowBasis: 'Documented for the BGU, BSE, BSF, CCSA and CMXA',
    switches: {
      coolant: {
        title: 'Coolant',
        labels: ([opens]) => [`Below ${opens}`, `Above ${opens}`],
        texts: ['The thermostat is closed. The pump moves coolant through the block, the head, the oil cooler and the heater, and back along the pipe.', 'The thermostat is open. Cooled coolant from the radiator flows in through it to the pump.'],
      },
    },
  },
}

/** All interface text. A second language needs only a second file like this one. */
export const strings = {
  engines,
  sides: { intake: 'inlet', inlet: 'inlet', exhaust: 'exhaust', 'thermostat-1': 'cylinder head', 'thermostat-2': 'cylinder block' } as Record<string, string>,
  canvasLabel: '3D model of the engine. Arrow keys turn it, Shift with arrow keys moves it, plus and minus zoom, 0 resets the view. Every part can also be chosen from the part list.',
  loading: 'Loading the engine',
  failed: 'The 3D model did not load. Reload the page to try again. All the information still works.',
  noWebgl: 'This browser cannot show the 3D model. All the information still works.',
  skip: 'Go to the part list',
  nav: { engines: 'Engines', engine: 'Engine', data: 'Engine data', parts: 'Parts', hideParts: 'Hide parts', close: 'Close' },
  views: { title: 'View', start: 'Reset view', front: 'Pulley end', back: 'Flywheel end', intake: 'Intake side', exhaust: 'Exhaust side', top: 'Top' },
  run: {
    start: 'Start engine',
    stop: 'Stop engine',
    pause: 'Pause',
    resume: 'Continue',
    rpm: 'Speed',
    angle: 'Crank angle',
    back: 'Back one degree',
    forward: 'Forward one degree',
    advance: 'Inlet cam advance',
    sound: 'Sound',
    volume: 'Volume',
    still: 'Engine off',
    starting: 'Starter turning',
    stopping: 'Engine stopping',
    paused: (rpm: number) => `${rpm} rpm, paused`,
    real: (rpm: number) => `${rpm} rpm, real speed`,
    slowed: (rpm: number, times: string) => `${rpm} rpm, shown ${times} times slower`,
    fps: (n: number) => `${n} fps`,
  },
  strokes: { title: 'Cylinders', cylinder: (n: number) => `Cylinder ${n}`, power: 'power', exhaust: 'exhaust', intake: 'intake', compression: 'compression' },
  tabs: { run: 'Run', apart: 'Take apart', inside: 'See inside', flows: 'Flows', car: 'Car', view: 'View' },
  apart: {
    slider: 'Take apart',
    together: 'Together',
    full: 'Every piece',
    remove: 'Remove',
    putBack: 'Put back',
    putBackLast: 'Put back last part',
    reset: 'Reset',
    note: 'This order is for viewing. It is not a repair procedure.',
    off: 'This part is off.',
    blocked: 'Something is in the way. Take these off first:',
    count: (n: number) => (n === 0 ? 'Nothing is off' : n === 1 ? '1 part is off' : `${n} parts are off`),
    carried: 'It comes off together with what it carries.',
  },
  inside: { glass: 'X-ray', title: 'Cut open', off: 'Whole', x: 'Across', y: 'Level', z: 'Along', position: 'Position', flip: 'Other side' },
  flows: {
    names: { air: 'Air', fuel: 'Fuel', oil: 'Oil', coolant: 'Coolant', exhaust: 'Exhaust gas' },
    all: 'All',
    none: 'None',
    note: 'The speed of the lines is made up. Air and exhaust gas move only while a valve is open.',
    dotted: 'Dotted oil lines are drillings that this model does not have. Their way is estimated.',
  },
  place: { title: 'Engine', car: 'Whole car', bay: 'Engine bay', alone: 'On its own', note: 'The engine bay is a plain one, drawn to show where the engine sits. It is not measured.' },
  car: {
    show: 'Go to',
    places: { car: 'Whole car', engine: 'Under the bonnet', front: 'Front suspension', rear: 'Rear suspension', fuel: 'Fuel circuit' },
    body: 'Body',
    looks: { solid: 'Solid', clear: 'See-through', off: 'Off' },
    hood: 'Open bonnet',
    flow: 'Show fuel flow',
    travel: 'Wheels up and down',
    steer: 'Steering',
    note: 'Length, width, wheelbase, track and brake discs are documented. The shapes of the links, lines and covers are estimated.',
    noBody: 'The outer body is not part of this page. Length, wheelbase, track and brake discs are documented. The shapes of the links and lines are estimated.',
  },
  effects: 'Flames, spray and smoke are drawn for the eye. They are not measured.',
  list: {
    title: 'Parts',
    search: 'Search parts',
    none: 'No part has this name.',
    found: (n: number) => (n === 1 ? '1 part' : `${n} parts`),
    groups: {
      bottom: 'Block and crankshaft', head: 'Cylinder head', timing: 'Timing', oil: 'Lubrication', cooling: 'Cooling', intake: 'Intake', fuel: 'Fuel', exhaust: 'Exhaust', ignition: 'Ignition', sensors: 'Sensors', ancillaries: 'Belt drive',
      front: 'Front suspension and steering', rear: 'Rear suspension', tank: 'Fuel, from tank to engine', drive: 'Gearbox, shafts and silencers',
    },
  },
  part: {
    code: (c: string) => `Volkswagen code ${c}`,
    what: 'What it does',
    how: 'How it works',
    links: 'Connects to',
    facts: 'Material and dimensions',
    shape: 'Shape and size in this model are estimated, apart from the values listed here.',
    faults: 'Known faults',
    reported: 'Reported by owners and databases',
    work: 'Workshop data',
    sources: 'Sources',
    show: 'Show in the engine',
    showCar: 'Show in the car',
  },
  data: {
    title: 'Engine data',
    core: 'Core data',
    curves: 'Power and torque',
    power: 'Power',
    torque: 'Torque',
    speed: 'Speed',
    table: 'Show as a table',
    curveLabel: 'The values are in the table below.',
    at: (v: number, unit: string, rpm: number) => `${v} ${unit} at ${rpm} rpm`,
    cars: 'Cars with this engine',
    car: 'The car in this model: Jetta 5',
    faults: 'Known faults',
    workshop: 'Workshop data',
    work: { service: 'Service', belt: 'Toothed belt', crankBolt: 'Crankshaft pulley bolt', timing: 'Timing drive', engine: 'Engine block and head', around: 'Outside parts', sensors: 'Sensors' },
  },
  facts: { source: 'Source', unconfirmed: 'Not confirmed', documentedFor: (codes: string) => `Documented for the ${codes}` },
  trust: { A: 'VW document or two sources', B: 'One trade source', C: 'General database or forum', estimated: 'Estimated, not a specification', unconfirmed: 'Not confirmed' },
  workshop: 'Check every value in the official workshop manual before you work on the car.',
  footer: 'Independent project. Not affiliated with or endorsed by Volkswagen.',
} as const
