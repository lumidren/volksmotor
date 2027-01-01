import {
  AlwaysStencilFunc, BackSide, Box3, DecrementWrapStencilOp, DoubleSide, FrontSide, IncrementWrapStencilOp, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial,
  MeshStandardMaterial, NotEqualStencilFunc, Object3D, PlaneGeometry, ReplaceStencilOp, Vector3, type Camera, type Material, type Scene, type WebGLRenderer,
} from 'three'
import { clipInHardware, clipWhile, wantClipping } from './clip'
import { cutColour, cuttingPlane, material, type SurfaceName } from './materials'
import { meshesOf, type EngineModel, type EnginePart } from './model'

export type CutAxis = 'x' | 'y' | 'z'
export interface Cut {
  axis: CutAxis
  /** Position of the plane in millimetres */
  at: number
  /** Which side is taken away: 1 removes the positive side */
  side: 1 | -1
}

/**
 * Cuts the engine with a plane and fills every cut face.
 *
 * For each group of parts the stencil buffer counts how many solids lie behind
 * the plane at each pixel. Where the count is not zero the plane is inside
 * metal, and a flat face is drawn there. This also works while parts move.
 */
export class Section {
  readonly plane = cuttingPlane
  private readonly planes = [this.plane]
  private readonly faces = new Object3D()
  /** For every mesh: its two counters, the cut face of its group and its two looks */
  private readonly members: { mesh: Mesh; counters: Mesh[]; face: Mesh; plain: Material; clipped: Material }[] = []
  private readonly faceBoxes = new Map<Mesh, Box3>()
  private readonly owned: { dispose(): void }[] = []
  private cut: Cut | null = null

  constructor(
    scene: Object3D,
    private readonly model: EngineModel,
  ) {
    const groups = [...new Set(model.parts.map((p) => p.cutGroup))]
    const count = (side: typeof BackSide | typeof FrontSide) => {
      const op = side === BackSide ? IncrementWrapStencilOp : DecrementWrapStencilOp
      const m = wantClipping(new MeshBasicMaterial({
        side, colorWrite: false, depthWrite: false, depthTest: false, clippingPlanes: this.planes,
        stencilWrite: true, stencilFunc: AlwaysStencilFunc, stencilFail: op, stencilZFail: op, stencilZPass: op,
      }))
      m.onBeforeCompile = clipInHardware
      m.customProgramCacheKey = () => 'counter'
      return m
    }
    const back = count(BackSide)
    const front = count(FrontSide)
    const sheet = new PlaneGeometry(1, 1)
    this.owned.push(back, front, sheet)

    groups.forEach((group, i) => {
      const members = model.parts.filter((p) => p.cutGroup === group)
      const fill = new MeshStandardMaterial({
        color: cutColour(members[0]!.surface), metalness: 0.1, roughness: 0.75, side: DoubleSide,
        stencilWrite: true, stencilRef: 0, stencilFunc: NotEqualStencilFunc,
        stencilFail: ReplaceStencilOp, stencilZFail: ReplaceStencilOp, stencilZPass: ReplaceStencilOp,
      })
      hatch(fill, i)
      const face = new Mesh(sheet, fill)
      face.renderOrder = i + 0.2
      face.receiveShadow = true
      face.raycast = () => undefined
      face.onAfterRender = (renderer: WebGLRenderer) => renderer.clearStencil()
      this.faces.add(face)
      this.faceBoxes.set(face, new Box3())
      for (const mesh of members.flatMap(meshesOf)) {
        const counters = [back, front].map((m) => {
          const counter = copyOf(mesh, m)
          counter.renderOrder = i + 0.1
          counter.visible = false
          counter.raycast = () => undefined
          clipWhile(counter, () => true)
          mesh.add(counter)
          return counter
        })
        const plain = mesh.material as Material
        const clipped = material(plain.name as SurfaceName, true)
        clipWhile(mesh, () => mesh.material === clipped)
        this.members.push({ mesh, counters, face, plain, clipped })
      }
      this.owned.push(fill)
    })
    for (const mesh of model.parts.flatMap(meshesOf)) mesh.renderOrder = groups.length + 1
    this.faces.visible = false
    scene.add(this.faces)
  }

  get current(): Cut | null {
    return this.cut
  }

  set(cut: Cut | null): void {
    const was = this.cut !== null
    this.cut = cut
    const on = cut !== null
    if (on) {
      this.plane.normal.set(0, 0, 0)
      this.plane.normal[cut.axis] = -cut.side
      this.plane.constant = cut.at * cut.side
      for (const face of this.faces.children) {
        // The face looks towards the side that was taken away
        face.position.set(0, 0, 0)
        face.lookAt(new Vector3().setComponent('xyz'.indexOf(cut.axis), cut.side))
      }
    }
    if (on === was) return
    this.faces.visible = on
    if (on) return
    for (const m of this.members) {
      for (const c of m.counters) c.visible = false
      if (m.mesh.material === m.clipped) m.mesh.material = m.plain
    }
  }

