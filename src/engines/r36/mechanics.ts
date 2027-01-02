import { Box3, Vector3 } from 'three'
import { buildBay } from '../bay'
import type { Mechanics } from '../kit'
import { vrChambers, vrCrownAt } from '../vr6/flows'
import { floorY } from '../vr6/under'
import { assemble } from './build'
import { layout, ports } from './build/layout'
import { airways, injectorOf } from './build/places'
import type { Shapes } from './build/shapes'
import { opening, runs } from './flows'
import { removal } from './removal'

/** `barrel`: speeds between which the flaps in the intake manifold are closed */
export const mechanics = (barrel: readonly [number, number]): Mechanics => ({
  assemble: (shapes) => assemble(shapes as Shapes),
  removal, floorY, runs, opening, best: [0.72, 0.45, 0.9], buildBay: () => buildBay('#33373c', true),
  flapsClosed: (rpm) => rpm > barrel[0] && rpm < barrel[1],
  chambers: vrChambers(layout, ports, (c) => ({ at: new Vector3(...injectorOf(c).at(layout.cylinderX(c), 0)), towards: injectorOf(c).out.clone().negate() })), crownAt: vrCrownAt(layout),
  exhaustOutlets: ([1, 2] as const).map((n) => ({ at: new Vector3(...airways.pipeOf(n).at(-1)!), towards: new Vector3(n === 1 ? 0.08 : -0.08, -1, -0.1), cylinders: layout.cylinders.filter((c) => (n === 1 ? c < 4 : c > 3)) })),
  surroundings: new Box3(new Vector3(-520, 60, -560), new Vector3(640, 760, 430)),
  flows: {
    groups: [{
      title: 'Coolant', flow: 'coolant', states: [
        { label: 'Cold engine', text: 'The thermostat is closed. Coolant goes around the cylinders, through the head, and straight back to the pump.', state: { thermostats: [0, 0] } },
        { label: 'Hot engine', text: 'The thermostat opens. Coolant also goes to the radiator, which cools it.', state: { thermostats: [1, 0] } },
      ],
    }],
    note: 'Dotted oil lines are drillings that this model does not have. Their way is estimated. Fuel comes from the tank of the car. The air filter and the radiator belong to the car, so air and coolant enter and leave the model there.',
  },
})
