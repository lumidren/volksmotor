import {
  AddEquation, CustomBlending, DoubleSide, Mesh, MeshBasicMaterial, OneFactor, OrthographicCamera, PlaneGeometry, Scene, ShaderMaterial, Vector2,
  WebGLRenderTarget, type Camera, type Object3D, type Plane, type WebGLRenderer,
} from 'three'
import { meshesOf, type EnginePart } from './model'

const LAYER = 3

/** Draws outlines on top of the picture, also around parts that lie behind others. */
export class Highlight {
  selected: readonly EnginePart[] = []
  hovered: readonly EnginePart[] = []
  /** Parts that are in the way */
  blocking: readonly EnginePart[] = []
  private readonly mask = new WebGLRenderTarget(4, 4)
  private readonly kinds = ['#ff0000', '#00ff00', '#0000ff'].map((color) => new MeshBasicMaterial({
    color, side: DoubleSide, depthTest: false, depthWrite: false, toneMapped: false,
    blending: CustomBlending, blendEquation: AddEquation, blendSrc: OneFactor, blendDst: OneFactor,
  }))
  private readonly screen = new Scene()
  private readonly camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1)
  private readonly size = new Vector2()
  private readonly sheet: Mesh<PlaneGeometry, ShaderMaterial>

  constructor() {
    this.sheet = new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({
      transparent: true, depthTest: false, depthWrite: false,
      uniforms: { mask: { value: this.mask.texture }, reach: { value: new Vector2() } },
      vertexShader: 'varying vec2 at; void main() { at = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: `
        uniform sampler2D mask; uniform vec2 reach; varying vec2 at;
        void main() {
          vec3 here = texture2D(mask, at).rgb, near = vec3(0.0);
          for (int i = 0; i < 12; i++) {
            float a = float(i) * 0.5236;
            near = max(near, texture2D(mask, at + vec2(cos(a), sin(a)) * reach).rgb);
          }
          here = step(0.5, here); near = smoothstep(0.1, 0.6, near) * (1.0 - here);
          float stripe = step(0.5, fract((gl_FragCoord.x + gl_FragCoord.y) / 12.0));
          vec3 accent = vec3(0.910, 0.639, 0.239), light = vec3(0.925, 0.929, 0.933);
          vec4 c = vec4(light, near.g * 0.85);
          c = mix(c, vec4(light, 1.0), near.b);
          c = mix(c, vec4(light, 0.34), here.b * stripe);
          c = mix(c, vec4(accent, 0.10), here.r * (1.0 - near.g));
          c = mix(c, vec4(accent, 1.0), near.r);
          if (c.a < 0.01) discard;
          gl_FragColor = c;
        }`,
    }))
    this.sheet.frustumCulled = false
    this.screen.add(this.sheet)
  }

  set planes(planes: Plane[] | null) {
    for (const m of this.kinds) {
      m.clippingPlanes = planes
      m.needsUpdate = true
    }
  }

  draw(renderer: WebGLRenderer, scene: Scene, camera: Camera): void {
    const groups = [this.selected, this.hovered, this.blocking]
    if (groups.every((g) => g.length === 0)) return
    renderer.getDrawingBufferSize(this.size)
    if (this.mask.width !== this.size.x || this.mask.height !== this.size.y) this.mask.setSize(this.size.x, this.size.y)
    const { background, overrideMaterial } = scene
    const auto = renderer.autoClear
    scene.background = null
    renderer.setRenderTarget(this.mask)
    renderer.setClearColor('#000000', 0)
    renderer.clear()
    renderer.autoClear = false
    camera.layers.set(LAYER)
    groups.forEach((parts, i) => {
      if (parts.length === 0) return
      const meshes = parts.flatMap(meshesOf)
      const shown = meshes.map((m) => m.visible)
      const children = meshes.map((m): Object3D[] => m.children)
      for (const m of meshes) {
        m.visible = true
        m.children = []
        m.layers.enable(LAYER)
      }
      scene.overrideMaterial = this.kinds[i]!
      renderer.render(scene, camera)
      meshes.forEach((m, k) => {
        m.visible = shown[k]!
        m.children = children[k]!
        m.layers.disable(LAYER)
      })
    })
    camera.layers.set(0)
    scene.overrideMaterial = overrideMaterial
    scene.background = background
    renderer.setRenderTarget(null)
    const thick = Math.max(1.5, 1.8 * renderer.getPixelRatio())
    ;(this.sheet.material.uniforms['reach']!.value as Vector2).set(thick / this.size.x, thick / this.size.y)
    renderer.render(this.screen, this.camera)
    renderer.autoClear = auto
  }

  dispose(): void {
    this.mask.dispose()
    for (const m of this.kinds) m.dispose()
    this.sheet.geometry.dispose()
    this.sheet.material.dispose()
  }
}
