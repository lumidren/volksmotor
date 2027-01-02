import { BufferGeometry, CatmullRomCurve3, Float32BufferAttribute, Mesh, ShaderMaterial, TubeGeometry, Vector3, Color, type Object3D } from 'three'
import type { EngineView, Extra } from './engineView'

export type FlowName = 'air' | 'fuel' | 'oil' | 'coolant' | 'exhaust'

export interface Run {
  flow: FlowName
  /** Way of the flow, in the order in which it moves */
  path: readonly (readonly [number, number, number])[]
  /** What opens it. Runs without a gate always move. */
  gate?: string
  /** Passage that the model does not have. Drawn as dots, and the page says so */
  unseen?: boolean
  /** Solid parts that the flow passes through on purpose, such as filter paper */
  through?: RegExp
}

/** Each flow has its own colour and its own line, so that colour alone never decides. Dash, gap and second dash in millimetres. */
export const styles: Record<FlowName, { colour: string; dash: readonly [number, number, number]; width: number }> = {
  air: { colour: '#8fc7e8', dash: [22, 12, 0], width: 3.4 },
  fuel: { colour: '#e0705f', dash: [5, 7, 0], width: 2.2 },
  oil: { colour: '#c7a27a', dash: [30, 6, 0], width: 2.6 },
  coolant: { colour: '#5fbf8f', dash: [14, 5, 4], width: 3.2 },
  exhaust: { colour: '#b9bdc4', dash: [10, 10, 0], width: 3.8 },
}

const curveOf = (path: Run['path']) => new CatmullRomCurve3(path.map((p) => new Vector3(...p)), false, 'centripetal')

/** Points along a run, close enough together for tests. */
export const pointsAlong = (run: Run, step: number): Vector3[] => {
  const c = curveOf(run.path)
  return c.getSpacedPoints(Math.max(1, Math.round(c.getLength() / step)))
}

export interface FlowStage {
  /** Thickness and length of the marks, for looking from further away */
  scale: number
  /** The flows can be seen at this moment */
  open(view: EngineView): boolean
  /** Makes them visible */
  enter(view: EngineView): void
}
const inEngine: FlowStage = {
  scale: 1, open: (view) => view.engineOpen,
  enter(view) {
    // Nothing of a flow can be seen from outside
    if (view.apartAmount > 0) view.setApart(0)
    if (view.section.current === null) view.setGlass(true)
  },
}

/** Moving lines for everything that flows through the engine. One drawing for each kind. */
export class Flows implements Extra {
  readonly on = new Set<FlowName>()
  private readonly meshes = new Map<FlowName, Mesh<BufferGeometry, ShaderMaterial>>()
  private readonly gates: string[]
  private readonly moved: Float32Array

