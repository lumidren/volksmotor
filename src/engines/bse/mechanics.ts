import { Box3, Vector3 } from 'three'
import type { Mechanics } from '../kit'
import { buildBay } from './bay'
import { assemble, floorY } from './build'
import type { Shapes } from './build/shapes'
import { chambers, crownAt, exhaustOutlet } from './effects'
import { opening, runs } from './flows'
import { removal } from './removal'

const basis = 'Documented for the BGU, BSE, BSF, CCSA and CMXA.'

export const mechanics = (opens: string): Mechanics => ({
  assemble: (shapes) => assemble(shapes as Shapes),
  removal, floorY, chambers, crownAt, exhaustOutlet, runs, opening,
  buildBay: () => buildBay(),
  intakeSide: 1,
  surroundings: new Box3(new Vector3(-520, 60, -560), new Vector3(640, 700, 430)),
  flows: {
    groups: [
      {
        title: 'Coolant', flow: 'coolant', states: [
          { label: `Below ${opens}`, text: `The thermostat is closed. The pump moves coolant through the block, the head, the oil cooler and the heater, and back along the pipe. ${basis}`, state: { thermostats: [0, 0] } },
          { label: `Above ${opens}`, text: `The thermostat is open. Cooled coolant from the radiator flows in through it to the pump. ${basis}`, state: { thermostats: [1, 0] } },
        ],
      },
    ],
    note: 'Dotted oil lines are drillings that this model does not have. Their way is estimated.',
  },
})
