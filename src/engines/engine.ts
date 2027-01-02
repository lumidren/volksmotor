import type { Box3, BufferGeometry, Group, Vector3 } from 'three'
import type { Step } from '../core/apart'
import type { Chamber } from '../core/fire'
import type { FlowName, Run } from '../core/flows'
import type { EngineModel, EngineState } from '../core/model'
import type { EngineView } from '../core/engineView'
import type { Car } from '../cars/car'
import type { EngineId } from '../route'
import type { Family, Fault } from './info'
import type { Fact, Source } from './types'

/** What the engine data page shows, by fact id. */
export interface EngineData {
  core: readonly string[]
  cars: readonly string[]
  workshop: Readonly<Record<string, readonly string[]>>
  /** Codes side by side: one fact per code and row, null where nothing was found */
  codes: readonly string[]
  compared: Readonly<Record<string, readonly (string | null)[]>>
  /** Full-load curves, if there is a document that shows them */
  curves: { source: string; points: readonly (readonly [rpm: number, kw: number, nm: number])[] } | null
}

/** Buttons that change what a flow does, such as the temperature of the coolant. */
export interface Switch {
  flow: FlowName
  /** Facts whose values stand on the buttons */
  facts: readonly string[]
  states: readonly Partial<EngineState>[]
}

/** Everything that is needed to draw an engine. Loaded only where WebGL works. */
export interface EngineScene {
  assemble(shapes: Record<string, BufferGeometry>): EngineModel
  floorY: number
  /** Side of the crankshaft that the intake is on: 1 is the front of the car */
  intakeSide: 1 | -1
  removal: readonly Step[]
  runs: readonly Run[]
  opening(gate: string, view: EngineView): number
  switches: readonly Switch[]
  chambers: readonly Chamber[]
  crownAt(cylinder: number, angle: number): number
  exhaustOutlet: { at: Vector3; towards: Vector3 }
  buildBay(): Group
  surroundings: Box3
}

/** Everything about an engine that the pages need. Works without the 3D view. */
export interface Engine {
  id: EngineId
  fact(id: string): Fact
  text(id: string): string
  families: readonly Family[]
  faults: Readonly<Record<string, Fault>>
  partIds: readonly string[]
  sources: readonly Source[]
  data: EngineData
  /** The car around the engine, if there is a model of one */
  car?: () => Promise<Car>
  /** Addresses of the full and the light model */
  model: { full: string; light: string }
  scene(): Promise<EngineScene>
}
