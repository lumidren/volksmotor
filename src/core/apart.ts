import { Box3, InstancedMesh, Matrix3, Matrix4, Vector3, type BufferAttribute, type BufferGeometry, type Mesh, type Object3D } from 'three'
import { meshesOf, type EngineModel, type EnginePart } from './model'

export interface Removal {
  /** Direction the part comes off in */
  towards: readonly [number, number, number]
  /** Part that carries this one */
  on: string
  /** Parts that hold it in place */
  needs: readonly string[]
}
export interface Step extends Removal {
  id: string
  /** Where a whole assembly is set down in the end, beside the rest, in millimetres */
  aside?: readonly [number, number, number]
}

/** Space between parts when everything is apart, and between the pieces of a set, in millimetres */
const GAP = 14
const PIECE_GAP = 4
/** Height to which an assembly is lifted on its way aside */
const LIFT = 380
/** How far a part moves when it is taken off on its own, before it disappears */
export const FLIGHT = 75
/** Share of the slider that one part needs to move out */
const WINDOW = 0.22

interface Node {
  part: EnginePart
  towards: Vector3
  on: Node | null
  aside: Vector3
  /** Where it goes from its carrier, once everything is apart */
  offset: Vector3
  from: number
  /** Corners of the boxes that the part's pieces fill during a full cycle */
  boxes: Box3[]
  children: Node[]
}

const ease = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t))

/** Takes the engine apart and puts it back. Distances are worked out so that no two boxes touch. */
export class Apart {
  /** 0 assembled, 1 fully apart */
  amount = 0
  /** Parts taken off one at a time: 0 in place, 1 gone */
  readonly off = new Map<string, number>()
  private readonly nodes = new Map<string, Node>()
  private readonly touched = new Map<Mesh, Vector3>()
  private readonly links = new Map<InstancedMesh, Float32Array>()
  /** For shapes made of loose pieces: how far each piece goes, and the untouched corners */
  private readonly sets = new Map<BufferGeometry, { pieces: Vector3[]; base: Float32Array; owner: Uint16Array; shown: number }>()
  private readonly total = new Vector3()
  /** Box around the engine when everything is apart */
  readonly range = new Box3()

  constructor(
    private readonly model: EngineModel,
    private readonly steps: readonly Step[],
  ) {
    const parts = new Map(model.parts.map((p) => [p.id, p]))
    const order = new Map(steps.map((s, i) => [s.id, i]))
    for (const part of model.parts) {
      const step = steps[order.get(part.id) ?? -1]
      this.nodes.set(part.id, {
        part,
        towards: new Vector3(...(step?.towards ?? [0, 0, 0])).normalize(),
        on: null,
        aside: new Vector3(...(step?.aside ?? [0, 0, 0])),
        offset: new Vector3(),
        from: ((order.get(part.id) ?? 0) / steps.length) * (1 - WINDOW),
        boxes: [],
        children: [],
      })
    }
    for (const s of steps) {
      const node = this.nodes.get(s.id)
      const on = this.nodes.get(s.on)
      if (!node || !on || s.needs.some((n) => !parts.has(n))) throw new Error(`The removal step for ${s.id} names a part that does not exist`)
      node.on = on
      on.children.push(node)
    }
    this.layout()
  }

  /** Works out every distance. Needed again when other detail has been loaded. */
  layout(): void {
    this.restore()
    this.sets.clear()
    for (const n of this.nodes.values()) n.boxes = []
    const { amount } = this
    this.amount = 0
    const shapes = new Map<BufferGeometry, Box3[]>()
    for (const { part } of this.nodes.values()) for (const m of meshesOf(part)) if (!shapes.has(m.geometry)) shapes.set(m.geometry, this.pieceBoxes(m.geometry))
    // Boxes that hold for every position of the crankshaft
    const swept = new Map<Mesh, Box3[]>()
    const now = new Box3()
    const own = new Matrix4()
    for (let angle = 0; angle < 720; angle += 30) {
      this.model.pose(angle, { advance: (angle / 720) * this.model.maxAdvance })
      for (const { part } of this.nodes.values()) {
        for (const mesh of meshesOf(part)) {
          const boxes = shapes.get(mesh.geometry)!
          const chain = mesh instanceof InstancedMesh && part.id.endsWith('-chain')
          if (chain && angle > 0) continue
          mesh.updateWorldMatrix(true, false)
          const copies = mesh instanceof InstancedMesh ? mesh.count : 1
          let list = swept.get(mesh)
          if (!list) swept.set(mesh, (list = Array.from({ length: chain ? copies : boxes.length }, () => new Box3())))
          for (let i = 0; i < copies; i++) {
            own.copy(mesh.matrixWorld)
            if (mesh instanceof InstancedMesh) {
              mesh.getMatrixAt(i, place)
              own.multiply(place)
            }
            boxes.forEach((b, k) => list[chain ? i : k]!.union(now.copy(b).applyMatrix4(own)))
          }
        }
      }
    }
    this.model.pose(0)
    for (const node of this.nodes.values()) {
      if (node.part.id.endsWith('-chain')) {
        // Links swing outwards from the middle of the chain, and the two kinds of link part sideways.
        // A running chain may fill the whole frame, so it counts as one box
        const box = new Box3()
        for (const mesh of meshesOf(node.part)) for (const b of swept.get(mesh)!) box.union(b)
        const middle = box.getCenter(new Vector3())
        node.boxes = [box.clone().expandByScalar(12)]
        for (const k of [1, 2] as const) {
          node.boxes[0]!.min.setComponent(k, middle.getComponent(k) + (node.boxes[0]!.min.getComponent(k) - middle.getComponent(k)) * LINK_SPREAD)
          node.boxes[0]!.max.setComponent(k, middle.getComponent(k) + (node.boxes[0]!.max.getComponent(k) - middle.getComponent(k)) * LINK_SPREAD)
        }
        node.boxes[0]!.min.x -= LINK_SIDE
        continue
      }
      const geometry = node.part.mesh.geometry
      const boxes = swept.get(node.part.mesh)!
      if (boxes.length > 1) {
        // Pieces of one set move apart from each other first. Sets with the same shape share this.
        let set = this.sets.get(geometry)
        if (!set) this.sets.set(geometry, (set = this.newSet(geometry, boxes, node.towards)))
        boxes.forEach((b, k) => b.translate(set.pieces[k]!))
      }
      node.boxes = [...boxes, ...(node.part.more ?? []).flatMap((m) => swept.get(m)!)]
    }
    const roots = [...this.nodes.values()].filter((n) => !n.on)
    this.range.makeEmpty()
    for (const r of roots) for (const b of this.arrange(r)) this.range.union(b)
    this.amount = amount
  }

