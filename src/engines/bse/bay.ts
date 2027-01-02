import { CylinderGeometry, TorusGeometry, type Group } from 'three'
import { buildBay as bay } from '../bay'
import { mountSeat as M } from './build/layout'
import { intakeHose, radiatorReturn, spigots } from './build/outerLayout'

/** The engine bay, with the connections of the 1.6 MPI. */
export const buildBay = (own = false): Group => bay(({ black, rubber, metal, put, block, pipe, screw }) => {
  // Box of the air filter beside the engine
  const air = intakeHose[intakeHose.length - 1]!
  // Under the real bonnet there is less room than in the plain bay
  const [low, lid] = own ? [376, 424] : [412, 478]
  block(black, [160, own ? 82 : 92, 214], [337, low, own ? 190 : 214], 14)
  block(black, [168, own ? 30 : 46, 222], [337, lid, own ? 190 : 214], 12)
  for (let i = 0; i < 6; i++) block(black, [120, 6, 8], [337, lid + (own ? 16 : 24), (own ? 112 : 136) + i * 31], 2)
  put(rubber, new TorusGeometry(34, 5, 10, 40), [air[0], air[1], air[2] + 2], [-0.8, 0, 0])
  if (own) pipe(black, [[337, 372, 294], [330, 366, 345], [300, 372, 385]], 24)
  else pipe(black, [[337, 440, 318], [337, 446, 372], [300, 440, 430]], 34)
  // Engine mount at the pulley end
  block(metal, [150, 22, 78], [M.x - 60, M.y + 12, M.z], 9)
  put(rubber, new CylinderGeometry(48, 54, 52, 40), [M.x - 168, M.y - 14, M.z])
  block(metal, [130, 22, 92], [M.x - 166, M.y + 24, M.z], 9)
  for (const dx of [-16, 16]) screw([M.x + dx, M.y + 26, M.z])
  // Radiator hoses, heater hose and the hoses of the coolant tank
  const [, out] = spigots.radiator
  const [, back] = radiatorReturn
  pipe(rubber, [[out[0] - 6, out[1] - 6, out[2] - 5], [256, 288, 52], [290, 296, 150], [350, 312, 300], [366, 306, 372]], 18)
  pipe(rubber, [[back[0] - 14, back[1] + 2, back[2] - 8], [-50, 116, 208], [30, 40, 282], [200, -40, 306], [330, -62, 330], [366, -60, 380]], 19)
  const [, heat] = spigots.heater
  pipe(rubber, [[heat[0] - 4, heat[1] - 3, heat[2] + 8], [238, 276, -76], [280, 300, -210], [290, 300, -424]], 12)
  pipe(rubber, [[-400, 360, -60], [-350, 372, -150], [-250, 420, -290], [120, 440, -330], [280, 380, -290], [282, 306, -230]], 9)
  pipe(rubber, [[-440, 335, -30], [-452, 240, 70], [-390, 110, 190], [-220, 88, 268], [-62, 112, 212]], 11)
  // Cables to the engine
  pipe(black, [[560, 440, -120], [420, 404, -90], [300, 392, -60], [212, 378, 10]], 7)
  pipe(black, [[-380, 436, -330], [-330, 400, -60], [-250, 372, 120], [-170, 340, 246]], 7)
}, own)
