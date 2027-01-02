import { Box3, Vector3 } from 'three'
import type { Mechanics } from '../kit'
import { buildBay } from '../bay'
import { assemble, floorY } from './build'
import type { Shapes } from './build/shapes'
import { chambers, crownAt, exhaustOutlet } from './effects'
import { opening, runs } from './flows'
import { removal } from './removal'

const basis = 'Documented for the BAG.'

export const mechanics = ([one, two, pressure]: readonly [string, string, string]): Mechanics => ({
  assemble: (shapes) => assemble(shapes as Shapes),
  removal, floorY, chambers, crownAt, exhaustOutlets: [exhaustOutlet], runs, opening, best: [0.74, 0.46, 0.9], intake: -1, buildBay: () => buildBay('#8b949b'),
  surroundings: new Box3(new Vector3(-520, 60, -560), new Vector3(640, 700, 430)),
  flows: {
    groups: [
      {
        title: 'Coolant', flow: 'coolant', states: [
          { label: `Below ${one}`, text: `Both thermostats are closed. Coolant goes through the head, the oil cooler and the heater. It stands still around the cylinders. ${basis}`, state: { thermostats: [0, 0] } },
          { label: `${one} to ${two}`, text: `Thermostat one is open. Coolant from the head goes to the radiator. It still stands around the cylinders. ${basis}`, state: { thermostats: [1, 0] } },
          { label: `Above ${two}`, text: `Both thermostats are open. Coolant also flows around the cylinders and to the radiator. ${basis}`, state: { thermostats: [1, 1] } },
        ],
      },
      {
        title: 'Oil pressure', flow: 'oil', states: [
          { label: `Below ${pressure}`, text: `The spring holds the control ring. The pump delivers as much as it can. ${basis}`, state: { oilControl: 0 } },
          { label: `Above ${pressure}`, text: `The oil pushes the control ring against its spring. The pump delivers less. ${basis}`, state: { oilControl: 1 } },
        ],
      },
    ],
    note: 'Dotted oil lines are drillings that this model does not have. Their way is estimated.',
  },
})
