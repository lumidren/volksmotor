import type { Spot } from '../../../core/geometry/pipe'
import { outerRoutes } from '../../fours/routes'
import { layout as L, ports } from './layout'

export const routes = outerRoutes(L, ports, {
  // The balance shaft runs in the wall of the block, so the lines meet it below and above
  oilFeed: [[14, 150, -190], [40, 84, -140], [44, 62, -108]],
  water: [[-44, 176, -72], [-44, 177, -92], [-16, 200, -122]],
  // The air filter stands beside the engine and belongs to the car
  airHose: [[-100, 310, -200], [-101, 334, -207], [-88, 360, -216], [-52, 376, -222], [2, 380, -224]],
})
export const { turbo, throttle, flapAt, fuelPumpAt, n249At, exhaustEnd, plenum } = routes

/** Coolant on the intake side, from the cylinder head through the block into the pump module */
export const hotWay: Spot[] = [[0, 172, 66], [0, 166, 78], [0, 164, 106]]