  /** Places everything a part carries around it. Returns all the boxes, seen from the part. */
  private arrange(node: Node): Box3[] {
    const placed = node.boxes.map((b) => b.clone())
    // Last off sits closest
    for (const child of [...node.children].reverse()) {
      const boxes = this.arrange(child)
      for (const b of boxes) b.translate(child.aside)
      const d = slide(boxes, placed, child.towards, GAP)
      child.offset.copy(child.towards).multiplyScalar(d)
      for (const b of boxes) placed.push(b.translate(child.offset))
    }
    return placed
  }

  private pieceBoxes(g: BufferGeometry): Box3[] {
    const pieces = g.userData['pieces'] as number[] | undefined
    if (!pieces) return [g.boundingBox!.clone()]
    const p = g.getAttribute('position')
    const index = g.getIndex()!
    return pieces.map((from, k) => {
      const box = new Box3()
      for (let i = from; i < (pieces[k + 1] ?? index.count); i++) box.expandByPoint(point.fromBufferAttribute(p, index.getX(i)))
      return box
    })
  }

  private newSet(g: BufferGeometry, boxes: readonly Box3[], towards: Vector3) {
    const starts = g.userData['pieces'] as number[]
    const pieces = starts.map(() => new Vector3())
    const placed: Box3[] = []
    // The piece that is furthest back stays, the others move out of its way
    const back = boxes.map((b, k) => ({ b, k, at: b.getCenter(new Vector3()).dot(towards) })).sort((p, q) => p.at - q.at)
    for (const { b, k } of back) {
      pieces[k]!.copy(towards).multiplyScalar(slide([b], placed, towards, PIECE_GAP))
      placed.push(b.clone().translate(pieces[k]!))
    }
    const position = g.getAttribute('position')
    const index = g.getIndex()!
    const owner = new Uint16Array(position.count)
    starts.forEach((from, k) => {
      for (let i = from; i < (starts[k + 1] ?? index.count); i++) owner[index.getX(i)] = k
    })
    return { pieces, base: new Float32Array(position.array), owner, shown: 0 }
  }

  get closed(): boolean {
    return this.amount === 0 && this.off.size === 0
  }

  /** Puts everything back exactly where the motion left it. Call before the engine is moved. */
  restore(): void {
    for (const [mesh, was] of this.touched) mesh.position.copy(was)
    this.touched.clear()
    for (const [mesh, was] of this.links) (mesh.instanceMatrix.array as Float32Array).set(was)
    this.links.clear()
  }

  /** Moves everything out. Call after the engine was moved. */
  apply(): void {
    this.spreadSets()
    if (this.closed) return
    for (const node of this.nodes.values()) {
      const move = this.offsetOf(node, this.total)
      if (move.lengthSq() > 0) for (const mesh of meshesOf(node.part)) this.shift(mesh, move)
      if (this.amount > 0 && node.part.id.endsWith('-chain')) this.spreadLinks(node)
    }
  }

  /** How far a part is from its place, in world millimetres. */
  offsetOf(node: Node | string, out = new Vector3(), amount = this.amount): Vector3 {
    let n: Node | null | undefined = typeof node === 'string' ? this.nodes.get(node) : node
    out.set(0, 0, 0)
    const gone = n && this.off.get(n.part.id)
    if (n && gone) out.addScaledVector(n.towards, ease(gone) * FLIGHT)
    if (amount > 0) {
      for (; n; n = n.on) {
        const e = ease((amount - n.from) / WINDOW)
        out.addScaledVector(n.offset, e)
        // An assembly is lifted over the rest before it goes sideways
        if (n.aside.x !== 0) {
          out.addScaledVector(n.aside, ease(e * 1.6 - 0.6))
          out.y += Math.sin(Math.PI * e) * LIFT
        }
      }
    }
    return out
  }

