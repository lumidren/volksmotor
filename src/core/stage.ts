import {
  Fog, ACESFilmicToneMapping, AmbientLight, Box3, BoxGeometry, BackSide, CanvasTexture, CircleGeometry, Color, DirectionalLight, DoubleSide, Mesh, MeshBasicMaterial,
  MeshStandardMaterial, MOUSE, PCFShadowMap, PerspectiveCamera, PlaneGeometry, PMREMGenerator, Scene, SRGBColorSpace, TOUCH, type Texture, Vector3, WebGLRenderer,
} from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'

import { setGrain } from './materials'
import { Governor, levelsFor, type Level } from './quality'

const BACKGROUND = '#0E0F11'

export type ViewName = 'start' | 'bay' | 'front' | 'back' | 'intake' | 'exhaust' | 'top'

/** Direction from the engine towards the camera, for an engine with its intake at -z. Front is the pulley end. */
const directions: Record<ViewName, Vector3> = {
  start: new Vector3(-0.72, 0.42, -0.86),
  // As an owner sees it: standing in front of the car, looking down into the bay
  bay: new Vector3(-0.05, 0.84, 1),
  front: new Vector3(-1, 0.06, 0),
  back: new Vector3(1, 0.06, 0),
  intake: new Vector3(0, 0.06, -1),
  exhaust: new Vector3(0, 0.06, 1),
  top: new Vector3(0, 1, -0.0015),
}

export class Stage {
  readonly renderer: WebGLRenderer
  readonly scene = new Scene()
  readonly camera = new PerspectiveCamera(26, 1, 20, 40000)
  readonly controls: OrbitControls
  private readonly key: DirectionalLight
  /** What the views show */
  private boxes: readonly Box3[] = []
  private flight: { from: Vector3; to: Vector3; targetFrom: Vector3; targetTo: Vector3; start: number; direction: Vector3 } | null = null
  private wanted = true
  private frame = 0
  private last = 0
  private readonly observer: ResizeObserver
  /** Called before every drawn frame. Return true to keep drawing. */
  onFrame: (seconds: number) => boolean = () => false
  /** Called right before drawing, when everything is in its place */
  beforeDraw: () => void = () => undefined
  /** Called after drawing, for outlines on top */
  afterDraw: () => void = () => undefined
  onLevel: (level: Level) => void = () => undefined
  readonly governor: Governor
  private readonly levels: readonly Level[]
  private steady = false

  constructor(
    private readonly host: HTMLElement,
    private readonly calm: () => boolean,
    small: boolean,
    /** Side of the engine that the intake is on: 1 is +z */
    private readonly intakeSide: 1 | -1 = -1,
  ) {
    this.levels = levelsFor(window.devicePixelRatio, small)
    this.governor = new Governor(0, this.levels.length - 1)
    this.renderer = new WebGLRenderer({ antialias: true, stencil: true, powerPreference: 'high-performance' })
    const r = this.renderer
    r.toneMapping = ACESFilmicToneMapping
    r.toneMappingExposure = 1.0
    r.outputColorSpace = SRGBColorSpace
    r.localClippingEnabled = true
    // Near parts first: what they hide then costs nothing
    r.setOpaqueSort((a, b) => a.groupOrder - b.groupOrder || a.renderOrder - b.renderOrder || a.z - b.z || a.id - b.id)
    r.shadowMap.enabled = true
    r.shadowMap.autoUpdate = false
    r.shadowMap.type = PCFShadowMap
    host.append(r.domElement)

    this.scene.background = new Color(BACKGROUND)
    this.room = this.scene.environment = studio(r)
    this.scene.environmentIntensity = 0.78

    // Key from the front left, a cool rim from behind, and a little fill
    this.key = new DirectionalLight('#fff3e4', 1.9)
    this.key.castShadow = true
    this.key.shadow.mapSize.set(2048, 2048)
    this.key.shadow.radius = 5
    this.key.shadow.bias = -0.0004
    this.key.shadow.normalBias = 0.6
    const rim = new DirectionalLight('#eef3fa', 1.9)
    rim.position.set(600, 420, 700)
    const fill = new DirectionalLight('#ffffff', 0.7)
    fill.position.set(700, 120, -500)
    this.scene.add(this.key, this.key.target, rim, fill, new AmbientLight('#ffffff', 0.12))

    this.controls = new OrbitControls(this.camera, r.domElement)
    const c = this.controls
    c.enableDamping = true
    c.dampingFactor = 0.12
    c.minDistance = 120
    c.maxDistance = 6000
    c.maxPolarAngle = Math.PI
    c.zoomToCursor = true
    c.mouseButtons = { LEFT: MOUSE.ROTATE, MIDDLE: MOUSE.DOLLY, RIGHT: MOUSE.PAN }
    c.touches = { ONE: TOUCH.ROTATE, TWO: TOUCH.DOLLY_PAN }
    c.addEventListener('change', () => this.invalidate())
    c.addEventListener('start', () => (this.flight = null))

    this.applyLevel()
    this.observer = new ResizeObserver(() => this.resize())
    this.observer.observe(host)
    this.resize()
    this.frame = requestAnimationFrame(this.tick)
  }

