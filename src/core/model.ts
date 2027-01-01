import type { Mesh, Object3D } from 'three'
import type { SurfaceName } from './materials'

/** What every engine hands to the viewer. Nothing in `core` knows which engine it is. */
export interface EnginePart {
  /** Stable id, such as piston-1 */
  id: string
  mesh: Mesh
  /** Further meshes of the same part, such as the second kind of chain link */
  more?: Mesh[]
  /** Meshes that cannot be seen while the engine is closed */
  hidden?: readonly Mesh[]
  /** Stays solid when castings and covers turn to glass */
  solid?: boolean
  surface: SurfaceName
  /** Parts with the same value share one colour and hatch on a cut face */
  cutGroup: string
}

/** Settings that move parts without turning the engine. */
export interface EngineState {
  /** Inlet camshaft ahead of its basic position, in camshaft degrees */
  advance: number
  /** Opening of each thermostat, 0 to 1 */
  thermostats: readonly [number, number]
  /** How far the oil pump has been turned down, 0 to 1 */
  oilControl: number
  /** Throttle opening, 0 to 1 */
  throttle: number
  /** Intake flaps: 0 open, 1 closed */
  flaps: number
}

export interface EngineModel {
  root: Object3D
  parts: EnginePart[]
  /** Objects that belong to the studio and not to the engine */
  props: Object3D[]
  /**
   * Moves every part to a crank angle from 0 to 720 degrees. `turns` counts full
   * engine cycles, for parts such as the belt drive that do not repeat every cycle.
   */
  pose(crankDegrees: number, state?: Partial<EngineState>, turns?: number): void
  /** Largest value `advance` can have */
  maxAdvance: number
}

export const meshesOf = (part: EnginePart): Mesh[] => [part.mesh, ...(part.more ?? [])]
