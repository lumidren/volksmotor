import { spring } from '../../../core/geometry/solid'
import { finger, lifter, retainer, valve } from '../../../core/parts/valves'
import { retainerTop, springRoom, type ValveSide } from './layout'

export const buildValve = (v: ValveSide) => valve(v)
export const buildSpring = (v: ValveSide) => spring(9, 2.9, 5.6, springRoom(v) - 0.05)
export const buildRetainer = (v: ValveSide) => retainer(v.stem, retainerTop(v))
export const buildLifter = (v: ValveSide) => lifter(v.drive.pivot[1], 281.3)
export const buildFinger = (v: ValveSide) => finger(v.drive)