  /** Puts the floor and lights around the engine and frames it. */
  frameEngine(box: Box3, floorY: number): void {
    this.boxes = [box]
    this.engineBox = box
    const centre = box.getCenter(new Vector3())
    const size = box.getSize(new Vector3()).length()
    this.size = size
    this.key.position.copy(centre).add(new Vector3(-0.62, 1.05, this.intakeSide * 0.78).multiplyScalar(size * 1.6))
    this.key.target.position.copy(centre)
    const cam = this.key.shadow.camera
    cam.left = cam.bottom = -size * 0.62
    cam.right = cam.top = size * 0.62
    cam.near = size * 0.5
    cam.far = size * 4
    cam.updateProjectionMatrix()
    this.ground = floor(centre, floorY, box)
    this.scene.add(...this.ground)
    this.touchShadows()
    this.view('start', true)
  }

  private ground: Mesh[] = []

  set groundShown(on: boolean) {
    for (const m of this.ground) m.visible = on
  }

  /** In the car the light comes from the front, over the shoulder of whoever looks in. */
  setLight(inCar: boolean): void {
    const centre = this.key.target.position
    this.key.position.copy(centre).add(new Vector3(-0.5, 1.15, inCar ? 0.72 : this.intakeSide * 0.78).multiplyScalar(this.size * 1.6))
    this.key.intensity = inCar ? 3.6 : 1.9
    this.touchShadows()
  }
  private size = 0

  /** Around a whole car: a light hall for the closed car, and a dark one while its body is glass. null is the studio of the engine. */
  setHall(look: 'light' | 'dark' | null, car: Box3 | null): void {
    const { scene, controls: c } = this
    this.camera.near = look ? 60 : 20
    this.camera.updateProjectionMatrix()
    c.maxDistance = look ? 14000 : 6000
    const back = look === 'light' ? '#8f969c' : look === 'dark' ? '#1b1e22' : BACKGROUND
    ;(scene.background as Color).set(back)
    scene.fog = look === 'light' ? new Fog(back, 9000, 30000) : null
    if (look && !this.hall) this.hall = hall(this.renderer)
    scene.environment = look ? this.hall! : this.room
    scene.environmentIntensity = look ? 1 : 0.78
    const cam = this.key.shadow.camera
    const box = look && car ? car : this.engineBox
    const size = box.getSize(new Vector3()).length()
    const reach = size * (look ? 0.56 : 0.62)
    cam.left = cam.bottom = -reach
    cam.right = cam.top = reach
    cam.near = size * 0.5
    cam.far = size * 4
    cam.updateProjectionMatrix()
    this.key.shadow.normalBias = look ? 5 : 0.6
    box.getCenter(this.key.target.position)
    if (look) {
      this.key.position.copy(this.key.target.position).add(new Vector3(0.35, 1.3, 0.55).multiplyScalar(size * 1.1))
      this.key.intensity = 2.6
    }
    this.touchShadows()
    this.invalidate()
  }
  private hall: Texture | null = null
  private room: Texture | null = null
  private engineBox = new Box3()

  /** Shows a box from a direction. The views of the engine stay on the engine. */
  look(from: Vector3, box: Box3, instantly = false, room = 1): void {
    this.flyTo(from.clone().normalize(), [box], room, instantly)
  }

  /** What the view "bay" shows: more than the engine alone. */
  surroundings: Box3 | null = null

