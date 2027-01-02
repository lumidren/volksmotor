import type { Box3, BufferGeometry, Group, Vector3 } from 'three'
import type { Step } from '../core/apart'
import type { EngineView } from '../core/engineView'
import type { Chamber } from '../core/fire'
import type { Run } from '../core/flows'
import type { EngineModel, EngineState } from '../core/model'
import type { Basis, Family, Fault } from './info'
import type { Fact, Source } from './types'

/** What the menu shows. Known before anything of the engine is loaded. */
export interface EngineEntry {
  /** Stays the same for ever, because it is part of the address */
  id: string
  name: string
  code: string
  /** Fact ids whose values the card shows. A test compares them with the facts */
  card: readonly { fact: string; label: string; value: string }[]
  cars: string
  picture: string
  load: () => Promise<EngineKit>
}

export interface DataSpec {
  core: readonly string[]
  cars: readonly string[]
  carWarning: string
  /** Power and torque over speed, or null when no source shows them */
  curves: { source: string; note: string; points: readonly (readonly [rpm: number, kw: number, nm: number])[]; start: number; kwTop: number; nmTop: number } | null
  compared: { title: string; codes: readonly string[]; rows: readonly { label: string; facts: readonly (string | null)[] }[] } | null
  workshop: readonly { title: string; note?: string; facts: readonly string[] }[]
}

/** A switch in the flow controls, such as a coolant temperature. */
export interface FlowState {
  label: string
  text: string
  state: Partial<EngineState>
}
export interface FlowSpec {
  groups: readonly { title: string; flow: 'coolant' | 'oil'; states: readonly FlowState[] }[]
  note: string
}

/** Everything the 3D view needs. Loaded only where WebGL works. */
export interface Mechanics {
  assemble(shapes: Record<string, BufferGeometry>): EngineModel
  removal: readonly Step[]
  floorY: number
  chambers: readonly Chamber[]
  crownAt(cylinder: number, degrees: number): number
  /** Open ends of the exhaust. Without a list, every cylinder uses it */
  exhaustOutlets: readonly { at: Vector3; towards: Vector3; cylinders?: readonly number[] }[]
  /** When the intake flaps or the change-over barrel are closed */
  flapsClosed?: (rpm: number, load: number) => boolean
  runs: readonly Run[]
  opening(gate: string, view: EngineView): number
  flows: FlowSpec
  buildBay(): Group
  /** Direction towards the camera from which the engine is seen first: its best side */
  best?: readonly [number, number, number]
  /** Side of the intake: 1 is the front of the car, which is usual here */
  intake?: 1 | -1
  /** What the view of the engine in the car shows */
  surroundings: Box3
}

/** One engine. Nothing outside its own folder knows more about it than this. */
export interface EngineKit {
  title: string
  facts: readonly Fact[]
  fact(id: string): Fact
  sources: readonly Source[]
  families: readonly Family[]
  faults: Readonly<Record<string, Fault>>
  partIds: readonly string[]
  /** Words that stand for @ in the names of parts, by part id */
  words?: Readonly<Record<string, string>>
  /** What the texts rest on, in words */
  basis: Record<Basis, string>
  data: DataSpec
  /** Speed the engine idles at in the animation */
  idle: number
  /** Cylinders in the order in which they fire */
  order: readonly number[]
  /** Highest speed of the speed control. Not a redline */
  maxRpm: number
  model: { light: string; full: string; shade: string }
  mechanics(): Promise<Mechanics>
}
