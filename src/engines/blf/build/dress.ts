import { combine } from '../../../core/geometry/solid'
import { cable, conduit, connector, dipstick, holder } from '../../../core/parts/dress'

/** Cable from the alternator along the front, and the dipstick. Their ways are estimates. */
export const buildFrontWiring = () => combine([
  conduit([[-112, 168, 176], [-122, 206, 200], [-142, 262, 182], [-150, 314, 146], [-130, 344, 131], [-60, 350, 130], [40, 350, 130], [120, 348, 130], [160, 334, 131], [180, 306, 128]], 5),
  cable([[-113, 170, 177], [-116, 158, 170], [-124, 152, 164], [-130, 150, 162]], 3.6),
  connector([184, 298, 127], [178, 312, 129], 20, 13), ...[-60, 40, 120].map((x) => holder([x, x > 100 ? 348.4 : 350.2, 130], 'x', 5.3)),
])
const dip = dipstick([[-82, 126, 118], [-82, 126, 124], [-82, 127, 130], [-84, 140, 162], [-86, 176, 228], [-86, 230, 246], [-84, 300, 226], [-80, 372, 176], [-79, 396, 160]], -0.3)
export const buildDipstickTube = dip.guide
export const buildDipstick = dip.stick
