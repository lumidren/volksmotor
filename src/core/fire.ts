import { BackSide, CylinderGeometry, Data3DTexture, LinearFilter, RedFormat, RepeatWrapping, Mesh, ShaderMaterial, Vector2, Vector3, Vector4, CustomBlending, OneFactor, OneMinusSrcAlphaFactor, type Object3D } from 'three'
import type { EngineView, Extra } from './engineView'
import { cycleAngle } from './kinematics'

/** Places inside one cylinder, in the millimetres of the model. Its crown and its roof are level, also when the cylinder leans. */
export interface Chamber {
  x: number
  radius: number
  /** Top of the chamber */
  roof: number
  /** Spark at the tip of the plug */
  spark: Vector3
  /** Tip of the injector and the direction of its spray. Missing when the fuel is sprayed into the port */
  injector?: Vector3
  spray?: Vector3
  /** Where the middle of the cylinder meets the height of the crankshaft, and how far it moves to the side for each millimetre up */
  foot?: number
  lean?: number
}

const ramp = (from: number, to: number, v: number) => Math.min(1, Math.max(0, (v - from) / (to - from)))
/** Rises between a and b, falls between c and d. */
const window = (v: number, a: number, b: number, c: number, d: number) => ramp(a, b, v) * (1 - ramp(c, d, v))

/**
 * What happens to the gas in one cylinder, from its own crank angle (0 is its
 * firing top dead centre). Shown for the eye: sizes and colours are not measured.
 */
export function gasAt(own: number) {
  const late = own > 540 ? own - 720 : own
  return {
    /** How far the flame has spread from the spark, 0 to 1 */
    front: ramp(-14, 42, late),
    heat: window(late, -14, 6, 40, 150),
    spark: window(late, -20, -18, -12, -8),
    /** Fuel spray during the intake stroke */
    spray: window(own, 418, 424, 452, 462),
    /** Fine mist of fuel that is left until it burns */
    mist: window(own, 430, 470, 690, 712) * (0.35 + 0.65 * ramp(560, 712, own)),
    smoke: window(own, 90, 150, 300, 362),
  }
}

/** Soft random values in a cube that repeats. Looking them up is far cheaper than working them out for every pixel. */
function cloudTexture(): Data3DTexture {
  const n = 32
  const raw = Uint8Array.from({ length: n ** 3 }, () => Math.random() * 256)
  const t = new Data3DTexture(raw, n, n, n)
  t.format = RedFormat
  t.minFilter = t.magFilter = LinearFilter
  t.wrapS = t.wrapT = t.wrapR = RepeatWrapping
  t.unpackAlignment = 1
  t.needsUpdate = true
  return t
}

/** Fire, spark, fuel spray and smoke inside the cylinders. One see-through body for each cylinder. */
export class Fire implements Extra {
  private readonly bodies: { mesh: Mesh<CylinderGeometry, ShaderMaterial>; chamber: Chamber; cylinder: number }[]
  private time = 0
  private readonly geometry = new CylinderGeometry(1, 1, 1, 32, 1)
  private readonly cloud = cloudTexture()