  /** Keeps the floor under the lowest part while the engine comes apart. */
  setFloor(y: number, x: number, size: number): void {
    const [plane, blot] = this.ground
    if (!plane || !blot) return
    plane.position.set(x, y, plane.position.z)
    plane.scale.setScalar(size)
    blot.visible = size < 1.02
  }

  private towards(name: ViewName): Vector3 {
    const d = directions[name].clone().normalize()
    // Everything but the car turns with the intake side
    if (this.intakeSide === 1 && name !== 'bay') d.z = -d.z
    return d
  }

  view(name: ViewName, instantly = false): void {
    if (this.boxes.length === 0) return
    this.flyTo(this.towards(name), name === 'bay' && this.surroundings ? [this.surroundings] : this.boxes, 1, instantly)
  }

  /** Shows all of the boxes, such as the engine while it comes apart. Keeps the direction, or takes that of a view. */
  follow(boxes: readonly Box3[], from?: ViewName): void {
    this.boxes = boxes
    this.controls.maxDistance = Math.max(6000, boxes.reduce((all, b) => all.union(b), new Box3()).getSize(new Vector3()).length() * 3)
    this.flyTo(from ? this.towards(from) : this.direction(), boxes, 1)
  }

  /** Moves towards one part, without turning the picture. */
  approach(part: Box3): void {
    const box = part.clone()
    const size = box.getSize(new Vector3()).length()
    // Small parts keep their surroundings in view
    box.expandByScalar(Math.max(0, (260 - size) / 3.4))
    this.flyTo(this.direction(), [box], 1.35)
  }

  /** Direction towards the camera. On the way somewhere: the one in which it will arrive. */
  private direction(): Vector3 {
    if (this.flight) return this.flight.direction.clone()
    return this.camera.position.clone().sub(this.controls.target).normalize()
  }

  private flyTo(direction: Vector3, boxes: readonly Box3[], room: number, instantly = false): void {
    const right = new Vector3().crossVectors(new Vector3(0, 1, 0), direction).normalize()
    const up = new Vector3().crossVectors(direction, right)
    const corners = boxes.flatMap((b) => Array.from({ length: 8 }, (_, i) => new Vector3(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z)))
    const centre = (axis: Vector3) => {
      const all = corners.map((c) => c.dot(axis))
      return (Math.min(...all) + Math.max(...all)) / 2
    }
    const target = new Vector3().addScaledVector(right, centre(right)).addScaledVector(up, centre(up)).addScaledVector(direction, centre(direction))
    // Far enough back that every corner fits
    const half = Math.tan((this.camera.fov * Math.PI) / 360) * 0.94
    const free = half * (1 - this.covered)
    let distance = 0
    for (const c of corners) {
      c.sub(target)
      const near = c.dot(direction)
      distance = Math.max(distance, near + Math.abs(c.dot(up)) / free, near + Math.abs(c.dot(right)) / (half * this.camera.aspect))
    }
    const to = target.clone().addScaledVector(direction, distance * room)
    if (instantly || this.calm()) {
      this.flight = null
      this.camera.position.copy(to)
      this.controls.target.copy(target)
      this.controls.update()
    } else {
      this.flight = { from: this.camera.position.clone(), to, targetFrom: this.controls.target.clone(), targetTo: target, start: performance.now(), direction }
    }
    this.invalidate()
  }

  /** Share of the picture, from below, that lies under a panel. Everything is shown in the rest. */
  cover(share: number): void {
    this.covered = Math.min(0.8, Math.max(0, share))
    this.resize()
  }
  private covered = 0

  /** Turns, moves closer or further with the keyboard. */
  nudge(turn: number, tilt: number, zoom: number): void {
    this.flight = null
    const offset = this.camera.position.clone().sub(this.controls.target)
    const length = offset.length() * zoom
    let around = Math.atan2(offset.x, offset.z) + turn
    const down = Math.min(Math.PI - 0.02, Math.max(0.02, Math.acos(offset.y / offset.length()) + tilt))
    if (!Number.isFinite(around)) around = 0
    offset.set(Math.sin(down) * Math.sin(around), Math.cos(down), Math.sin(down) * Math.cos(around))
    this.camera.position.copy(this.controls.target).addScaledVector(offset, Math.min(this.controls.maxDistance, Math.max(this.controls.minDistance, length)))
    this.controls.update()
    this.invalidate()
  }

