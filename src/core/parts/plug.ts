import { BufferGeometry, Vector3 } from 'three'
import { blend, box, circle, circleLoop, trace } from '../geometry/outline'
import { aim, plug } from '../geometry/pipe'
import { combine, extrude, revolve, sweep } from '../geometry/solid'

/** Spark plug along +y. `low` is the bottom of the cylinder head, the tip reaches 9 mm above it. */
export function sparkPlug(low: number): { metal: BufferGeometry; ceramic: BufferGeometry } {
  const seat = low + 31.05
  const metal = combine([
    revolve([[2.6, low + 13.5], [6.2, low + 13.5], [6.95, low + 14.5], [6.95, seat - 0.9], [9.6, seat], [9.6, seat + 7], [7.6, seat + 8], [7.6, seat + 11], [5.05, seat + 12], [5.05, low + 24], [2.6, low + 22]], 'y', { segments: 40, finish: 0.8 }),
    extrude([{ outer: circleLoop(0, 0, 9.4, 6), holes: [circleLoop(0, 0, 5.05, 32)] }], 'y', seat + 2, seat + 9, { chamferStart: 0.5, chamferEnd: 0.8, finish: 1 }),
    // Earth electrode
    sweep([new Vector3(5.4, low + 14, 0), new Vector3(5.5, low + 11, 0), new Vector3(4.6, low + 9.4, 0), new Vector3(0, low + 9.2, 0)], 0.9, 10, 1),
    // Centre electrode and the terminal on top
    revolve([[0, low + 10.7], [0.8, low + 10.7], [1.2, low + 12], [1.2, low + 20], [0, low + 20]], 'y', { segments: 16, finish: 1 }),
    revolve([[0, seat + 37.05], [3, seat + 37.05], [3, seat + 44], [2, seat + 45], [0, seat + 45]], 'y', { segments: 24, finish: 1 }),
  ])
  const ceramic = revolve([[1.25, low + 12.5], [2.2, low + 13], [2.5, low + 22], [5, low + 24], [5, seat + 13], [4.6, seat + 15], [4.6, seat + 18], [5, seat + 19], [4.4, seat + 21], [4.4, seat + 37], [0, seat + 37], [0, low + 20.1], [1.25, low + 20.1]], 'y', { segments: 36, finish: 1 })
  return { metal, ceramic }
}
/** Ignition coil that reaches down to the plug, at x = 0. `seat` is the seat of the plug, `y` the top of its well. */
export function ignitionCoil(seat: number, y: number): BufferGeometry {
  return combine([
    revolve([[5.2, seat + 15], [8.5, seat + 14], [9.5, seat + 20], [9.5, y - 26], [11.4, y - 24], [11.4, y], [17, y], [17, y + 6], [0, y + 6], [0, seat + 46], [5.2, seat + 46]], 'y', { segments: 44 }),
    extrude(trace(blend(6, box(-15, 15, -20, 20, 6), circle(0, 24, 7)), [-30, 30, -40, 45], 0.8), 'y', y + 5, y + 28, { chamferStart: 1, chamferEnd: 2.5 }),
    aim(plug(17, 12, 18), [0, y + 17, -19], [0, y + 17, -60]),
  ])
}