  constructor(
    root: Object3D,
    chambers: readonly Chamber[],
    private readonly order: readonly number[],
    /** Height of the piston crown for a crank angle */
    private readonly crown: (cylinder: number, degrees: number) => number,
  ) {
    this.bodies = chambers.map((chamber, i) => {
      const { foot = 0, lean = 0, spark, injector = new Vector3(), spray = new Vector3(0, -1, 0) } = chamber
      /** Into a room in which the cylinder stands upright */
      const upright = (v: Vector3) => new Vector3(v.x, v.y, v.z - foot - lean * v.y)
      const material = new ShaderMaterial({
        side: BackSide, transparent: true, depthWrite: false, premultipliedAlpha: true,
        blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor,
        uniforms: {
          bottom: { value: 0 }, top: { value: chamber.roof }, radius: { value: chamber.radius }, x0: { value: chamber.x }, tilt: { value: new Vector2(foot, lean) },
          spark: { value: upright(spark) }, nozzle: { value: upright(injector) }, spray: { value: new Vector3(spray.x, spray.y, spray.z - lean * spray.y).normalize() },
          now: { value: new Vector4() }, more: { value: new Vector4() }, time: { value: 0 }, cloud: { value: this.cloud }, plane: { value: new Vector4(0, 0, 0, 1) },
        },
        vertexShader: 'varying vec3 at; void main() { vec4 w = modelMatrix * vec4(position, 1.0); at = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
        fragmentShader: `
          uniform float bottom, top, radius, x0, time;
          uniform vec2 tilt;
          uniform vec3 spark, nozzle, spray;
          uniform vec4 now, more, plane; // now: flame front, heat, spark, spray. more: mist, smoke
          varying vec3 at;
          uniform highp sampler3D cloud;
          float noise(vec3 p) { return texture(cloud, p / 32.0).r; }
          void main() {
            vec3 o = cameraPosition, d = normalize(at - o);
            // A leaning cylinder is pushed upright, together with the ray and the cutting plane
            o.z -= tilt.x + tilt.y * o.y; d.z -= tilt.y * d.y;
            vec3 facing = vec3(plane.x, plane.y + plane.z * tilt.y, plane.z); float away = plane.w + plane.z * tilt.x;
            // Way of the ray through the cylinder, its two ends and the cutting plane
            vec2 p = o.xz - vec2(x0, 0.0), q = d.xz;
            float a = dot(q, q), b = dot(p, q), c = dot(p, p) - radius * radius, h = b * b - a * c;
            if (h <= 0.0) discard;
            h = sqrt(h);
            float from = (-b - h) / a, to = (-b + h) / a;
            float y1 = (bottom - o.y) / d.y, y2 = (top - o.y) / d.y;
            from = max(max(from, min(y1, y2)), 0.0); to = min(to, max(y1, y2));
            float side = dot(facing, o) + away, slope = dot(facing, d), cut = -side / slope;
            if (slope > 0.0) from = max(from, cut); else if (slope < 0.0) to = min(to, cut); else if (side < 0.0) discard;
            if (to <= from) discard;
            float stride = (to - from) / 12.0, t = from + stride * (0.25 + 0.5 * fract(52.9829 * fract(dot(gl_FragCoord.xy, vec2(0.06711, 0.00584)) + time * 7.0)));
            vec3 light = vec3(0.0); float veil = 0.0;
            float reach = now.x * radius * 2.3;
            for (int i = 0; i < 12; i++, t += stride) {
              vec3 s = o + d * t;
              float swirl = noise(s * 0.085 + vec3(0.0, -time * 2.2, time)) * 0.6 + noise(s * 0.21 + vec3(time * 3.0, 0.0, 0.0)) * 0.4;
              float r = distance(s, spark) + (swirl - 0.5) * 26.0;
              float inside = smoothstep(reach + 3.0, reach - 7.0, r) * step(0.001, now.x);
              float edge = inside * smoothstep(reach - 17.0, reach - 2.0, r);
              // Tongues of flame: dark red in the gaps, orange in the body, almost white where it is densest
              float lick = smoothstep(0.28, 0.78, swirl + 0.16 * noise(s * 0.45 + vec3(0.0, time * 9.0, 0.0)));
              float hot = inside * lick * now.y;
              vec3 glow = mix(vec3(0.75, 0.085, 0.01), vec3(1.0, 0.36, 0.05), smoothstep(0.1, 0.55, lick));
              glow = mix(glow, vec3(1.0, 0.8, 0.42), smoothstep(0.7, 1.0, lick));
              light += (glow * (hot * 1.7 + inside * now.y * 0.16) + vec3(0.16, 0.34, 1.0) * edge * now.y * 0.8) * stride * 0.042;
              veil += inside * now.y * (0.25 + lick) * stride * 0.03;
              vec3 n = s - nozzle; float along = dot(n, spray), off = length(n - spray * along);
              float cone = step(0.0, along) * smoothstep(along * 0.34 + 1.6, along * 0.12, off) * smoothstep(92.0, 26.0, along);
              float drops = cone * now.w * (0.35 + 1.1 * step(0.55, noise(s * 0.9 - spray * time * 60.0)));
              light += vec3(0.62, 0.8, 0.95) * drops * stride * 0.05;
              light += vec3(0.34, 0.46, 0.56) * more.x * (0.35 + swirl * 0.6) * stride * 0.0065;
              float soot = more.y * smoothstep(0.25, 0.75, swirl);
              light += vec3(0.21, 0.205, 0.2) * soot * stride * 0.03; veil += soot * stride * 0.032;
            }
            // The spark itself, as a small bright star
            vec3 w = spark - o; float near = length(cross(w, d)), ahead = dot(w, d);
            if (ahead > from && ahead < to + 4.0) light += vec3(0.75, 0.85, 1.0) * now.z * (1.6 / (1.0 + near * near * 0.5) + 0.35 * exp(-near * 0.12));
            light = 1.0 - exp(-light * 1.5);
            float solid = clamp(veil + max(light.r, max(light.g, light.b)) * 0.55, 0.0, 0.94);
            gl_FragColor = vec4(pow(light, vec3(0.72)), solid);
          }`,
      })
      const mesh = new Mesh(this.geometry, material)
      mesh.frustumCulled = true
      mesh.renderOrder = 900
      mesh.raycast = () => undefined
      mesh.visible = false
      mesh.matrixAutoUpdate = false
      root.add(mesh)
      return { mesh, chamber, cylinder: i + 1 }
    })
  }

  update(view: EngineView, seconds: number): boolean {
    this.time = (this.time + Math.min(seconds, 0.05)) % 100
    // Only an engine with its parts in place can burn anything
    const show = view.engineOpen && view.apart.closed && (view.drive.firing || (view.burnByHand && !view.drive.turning && !view.system))
    for (const { mesh, chamber, cylinder } of this.bodies) {
      const gas = gasAt(cycleAngle(view.angle, cylinder, this.order))
      if (!chamber.injector) gas.spray = 0
      const any = gas.heat + gas.spark + gas.spray + gas.mist + gas.smoke
      mesh.visible = show && any > 0.01
      if (!mesh.visible) continue
      const low = this.crown(cylinder, view.angle)
      const { x, radius: r, roof, foot = 0, lean = 0 } = chamber
      const middle = (low + roof) / 2
      mesh.matrix.set(r, 0, 0, x, 0, roof - low, 0, middle, 0, lean * (roof - low), r, foot + lean * middle, 0, 0, 0, 1)
      mesh.matrixWorldNeedsUpdate = true
      const u = mesh.material.uniforms
      u['bottom']!.value = low
      u['time']!.value = this.time
      ;(u['now']!.value as Vector4).set(gas.front, gas.heat, gas.spark, gas.spray)
      ;(u['more']!.value as Vector4).set(gas.mist, gas.smoke, 0, 0)
      const { plane } = view.section
      if (view.section.current) (u['plane']!.value as Vector4).set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant)
      else (u['plane']!.value as Vector4).set(0, 0, 0, 1)
    }
    return false
  }

  dispose(): void {
    this.geometry.dispose()
    this.cloud.dispose()
    for (const { mesh } of this.bodies) {
      mesh.removeFromParent()
      mesh.material.dispose()
    }
  }
}
