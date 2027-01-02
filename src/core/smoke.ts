import { BufferAttribute, DynamicDrawUsage, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, NormalBlending, ShaderMaterial, type Object3D, type Vector3 } from 'three'
import type { EngineView, Extra } from './engineView'
import { cycleAngle } from './kinematics'

const COUNT = 90

/** Exhaust smoke from the open end of the exhaust. Puffs follow the exhaust strokes. */
export class Smoke implements Extra {
  private readonly places = new InstancedBufferAttribute(new Float32Array(COUNT * 4), 4)
  private readonly looks = new InstancedBufferAttribute(new Float32Array(COUNT * 2), 2)
  private readonly speed = new Float32Array(COUNT * 3)
  private readonly age = new Float32Array(COUNT).fill(9)
  private readonly life = new Float32Array(COUNT).fill(1)
  private next = 0
  private due = 0
  private readonly mesh: Mesh<InstancedBufferGeometry, ShaderMaterial>

  constructor(
    root: Object3D,
    private readonly outlet: Vector3,
    private readonly towards: Vector3,
    private readonly order: readonly number[],
    /** Cylinders whose gas leaves here */
    private readonly own: readonly number[] = order,
  ) {
    const g = new InstancedBufferGeometry()
    g.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3))
    g.setIndex([0, 1, 2, 0, 2, 3])
    this.places.setUsage(DynamicDrawUsage)
    this.looks.setUsage(DynamicDrawUsage)
    g.setAttribute('place', this.places)
    g.setAttribute('look', this.looks)
    g.instanceCount = COUNT
    this.mesh = new Mesh(g, new ShaderMaterial({
      transparent: true, depthWrite: false, blending: NormalBlending,
      vertexShader: `attribute vec4 place; attribute vec2 look; varying vec2 at; varying vec2 see;
        void main() {
          at = position.xy; see = look;
          float c = cos(look.y), s = sin(look.y);
          vec4 v = viewMatrix * vec4(place.xyz, 1.0);
          v.xy += mat2(c, s, -s, c) * position.xy * place.w;
          gl_Position = projectionMatrix * v;
        }`,
      fragmentShader: `varying vec2 at; varying vec2 see;
        float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 4758.5); }
        float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
        void main() {
          float r = length(at);
          float cloud = noise(at * 2.2 + see.y * 9.0) * 0.6 + noise(at * 5.0 - see.y * 5.0) * 0.4;
          float a = smoothstep(1.0, 0.15, r + (cloud - 0.5) * 0.7) * see.x;
          if (a < 0.004) discard;
          gl_FragColor = vec4(vec3(0.50, 0.51, 0.53) * (0.55 + cloud * 0.6), a);
        }`,
    }))
    this.mesh.frustumCulled = false
    this.mesh.renderOrder = 950
    this.mesh.raycast = () => undefined
    this.mesh.visible = false
    root.add(this.mesh)
  }

  update(view: EngineView, seconds: number): boolean {
    const dt = Math.min(seconds, 0.05)
    const free = view.smokeVisible && view.apart.closed
    const blowing = free && view.drive.firing && !view.paused
    if (blowing) {
      // Strongest while an exhaust valve is open
      const beat = Math.max(...this.own.map((c) => Math.sin(Math.min(1, Math.max(0, (cycleAngle(view.angle, c, this.order) - 130) / 200)) * Math.PI)))
      this.due += dt * (14 + view.drive.load * 34) * (0.35 + beat)
      while (this.due > 1) {
        this.due -= 1
        this.puff(view.drive.load, view.drive.rpm / 6000)
      }
    }
    let alive = false
    for (let i = 0; i < COUNT; i++) {
      const t = (this.age[i]! += view.paused ? 0 : dt) / this.life[i]!
      if (t >= 1 || !free) {
        this.looks.setX(i, 0)
        this.age[i] = 99
        continue
      }
      alive = true
      const slow = Math.exp(-dt * 2.4)
      for (let k = 0; k < 3; k++) this.speed[i * 3 + k]! *= slow
      this.speed[i * 3 + 1]! += dt * 130
      this.places.setXYZW(i,
        this.places.getX(i) + this.speed[i * 3]! * dt, this.places.getY(i) + this.speed[i * 3 + 1]! * dt, this.places.getZ(i) + this.speed[i * 3 + 2]! * dt,
        18 + 150 * Math.sqrt(t))
      this.looks.setX(i, 0.2 * Math.min(1, t * 9) * (1 - t) ** 1.6)
    }
    this.mesh.visible = alive
    this.places.needsUpdate = this.looks.needsUpdate = alive
    return alive && !view.paused
  }

  private puff(load: number, speed: number): void {
    const i = this.next
    this.next = (i + 1) % COUNT
    const away = 260 + 520 * load + 420 * speed
    const jitter = () => (Math.random() - 0.5) * 90
    this.places.setXYZW(i, this.outlet.x, this.outlet.y, this.outlet.z, 16)
    this.speed.set([this.towards.x * away + jitter(), this.towards.y * away + jitter(), this.towards.z * away + jitter()], i * 3)
    this.looks.setY(i, Math.random() * 6.28)
    this.age[i] = 0
    this.life[i] = 1.5 + Math.random() * 0.9
  }

  dispose(): void {
    this.mesh.removeFromParent()
    this.mesh.geometry.dispose()
    this.mesh.material.dispose()
  }
}
