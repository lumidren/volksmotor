import type { Run } from '../../../core/flows'
import type { Spot } from '../../../core/geometry/pipe'
import { engineLine, feedEnd, filter as F, pump as U, returnLine, supplyLine, x, y, z } from '../build/layout'

/** Pump, filter and tank are closed solids in this model, so the way through them is not open */
const through = /^fuel-(tank|pump|filter)$/
const pumpAt = (h: number): Spot => [x(U.u), y(h), z(U.s)]
/** Way of the fuel: out of the tank, through the filter to the engine, and what the regulator lets go back again */
export const runs: readonly Run[] = [
  { flow: 'fuel', through, path: [pumpAt(204), pumpAt(260), pumpAt(340), [x(U.u + 12), y(380), z(U.s - 8)], ...supplyLine, [x(-409), y(F.h), z(F.to - 12)], [x(F.u - 6), y(F.h), z(F.to - 30)], [x(F.u), y(F.h), z(F.from + 30)], ...engineLine(feedEnd)] },
  { flow: 'fuel', through, path: [[x(F.u - 4), y(F.h - 4), z(F.to - 46)], [x(F.u + 10), y(F.h - 2), z(F.to - 26)], [x(-388), y(F.h), z(F.to)], ...returnLine, [x(-250), y(380), z(3004)], [x(-252), y(300), z(3006)]] },
]