  /** Gives every mesh its usual material back, before another view changes them. */
  usePlain(): void {
    for (const { mesh, plain, clipped } of this.members) if (mesh.material === clipped) mesh.material = plain
  }

  /** Prepares the shaders for the first cut, so that it does not stutter. */
  async prepare(renderer: WebGLRenderer, scene: Scene, camera: Camera): Promise<void> {
    for (const { mesh, plain, clipped } of this.members) if (mesh.material === plain) mesh.material = clipped
    const done = renderer.compileAsync(scene, camera)
    if (!this.cut) this.usePlain()
    await done
  }

  /** Leaves out the cut faces of some parts, such as those shown as glass. */
  hideFaces(hidden: ((part: EnginePart) => boolean) | null): void {
    this.bare = new Set(hidden ? this.model.parts.filter(hidden).flatMap(meshesOf) : [])
  }
  private bare = new Set<Mesh>()

  /**
   * Call before drawing. Only solids that the plane goes through need counting,
   * and what lies completely on the removed side need not be drawn at all.
   */
  update(): void {
    const { cut } = this
    if (!cut) return
    for (const [face, box] of this.faceBoxes) {
      face.visible = false
      box.makeEmpty()
    }
    for (const { mesh, counters, face, plain, clipped } of this.members) {
      if (!mesh.visible) continue
      const box = worldBox(mesh)
      const [low, high] = [box.min[cut.axis], box.max[cut.axis]]
      const crossed = low < cut.at && high > cut.at
      const filled = crossed && !this.bare.has(mesh)
      for (const c of counters) c.visible = filled
      if (mesh.material === plain || mesh.material === clipped) mesh.material = crossed ? clipped : plain
      if (filled) this.faceBoxes.get(face)!.union(box)
      if (!crossed && (cut.side === 1 ? low >= cut.at : high <= cut.at)) mesh.visible = false
    }
    // Each cut face is only as large as the parts it belongs to
    for (const [face, box] of this.faceBoxes) {
      if (box.isEmpty()) continue
      face.visible = true
      box.getCenter(face.position).setComponent('xyz'.indexOf(cut.axis), cut.at)
      const size = box.getSize(extent)
      const [wide, tall] = cut.axis === 'x' ? [size.z, size.y] : cut.axis === 'y' ? [Math.max(size.x, size.z), Math.max(size.x, size.z)] : [size.x, size.y]
      face.scale.set(wide + 2, tall + 2, 1)
    }
  }

  dispose(): void {
    this.set(null)
    for (const o of this.owned) o.dispose()
    for (const { counters } of this.members) for (const c of counters) c.removeFromParent()
    this.faces.removeFromParent()
  }

  get engine(): EngineModel {
    return this.model
  }
}

const own = new Matrix4()
const extent = new Vector3()
const one = new Box3()
const whole = new Box3()

/** Box around a mesh or all its copies, in world space. Valid until the next call. */
export function worldBox(mesh: Mesh): Box3 {
  mesh.updateWorldMatrix(true, false)
  const box = mesh.geometry.boundingBox!
  if (!(mesh instanceof InstancedMesh)) return whole.copy(box).applyMatrix4(mesh.matrixWorld)
  whole.makeEmpty()
  for (let i = 0; i < mesh.count; i++) {
    mesh.getMatrixAt(i, own)
    whole.union(one.copy(box).applyMatrix4(own))
  }
  return whole.applyMatrix4(mesh.matrixWorld)
}

/** Same shape in the same place, with another material. */
function copyOf(mesh: Mesh, m: MeshBasicMaterial): Mesh {
  if (!(mesh instanceof InstancedMesh)) return new Mesh(mesh.geometry, m)
  const copy = new InstancedMesh(mesh.geometry, m, mesh.count)
  copy.instanceMatrix = mesh.instanceMatrix
  copy.frustumCulled = false
  return copy
}

/** Fine section lines, at a different angle for each group, as on a technical drawing. */
function hatch(m: MeshStandardMaterial, index: number): void {
  const angle = [0.785, -0.785, 1.2, -1.2, 0.35, -0.35][index % 6]! + index * 0.03
  const gap = index === 0 ? 5 : 3.2
  m.onBeforeCompile = (shader) => {
    shader.uniforms['hatchLine'] = { value: [Math.cos(angle), Math.sin(angle), gap] }
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vSheet;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvec3 onPlane = (modelMatrix * vec4(position, 1.0)).xyz;\nvSheet = vec2(dot(onPlane, normalize(modelMatrix[0].xyz)), dot(onPlane, normalize(modelMatrix[1].xyz)));')
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vSheet;\nuniform vec3 hatchLine;')
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float across = dot(vSheet, hatchLine.xy) / hatchLine.z;
        float soft = fwidth(across);
        float line = 1.0 - smoothstep(0.07, 0.07 + soft * 1.5, abs(fract(across) - 0.5));
        diffuseColor.rgb *= 1.0 - 0.3 * line * clamp(1.0 - soft * 1.6, 0.0, 1.0);`,
      )
  }
  m.customProgramCacheKey = () => 'hatch'
}