  constructor(
    root: Object3D,
    runs: readonly Run[],
    /** How far each gate is open, 0 to 1, at this moment */
    private readonly opening: (gate: string, view: EngineView) => number,
    /** How the flows are shown: in the engine, unless something else is given */
    private readonly stage: FlowStage = inEngine,
  ) {
    this.gates = ['', ...new Set(runs.flatMap((r) => r.gate ?? []))]
    this.moved = new Float32Array(this.gates.length)
    for (const flow of Object.keys(styles) as FlowName[]) {
      const own = runs.filter((r) => r.flow === flow)
      const position: number[] = []
      const normal: number[] = []
      const data: number[] = []
      for (const run of own) {
        const curve = curveOf(run.path)
        const length = curve.getLength()
        const segments = Math.max(4, Math.round(length / 5))
        const tube = new TubeGeometry(curve, segments, this.stage.scale * styles[flow].width * (run.unseen ? 0.6 : 1), 7).toNonIndexed()
        const uv = tube.getAttribute('uv')
        position.push(...tube.getAttribute('position').array)
        normal.push(...tube.getAttribute('normal').array)
        for (let i = 0; i < uv.count; i++) data.push(uv.getX(i) * length, this.gates.indexOf(run.gate ?? ''), run.unseen ? 1 : 0)
        tube.dispose()
      }
      const g = new BufferGeometry()
      g.setAttribute('position', new Float32BufferAttribute(position, 3))
      g.setAttribute('normal', new Float32BufferAttribute(normal, 3))
      g.setAttribute('data', new Float32BufferAttribute(data, 3))
      const n = this.gates.length
      const mesh = new Mesh(g, new ShaderMaterial({
        transparent: true, depthTest: false, depthWrite: false,
        uniforms: { colour: { value: new Color(styles[flow].colour).convertLinearToSRGB() }, dash: { value: styles[flow].dash.map((d) => d * this.stage.scale) }, moved: { value: this.moved }, open: { value: new Float32Array(n) } },
        vertexShader: `attribute vec3 data; uniform float moved[${n}], open[${n}]; varying float s, lit, dots, shade;
          void main() {
            int gate = int(data.y + 0.5);
            s = data.x - moved[gate]; lit = open[gate]; dots = data.z;
            vec4 v = modelViewMatrix * vec4(position, 1.0);
            shade = 0.62 + 0.38 * abs(dot(normalize(normalMatrix * normal), normalize(-v.xyz)));
            gl_Position = projectionMatrix * v;
          }`,
        fragmentShader: `uniform vec3 colour, dash; varying float s, lit, dots, shade;
          void main() {
            float whole = dots > 0.5 ? 9.0 : dash.x + dash.y + (dash.z > 0.0 ? dash.z + dash.y : 0.0);
            float at = mod(s, whole), soft = fwidth(s);
            float first = dots > 0.5 ? 3.0 : dash.x;
            float mark = smoothstep(0.0, soft, at) * (1.0 - smoothstep(first - soft, first, at));
            if (dash.z > 0.0 && dots < 0.5) mark = max(mark, smoothstep(0.0, soft, at - dash.x - dash.y) * (1.0 - smoothstep(dash.z - soft, dash.z, at - dash.x - dash.y)));
            float a = mix(0.16, 1.0, mark) * mix(0.28, 1.0, lit);
            gl_FragColor = vec4(colour * shade, a);
          }`,
      }))
      mesh.visible = false
      mesh.frustumCulled = false
      mesh.renderOrder = 980
      mesh.raycast = () => undefined
      root.add(mesh)
      this.meshes.set(flow, mesh)
    }
  }

  set(flow: FlowName, on: boolean, view: EngineView): void {
    if (on) this.on.add(flow)
    else this.on.delete(flow)
    if (on) this.stage.enter(view)
    view.stage.invalidate()
  }

  update(view: EngineView, seconds: number): boolean {
    if (this.on.size > 0 && !this.stage.open(view)) {
      // Someone closed the engine, so the flows end as well
      this.on.clear()
      view.changed()
    }
    const show = this.on.size > 0 && view.apart.amount === 0
    for (const [flow, mesh] of this.meshes) mesh.visible = show && this.on.has(flow)
    if (!show) return false
    const dt = view.paused ? 0 : Math.min(seconds, 0.05)
    // Speed is for the eye. It follows the engine a little and is never measured
    const pace = (view.drive.turning ? 70 + view.drive.rpm * 0.045 : 45) * this.stage.scale ** 2
    this.gates.forEach((gate, i) => {
      const open = gate === '' ? 1 : this.opening(gate, view)
      for (const m of this.meshes.values()) (m.material.uniforms['open']!.value as Float32Array)[i] = Math.min(1, open * 2)
      // A standing engine moves no air: valves decide, and they need the crankshaft
      this.moved[i] = (this.moved[i]! + dt * pace * Math.min(1, open * 1.6)) % 99792
    })
    return !view.paused
  }

  dispose(): void {
    for (const m of this.meshes.values()) {
      m.removeFromParent()
      m.geometry.dispose()
      m.material.dispose()
    }
  }
}
