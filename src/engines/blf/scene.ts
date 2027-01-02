import { Box3, Vector3 } from 'three'
import type { EngineScene } from '../engine'
import { buildBay } from './bay'
import { assemble, floorY } from './build'
import type { Shapes } from './build/shapes'
import { chambers, crownAt, exhaustOutlet } from './effects'
import { opening, runs } from './flows'
import { removal } from './removal'

export const scene: EngineScene = {
  assemble: (shapes) => assemble(shapes as Shapes),
  floorY, removal, runs, opening, chambers, crownAt, exhaustOutlet, buildBay,
  intakeSide: -1,
  switches: [
    { flow: 'coolant', facts: ['thermostat-1-opens', 'thermostat-2-opens'], states: [{ thermostats: [0, 0] }, { thermostats: [1, 0] }, { thermostats: [1, 1] }] },
    { flow: 'oil', facts: ['oil-pressure'], states: [{ oilControl: 0 }, { oilControl: 1 }] },
  ],
  surroundings: new Box3(new Vector3(-520, 60, -560), new Vector3(640, 700, 430)),
}
