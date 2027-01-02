import type { Box3, BufferGeometry, Group, Mesh, Object3D } from 'three'
import type { Run } from '../core/flows'
import type { EnginePart } from '../core/model'
import type { PartInfo } from '../engines/info'
import type { Fact, Source } from '../engines/types'

/** Places in the car that a button leads to. */
export type Focus = 'car' | 'front' | 'rear' | 'fuel' | 'engine'

/** The car as it is drawn. Like an engine, but its parts cannot be taken off. */
export interface CarModel {
  root: Object3D
  parts: EnginePart[]
  /** Parts that turn to glass together with the body */
  clear: ReadonlySet<EnginePart>
  /** Lifts all wheels by `travel` millimetres. `steer` runs from -1, right, to 1, left */
  pose(travel: number, steer: number): void
  /** Largest travel up and down */
  travel: number
  boxes: Readonly<Record<Focus, Box3>>
  runs: readonly Run[]
  /** Height of the road */
  road: number
}

/** The body around it all. Only there when its model lies on this computer. */
export interface CarBody {
  root: Group
  /** Everything that can be seen from outside, the bonnet included */
  shell: Mesh[]
  /** Seats, dashboard and floor */
  inside: Mesh[]
  hood: Group
}

export interface CarScene {
  assemble(shapes: Record<string, BufferGeometry>): CarModel
  loadBody(): Promise<CarBody | null>
  /** What stands around the engine under the bonnet */
  buildBay(): Group
}

/** Everything about a car that the pages need. Works without the 3D view. */
export interface Car {
  /** Facts for the data page, and the title above them */
  data: { title: string; facts: readonly string[] }
  info: ReadonlyMap<string, PartInfo>
  fact(id: string): Fact | undefined
  sources: readonly Source[]
  model: { full: string; light: string }
  scene(): Promise<CarScene>
}
