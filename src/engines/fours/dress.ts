import type { Spot } from '../../core/geometry/pipe'
import { combine } from '../../core/geometry/solid'
import { cable, conduit, connector, dipstick, holder } from '../../core/parts/dress'
import type { Four } from './layout'

/** Cables and dipstick of a four-cylinder turbo engine. Their ways are estimates. `plug` is the height of the plugs on the coils, `end` where the cables go down at the gearbox end. */
export function fourDress(L: Four, at: { plug: number; end: number; foot: Spot; before: readonly Spot[]; hall?: Spot; pressure?: Spot }) {
  const { plug: y, end: x } = at
  const wiringCoils = () => combine([
    conduit([[-150, y, -68], [-90, y, -68], [0, y, -68], [90, y, -68], [176, y, -68], [204, y + 1, -54], [x - 14, y - 2, -14], [x, y - 16, 22], [x + 2, 360, 50], [x, 326, 72], [x - 4, 292, 98], [x - 14, 264, 126]], 5.2),
    ...L.cylinders.flatMap((c) => [connector([L.cylinderX(c), y, -37.2], [L.cylinderX(c), y, -90]), cable([[L.cylinderX(c), y, -55], [L.cylinderX(c) + 3, y, -66]], 3)]),
    ...[-22, 66].map((h) => holder([h, y, -68], 'x', 5.5)),
    ...(at.hall ? [connector(at.hall, [at.hall[0], 900, at.hall[2]], 15, 11), cable([[at.hall[0], at.hall[1] + 18, at.hall[2]], [at.hall[0] + 6, at.hall[1] + 26, at.hall[2] - 6], [x - 8, y - 2, 20], [x - 1, y - 16, 21]], 2.7)] : []),
  ])
  const wiringFront = () => combine([
    conduit([[x - 18, 252, 138], [x - 30, 236, 156], [200, 222, 172], [150, 214, 186], [112, 205, 197], [92, 196, 205]], 4.8),
    connector([62.4, 193, 207], [200, 193, 207], 22, 13), cable([[80, 193, 207], [94, 196, 205]], 4),
    holder([150, 214, 186], 'x', 5.3),
    ...(at.pressure ? [connector(at.pressure, [at.pressure[0], at.pressure[1], 900], 13, 10), cable([[at.pressure[0], at.pressure[1], at.pressure[2] + 18], [at.pressure[0], at.pressure[1] + 12, at.pressure[2] + 26], [at.pressure[0] + 2, 150, 244], [at.pressure[0] + 4, 196, 206], [at.pressure[0] + 6, 208, 191]], 2.7)] : []),
  ])
  const dip = dipstick([at.foot, [at.foot[0], at.foot[1], at.foot[2] + 5], [at.foot[0], at.foot[1], at.foot[2] + 10], ...at.before, [-79, 214, 256], [-78, 300, 262], [-75, 370, 240], [-73, 400, 222]], 0.3)
  return { wiringCoils, wiringFront, dipstickTube: dip.guide, dipstick: dip.stick }
}