  /** Boxes around the parts at some position of the slider. */
  boxesAt(amount: number): Box3[] {
    const by = new Vector3()
    return [...this.nodes.values()].flatMap((n) => {
      this.offsetOf(n, by, amount)
      return n.boxes.map((b) => b.clone().translate(by))
    })
  }

  private shift(mesh: Mesh, move: Vector3): void {
    const parent = mesh.parent as Object3D
    parent.updateWorldMatrix(true, false)
    this.touched.set(mesh, mesh.position.clone())
    turn.setFromMatrix4(parent.matrixWorld).invert()
    mesh.position.add(point.copy(move).applyMatrix3(turn))
  }

  /** Puts the loose pieces back before the shapes are exchanged. */
  forget(): void {
    const { amount } = this
    this.restore()
    this.amount = 0
    this.spreadSets()
    this.amount = amount
    this.sets.clear()
  }

  private spreadSets(): void {
    const far = ease(this.amount * 2)
    for (const [g, set] of this.sets) {
      if (set.shown === far) continue
      set.shown = far
      const position = g.getAttribute('position') as BufferAttribute
      const p = position.array as Float32Array
      p.set(set.base)
      if (far > 0) {
        for (let i = 0; i < set.owner.length; i++) {
          const by = set.pieces[set.owner[i]!]!
          p[i * 3]! += by.x * far
          p[i * 3 + 1]! += by.y * far
          p[i * 3 + 2]! += by.z * far
        }
      }
      position.needsUpdate = true
      g.computeBoundingBox()
      g.computeBoundingSphere()
      g.boundsTree = undefined
    }
  }

  private spreadLinks(node: Node): void {
    const far = ease(this.amount * 1.4)
    const box = new Box3()
    const meshes = meshesOf(node.part) as InstancedMesh[]
    for (const mesh of meshes) for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, place)
      box.expandByPoint(point.setFromMatrixPosition(place))
    }
    const middle = box.getCenter(new Vector3())
    meshes.forEach((mesh, kind) => {
      const m = mesh.instanceMatrix.array as Float32Array
      this.links.set(mesh, m.slice())
      for (let i = 0; i < mesh.count; i++) {
        m[i * 16 + 12]! -= kind * LINK_SIDE * far
        for (const [k, c] of [[13, middle.y], [14, middle.z]] as const) m[i * 16 + k] = c + (m[i * 16 + k]! - c) * (1 + (LINK_SPREAD - 1) * far)
      }
      mesh.instanceMatrix.needsUpdate = true
    })
  }

  /** The part and everything on it, which goes along. */
  carried(id: string): string[] {
    return [id, ...(this.nodes.get(id)?.children ?? []).flatMap((c) => this.carried(c.part.id))]
  }

  carrierOf(id: string): string | null {
    return this.nodes.get(id)?.on?.part.id ?? null
  }

  /** Parts that are still in place and hold this one. */
  blockers(id: string): string[] {
    return (this.steps.find((s) => s.id === id)?.needs ?? []).filter((n) => !this.off.has(n))
  }

}

const LINK_SPREAD = 1.5
const LINK_SIDE = 26
const place = new Matrix4()
const turn = new Matrix3()
const point = new Vector3()

/** Shortest way along a direction after which no moved box touches a placed one. */
function slide(boxes: readonly Box3[], placed: readonly Box3[], towards: Vector3, gap: number): number {
  let d = 0
  // Room is only needed in the direction of travel. Neighbours may stay side by side
  const room = (k: 'x' | 'y' | 'z') => (Math.abs(towards[k]) > 0.3 ? gap : 0.4)
  const [gx, gy, gz] = [room('x') - 1e-6, room('y') - 1e-6, room('z') - 1e-6]
  for (let again = true; again; ) {
    again = false
    for (const b of boxes) {
      for (const p of placed) {
        const by = [towards.x * d, towards.y * d, towards.z * d] as const
        if (
          b.min.x + by[0] >= p.max.x + gx || b.max.x + by[0] <= p.min.x - gx ||
          b.min.y + by[1] >= p.max.y + gy || b.max.y + by[1] <= p.min.y - gy ||
          b.min.z + by[2] >= p.max.z + gz || b.max.z + by[2] <= p.min.z - gz
        ) continue
        // Distance at which one of the sides has come free
        let next = Infinity
        for (const k of ['x', 'y', 'z'] as const) {
          if (towards[k] > 1e-3) next = Math.min(next, (p.max[k] + room(k) - b.min[k]) / towards[k])
          else if (towards[k] < -1e-3) next = Math.min(next, (p.min[k] - room(k) - b.max[k]) / towards[k])
        }
        // Without a direction or with an empty box there is no way out. Better an error than an endless loop
        if (!(next > d) || next === Infinity) throw new Error('A part cannot be moved clear of another one')
        d = next
        again = true
      }
    }
  }
  return d
}
