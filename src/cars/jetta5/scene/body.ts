import { BufferAttribute, BufferGeometry, Float32BufferAttribute, Group, Matrix4, Mesh, MeshPhysicalMaterial, Raycaster, Vector3, type Material, type Object3D } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import type { CarBody } from '../../car'
import { front, middle, road, size } from '../build/layout'

/**
 * The body comes from a model that somebody else made and that this project may not pass
 * on. It lies in the folder `local`, which git leaves out, and only the development server
 * reads it. The published page shows the car without it.
 */
const pieces = {
  shell: `body roof trunk bumper_F bumper_F_bottomgrille bumper_F_foglightframe bumper_F_strip bumper_R bumper_R_diffuser fender_L fender_R door_FL door_FR door_RL door_RR
    doorglass_FL doorglass_FR doorglass_RL doorglass_RR doorhandle_FL doorhandle_FR doorhandle_RL doorhandle_RR doortrim_FL doortrim_FR doortrim_RL doortrim_RR mirror_L mirror_R mirrorsignal_L mirrorsignal_R
    headlightglass_L headlightglass_R headlightframe_L headlightframe_R headlightframe_L3 headlightframe_R3 headlight_L headlight_R headlight_L2 headlight_R2 foglight_L foglight_R foglightframe_L foglightframe_R foglightgl_L foglightgl_R
    taillightframe_L taillightframe_R taillight_Lnorm taillight_Rnorm taillight_L taillight_R taillight_frame_L taillight_frame_R taillightglass_L taillightglass_R trunklights_L trunklights_R trunklights_L2 trunklights_R2
    trunklights2_L trunklights2_R trunklights3_L trunklights3_R trunklightsframe_L trunklightsframe_R trunklightcovers_L trunklightcovers_R windshield windshield_frame backlight backlight_frame wipers chmsl chmsl_frame lettering_jetta plateframe_R reflectors_RR badge_R`,
  hood: 'hood',
  inside: `trunk_under boot doorhandle_int_FL doorhandle_int_FR doorhandle_int_RL doorhandle_int_RR radsupport dash dash_center dash_climate dash_details radio steer steer_middlepart gaugecluster gauge_stock glass_gauges signalstalk wiperstalk
    seats_FL seats_FR seats_R shelf intcarpet Bphillar_int intmirror parkingbrake shifter_base_M shifter_boot_M shifter_knob_M5 sunvisor_l sunvisor_r domelight underbody tubs_F chassis`,
}
const groupOf = new Map<string, keyof typeof pieces>(Object.entries(pieces).flatMap(([group, names]) => names.split(/\s+/).filter(Boolean).map((n) => [`jettaa5_${n}`, group as keyof typeof pieces] as [string, keyof typeof pieces])))

const look = (color: string, more: ConstructorParameters<typeof MeshPhysicalMaterial>[0] = {}) => new MeshPhysicalMaterial({ color, roughness: 0.5, metalness: 0, side: 2, ...more })
const looks = {
  paint: look('#050608', { metalness: 0.2, roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.015 }), glass: look('#0d1315', { transparent: true, opacity: 0.42, roughness: 0.02, metalness: 0.1, depthWrite: false }),
  lens: look('#e8f0f4', { transparent: true, opacity: 0.16, roughness: 0.02, depthWrite: false }), chrome: look('#e4e6e8', { metalness: 1, roughness: 0.07 }), alloy: look('#cfd4d8', { metalness: 0.95, roughness: 0.22 }), trim: look('#8e9296', { metalness: 0.7, roughness: 0.4 }),
  black: look('#0b0c0d', { roughness: 0.55 }), gloss: look('#060607', { roughness: 0.12 }), red: look('#9c0a10', { roughness: 0.12, clearcoat: 1 }), amber: look('#d8741c', { roughness: 0.2 }), lamp: look('#f4f6f8', { metalness: 0.3, roughness: 0.15, emissive: '#333333' }),
  cloth: look('#232529', { roughness: 0.95 }), plastic: look('#33363a', { roughness: 0.85 }), lining: look('#8a8b88', { roughness: 0.95 }), under: look('#17191b', { roughness: 0.9 }), roof: look('#05080a', { roughness: 0.03, metalness: 0.5, clearcoat: 1 }),
}
/** The first rule that fits the name of a surface decides */
const rules: [RegExp, keyof typeof looks][] = [
  [/^glass(_lights|2)/, 'lens'], [/^glass/, 'glass'], [/^body/, 'paint'], [/^(chrome|mirror)/, 'chrome'], [/signal_[FLR]/, 'amber'], [/^alu_int/, 'trim'], [/^(alu|silver)/, 'alloy'], [/^(parkinglight|highbeam|signal_halo|foglight|reverse)/, 'lamp'],
  [/^(red|taillight|brakelight|rearfog|chmsl|lights|reflector)/, 'red'], [/^glossy/, 'gloss'], [/^(cloth|fabric|leather)/, 'cloth'], [/^ceiling/, 'lining'], [/^(plastic|interior_trim|dash|carpet|pedals)/, 'plastic'], [/^(vivace|plate)/, 'under'],
]