  /** Moves the picture sideways with the keyboard. */
  pan(x: number, y: number): void {
    this.flight = null
    const offset = this.camera.position.clone().sub(this.controls.target)
    const by = offset.length() * 0.04
    const right = new Vector3().setFromMatrixColumn(this.camera.matrix, 0).multiplyScalar(-x * by)
    right.addScaledVector(new Vector3().setFromMatrixColumn(this.camera.matrix, 1), y * by)
    this.camera.position.add(right)
    this.controls.target.add(right)
    this.controls.update()
    this.invalidate()
  }

  invalidate(): void {
    this.wanted = true
    if (this.frame === 0) {
      this.last = performance.now()
      this.frame = requestAnimationFrame(this.tick)
    }
  }

  /** Shadows are drawn again only when this was called. */
  touchShadows(): void {
    this.renderer.shadowMap.needsUpdate = true
  }

  /** Draws right now, without waiting for the browser. */
  renderNow(): void {
    this.controls.update()
    this.draw()
  }

  private draw(): void {
    this.beforeDraw()
    this.renderer.render(this.scene, this.camera)
    this.afterDraw()
  }

  get level(): Level {
    return this.levels[this.governor.level]!
  }

  private applyLevel(): void {
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, this.level.pixels))
    setGrain(this.level.grain)
    this.onLevel(this.level)
  }

  private readonly tick = (now: number): void => {
    this.frame = 0
    const seconds = Math.max(0, now - this.last) / 1000
    this.last = now
    this.wanted = false
    if (this.flight) {
      const f = this.flight
      const t = Math.min(1, (now - f.start) / 650)
      const e = t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2
      this.controls.target.lerpVectors(f.targetFrom, f.targetTo, e)
      // Swing around the engine at a steady distance instead of flying through it
      const a = f.from.clone().sub(f.targetFrom)
      const b = f.to.clone().sub(f.targetTo)
      const length = a.length() + (b.length() - a.length()) * e
      const mid = a.normalize().lerp(b.normalize(), e)
      if (mid.lengthSq() < 0.05) mid.y += 0.5
      this.camera.position.copy(this.controls.target).addScaledVector(mid.normalize(), length)
      if (t >= 1) this.flight = null
      this.wanted = true
    }
    if (this.onFrame(seconds)) this.wanted = true
    this.controls.update()
    // Only frames that follow each other directly say something about speed
    if (this.steady && this.governor.frame(seconds)) this.applyLevel()
    this.steady = this.wanted
    this.draw()
    if (this.wanted && this.frame === 0) this.frame = requestAnimationFrame(this.tick)
  }

  resize(): void {
    const { clientWidth: w, clientHeight: h } = this.host
    if (w === 0 || h === 0) return
    // The pixel density changes when someone zooms the page
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, this.level.pixels))
    this.renderer.setSize(w, h)
    this.camera.aspect = w / h
    if (this.covered > 0) this.camera.setViewOffset(w, h, 0, (h * this.covered) / 2, w, h)
    else this.camera.clearViewOffset()
    this.camera.updateProjectionMatrix()
    this.invalidate()
  }

  dispose(): void {
    cancelAnimationFrame(this.frame)
    this.observer.disconnect()
    this.controls.dispose()
    this.room?.dispose()
    this.hall?.dispose()
    this.scene.traverse((o) => {
      if (o instanceof Mesh) (o.geometry as { dispose(): void }).dispose()
    })
    this.renderer.dispose()
    this.renderer.forceContextLoss()
    this.renderer.domElement.remove()
  }
}

