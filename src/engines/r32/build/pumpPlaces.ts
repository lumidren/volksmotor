import { Matrix4 } from 'three'
import type { Point } from '../../../core/geometry/outline'

/** Intermediate shaft, as [z, y], and the upright shaft that it turns. That one leans, and ends in the pump in the sump. */
export const shaftAt: Point = [-126, 153]
export const drive = { x: 209.4, y: 153, z: -104.2, lean: -0.1416, r: 14 }
export const driveAt = new Matrix4().makeTranslation(drive.x, drive.y, drive.z).multiply(new Matrix4().makeRotationX(drive.lean))
/** Distance between the two gears of the pump */
export const gearGap = 30