/** One mesh for each look and group, so that the whole body takes few drawing steps. */
function merge(list: { g: BufferGeometry; m: Matrix4 }[]): BufferGeometry {
  const count = list.reduce((n, { g }) => n + g.getAttribute('position').count, 0)
  const position = new Float32Array(count * 3)
  const normal = new Float32Array(count * 3)
  const index: number[] = []
  const v = new Vector3()
  let at = 0
  for (const { g, m } of list) {
    const p = g.getAttribute('position')
    const n = g.getAttribute('normal')
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(m).toArray(position, (at + i) * 3)
      v.fromBufferAttribute(n, i).transformDirection(m).toArray(normal, (at + i) * 3)
    }
    const own = g.getIndex()
    for (let i = 0; i < (own?.count ?? p.count); i++) index.push(at + (own ? own.getX(i) : i))
    at += p.count
  }
  const out = new BufferGeometry()
  out.setAttribute('position', new BufferAttribute(position, 3))
  out.setAttribute('normal', new BufferAttribute(normal, 3))
  out.setIndex(index)
  out.computeBoundingBox()
  out.computeBoundingSphere()
  return out
}

/** Glass roof, laid onto the sheet of the roof: this car has one, the model has not. */
function sunroof(roof: Mesh, half: number, from: number, to: number, r: number, above: number): BufferGeometry {
  const edge: [number, number][] = []
  for (const [cx, cz, start] of [[half - r, to - r, 0], [r - half, to - r, 1], [r - half, from + r, 2], [half - r, from + r, 3]] as const) for (let i = 0; i <= 8; i++) {
    const a = ((start + i / 8) * Math.PI) / 2
    edge.push([cx + r * Math.cos(a), cz + r * Math.sin(a)])
  }
  const mid = (from + to) / 2
  const ray = new Raycaster()
  const rings = 12
  const position: number[] = []
  const index: number[] = []
  for (let i = 0; i <= rings; i++) for (const [ex, ez] of edge) {
    const at = new Vector3(middle + (ex * i) / rings, 3000, mid + ((ez - mid) * i) / rings)
    ray.set(at, new Vector3(0, -1, 0))
    position.push(at.x, (ray.intersectObject(roof)[0]?.point.y ?? road + size.height) + above, at.z)
  }
  const n = edge.length
  for (let i = 0; i < rings; i++) for (let k = 0; k < n; k++) {
    const [a, b] = [i * n + k, i * n + ((k + 1) % n)]
    index.push(a, b, a + n, b, b + n, a + n)
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(position, 3))
  g.setIndex(index)
  g.computeVertexNormals()
  const up = g.getAttribute('normal')
  if (up.getY(n * 4) < 0) for (let i = 0; i < up.count; i++) up.setXYZ(i, -up.getX(i), -up.getY(i), -up.getZ(i))
  g.computeBoundingBox()
  g.computeBoundingSphere()
  return g
}

export async function readBody(url: string): Promise<CarBody | null> {
  const found = await fetch(url, { method: 'HEAD' })
  if (!found.ok || (found.headers.get('content-type') ?? '').includes('html')) return null
  const { scene } = await new GLTFLoader().loadAsync(url)
  scene.updateMatrixWorld(true)
  // The model is in metres, with its front end 2.18 m ahead of its middle
  const into = new Matrix4().makeTranslation(middle, road, front - 2180).multiply(new Matrix4().makeScale(1000, 1000, 1000))
  const lowered = new Matrix4().makeTranslation(0, -1.681, 0)
  const sets = new Map<string, { g: BufferGeometry; m: Matrix4 }[]>()
  scene.traverse((o) => {
    if (!(o instanceof Mesh)) return
    const names: string[] = []
    for (let p: Object3D | null = o; p && p !== scene; p = p.parent) names.push(p.name)
    const piece = names.find((n) => groupOf.has(n))
    if (!piece) return
    const surface = (names.find((n) => n.includes('-material')) ?? names[1] ?? '').replace('jettaa5_', '')
    const name = /^taillight_[LR]$/.test(surface.replace('-material', '')) && piece.includes('norm') ? 'alloy' : rules.find(([r]) => r.test(surface))?.[1] ?? 'black'
    const key = `${piece === 'jettaa5_roof' ? 'roof' : groupOf.get(piece)!} ${name}`
    const m = into.clone()
    // The lamps hang above the car in the file, beside other versions of themselves
    if (/^jettaa5_headlight(frame)?_[LR][23]?$/.test(piece)) m.multiply(lowered)
    sets.set(key, [...(sets.get(key) ?? []), { g: o.geometry as BufferGeometry, m: m.multiply(o.matrixWorld) }])
  })
  const root = new Group()
  const hood = new Group()
  root.add(hood)
  const body: CarBody = { root, hood, shell: [], inside: [] }
  const add = (g: BufferGeometry, m: Material, group: string) => {
    const mesh = new Mesh(g, m)
    mesh.castShadow = !m.transparent
    mesh.receiveShadow = true
    ;(group === 'hood' ? hood : root).add(mesh)
    ;(group === 'inside' ? body.inside : body.shell).push(mesh)
    return mesh
  }
  for (const [key, list] of sets) {
    const [group, name] = key.split(' ') as [string, keyof typeof looks]
    const g = merge(list)
    if (group === 'hood') g.translate(0, -HINGE.y, -HINGE.z)
    const mesh = add(g, looks[name], group)
    if (group === 'roof' && name === 'paint') {
      add(sunroof(mesh, 432, -1900, -1385, 60, 1.2), looks.black, 'shell')
      add(sunroof(mesh, 424, -1892, -1393, 54, 2.6), looks.roof, 'shell')
    }
  }
  hood.position.copy(HINGE)
  return body
}
/** The bonnet turns around its rear edge */
const HINGE = new Vector3(0, 618, -470)