/** Light reflected by metal: a dark room with soft boxes, built in code. */
function studio(renderer: WebGLRenderer) {
  const room = new Scene()
  const cube = new BoxGeometry(1, 1, 1)
  const walls = new Mesh(cube, new MeshBasicMaterial({ color: '#16181b', side: BackSide }))
  walls.scale.setScalar(20)
  room.add(walls)
  const light = (x: number, y: number, z: number, sx: number, sy: number, sz: number, strength: number, colour = '#ffffff') => {
    const m = new MeshBasicMaterial({ color: new Color(colour).multiplyScalar(strength) })
    const mesh = new Mesh(cube, m)
    mesh.position.set(x, y, z)
    mesh.scale.set(sx, sy, sz)
    room.add(mesh)
  }
  light(-2, 9, -3, 6, 0.2, 2.2, 5)
  light(3, 9, 4, 5, 0.2, 1.4, 4)
  light(-9, 3, -4, 0.2, 6, 5, 7, '#fff1e0')
  light(-3, 2, -9, 5, 5, 0.2, 4)
  light(9, 3, 3, 0.2, 7, 3, 8, '#eaf0ff')
  light(3, 4, 9, 7, 1.4, 0.2, 9, '#f2f5ff')
  light(-7, 1, 8, 1.2, 7, 0.2, 5)
  light(0, -9, 0, 16, 0.2, 16, 0.12)
  const generator = new PMREMGenerator(renderer)
  const target = generator.fromScene(room, 0.03)
  generator.dispose()
  cube.dispose()
  return target.texture
}

/** Light for the paint of a car: long soft lamps under the ceiling and bright strips at the sides. */
function hall(renderer: WebGLRenderer) {
  const room = new Scene()
  room.background = new Color('#3a3f44')
  const light = (w: number, h: number, x: number, y: number, z: number, strength: number) => {
    const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color('#ffffff').multiplyScalar(strength), side: DoubleSide }))
    m.position.set(x, y, z)
    m.lookAt(0, 0, 0)
    room.add(m)
  }
  light(3, 14, 0, 9, 0, 9)
  for (const s of [-1, 1]) {
    light(1.2, 14, 6 * s, 7, 0, 5)
    light(20, 2.4, 12 * s, 3.2, 0, 1.6)
    light(14, 3, 0, 3.4, 13 * s, 2)
  }
  const ground = new Mesh(new PlaneGeometry(60, 60).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: '#4b4f52' }))
  ground.position.y = -1.2
  room.add(ground)
  const generator = new PMREMGenerator(renderer)
  const target = generator.fromScene(room, 0.012)
  generator.dispose()
  return target.texture
}

/** A floor that fades into the background, and a soft shadow under the engine. */
function floor(centre: Vector3, y: number, box: Box3): Mesh[] {
  const paint = (size: number, draw: (g: CanvasRenderingContext2D) => void) => {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = size
    draw(canvas.getContext('2d')!)
    return new CanvasTexture(canvas)
  }
  const fade = paint(512, (g) => {
    const shade = g.createRadialGradient(256, 256, 0, 256, 256, 256)
    for (const [at, v] of [[0, 255], [0.3, 205], [0.55, 105], [0.8, 26], [1, 0]] as const) shade.addColorStop(at, `rgb(${v},${v},${v})`)
    g.fillStyle = shade
    g.fillRect(0, 0, 512, 512)
  })
  const ground = new Mesh(
    new CircleGeometry(1500, 64),
    new MeshStandardMaterial({ color: '#17181a', roughness: 0.85, metalness: 0, alphaMap: fade, transparent: true, depthWrite: false, dithering: true }),
  )
  ground.rotation.x = -Math.PI / 2
  ground.position.set(centre.x, y, centre.z)
  ground.receiveShadow = true
  ground.renderOrder = -2

  const size = box.getSize(new Vector3())
  // Distance to a rounded box, squared off softly: dark under the engine, gone well before its edge
  const blot = paint(128, (g) => {
    const image = g.createImageData(128, 128)
    for (let i = 0; i < 128 * 128; i++) {
      const dx = Math.max(0, Math.abs((i % 128) - 63.5) - 20) / 40
      const dy = Math.max(0, Math.abs(Math.floor(i / 128) - 63.5) - 20) / 40
      const v = Math.max(0, 1 - Math.hypot(dx, dy))
      image.data.set([0, 255 * v * v * (3 - 2 * v), 0, 255], i * 4)
    }
    g.putImageData(image, 0, 0)
  })
  const shadow = new Mesh(
    new PlaneGeometry(1, 1),
    new MeshBasicMaterial({ color: '#000000', alphaMap: blot, transparent: true, opacity: 0.85, depthWrite: false }),
  )
  shadow.scale.set(size.x * 2, size.z * 2.1, 1)
  shadow.rotation.x = -Math.PI / 2
  shadow.position.set(centre.x, y + 0.4, centre.z)
  shadow.renderOrder = -1
  return [ground, shadow]
}
