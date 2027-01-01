import { pumpCam, top, tappetHeight } from './layout'
import { rotors as R, throttle as T } from './outerLayout'

/**
 * Places that both the builders and the moving model need. Kept apart from the
 * builders, so that the browser does not load them.
 */
const flapRise = (303 - 276) / (-152 + 110)
const ringTravel = 0.5
/** The control ring's middle circles the shaft while the ring rolls the other way. */
const ringPlace = (t: number) => ({ z: R.offset * Math.sin(t * ringTravel), y: R.offset * Math.cos(t * ringTravel), turn: -t * 0.12 })
const tappetRest = top.camY + tappetHeight(Math.PI / 2)
const pumpSeat = top.camY + 38.05

export const places = {
  flapShaft: { y: 276 + (-134 + 110) * flapRise, z: -134, from: -188, to: 158 },
  throttleShaft: { x: T.x, y: T.y + 27, z: T.z },
  ringTravel,
  ringPlace,
  /** Room for the control spring between the tab of the ring and the end of its bore */
  springRoomAt: (t: number) => 56 - (ringPlace(t).z + 4.6 + Math.sin(-ringPlace(t).turn) * 38),
  springFoot: 57,
  tappetRest,
  pumpSeat,
  plungerSpringFoot: 6.45,
  plungerSpringRoom: pumpSeat - 6 - (tappetRest + 6.45),
  plungerStroke: pumpCam.lift,
  thermostats: { one: { at: 204.7, length: 32.5 }, two: { at: 202.7, length: 22.5 } },
}
