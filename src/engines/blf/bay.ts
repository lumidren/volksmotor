import { CylinderGeometry, TorusGeometry, type Group } from 'three'
import { buildBay as bay } from '../bay'

/** The engine bay, with the connections of the 1.6 FSI. */
export const buildBay = (): Group => bay(({ black, rubber, metal, orange, put, block, pipe, screw }) => {
  // Hoses of the coolant tank
  pipe(rubber, [[-400, 360, -60], [-350, 350, -150], [-250, 420, -290], [120, 440, -330], [280, 360, -230], [262, 300, -150]], 10)
  pipe(rubber, [[-440, 335, -30], [-430, 250, -40], [-400, 170, -90], [-330, 150, -150]], 12)
  // Engine mount at the pulley end
  block(metal, [150, 34, 96], [-392, 214, 0], 12)
  put(rubber, new CylinderGeometry(50, 54, 46, 40), [-440, 244, 0])
  block(metal, [134, 24, 86], [-430, 276, 0], 10)
  for (const z of [-26, 26]) screw([-400, 291, z])
  // Air guide from the front to the cover, and radiator hoses
  block(black, [230, 74, 130], [-70, 452, 330], 24, [0.06, 0, 0])
  block(black, [190, 64, 130], [-78, 452, 220], 26)
  put(rubber, new TorusGeometry(50, 7, 10, 40).scale(1.9, 0.62, 1), [-76, 452, 274])
  pipe(rubber, [[268, 232, 10], [330, 262, 90], [360, 300, 220], [366, 316, 340], [366, 300, 380]], 19)
  pipe(rubber, [[276, 190, -120], [330, 130, 20], [352, 20, 180], [356, -40, 330], [360, -50, 380]], 19)
  // Wiring
  pipe(black, [[560, 440, -120], [420, 404, -60], [330, 396, -40], [262, 400, -46]], 7)
  pipe(black, [[240, 452, -300], [200, 410, -250], [60, 420, -262], [-120, 410, -262]], 8)
  // Oil dipstick
  pipe(metal, [[-60, 120, 96], [-64, 250, 116], [-70, 360, 126]], 5)
  put(orange, new TorusGeometry(15, 4.5, 10, 28), [-71, 380, 128])
})
