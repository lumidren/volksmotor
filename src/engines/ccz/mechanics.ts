import { Box3, Vector3 } from 'three'
import { buildBay } from '../bay'
import { chambersOf, crownAt } from '../fours/flows'
import type { Mechanics } from '../kit'
import { assemble } from './build'
import { layout, ports } from './build/layout'
import { floorY } from './build/places'
import { exhaustEnd } from './build/routes'
import type { Shapes } from './build/shapes'
import { opening, runs } from './flows'
import { removal } from './removal'

export const mechanics = (opens: string): Mechanics => ({
  assemble: (shapes) => assemble(shapes as Shapes),
  removal, floorY, runs, opening, buildBay: () => buildBay('#c8cbcc'),
  chambers: chambersOf(layout, ports), crownAt: crownAt(layout),
  exhaustOutlets: [{ at: new Vector3(...exhaustEnd), towards: new Vector3(0.1, -1, -0.1) }],
  surroundings: new Box3(new Vector3(-520, 60, -560), new Vector3(640, 700, 430)),
  flows: {
    groups: [{
      title: 'Coolant', flow: 'coolant', states: [
        { label: `Below ${opens}`, text: 'The thermostat is closed. Coolant goes through the block and the head, and straight back to the pump. Documented for the CCTA.', state: { thermostats: [0, 0] } },
        { label: `Above ${opens}`, text: 'The thermostat opens. Coolant also goes to the radiator, which cools it. Documented for the CCTA.', state: { thermostats: [1, 0] } },
      ],
    }],
    note: 'Dotted oil lines are drillings that this model does not have. Their way is estimated. The intercooler and the air filter belong to the car, so the air leaves the model and comes back.',
  },
})
