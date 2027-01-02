import {
  BoxGeometry, BufferGeometry, CapsuleGeometry, CatmullRomCurve3, CylinderGeometry, DoubleSide, ExtrudeGeometry, Group, LatheGeometry, Mesh, MeshPhysicalMaterial,
  MeshStandardMaterial, Shape, SphereGeometry, TorusGeometry, TubeGeometry, Vector2, Vector3, type Material,
} from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

type P = [number, number, number]

export interface BayTools {
  black: Material
  rubber: Material
  metal: Material
  orange: Material
  put(m: Material, g: BufferGeometry, at?: P, turn?: P): void
  block(m: Material, size: P, at: P, r?: number, turn?: P): void
  pipe(m: Material, points: P[], r: number): void
  screw(at: P, turn?: P): void
}

export type Connect = (tools: BayTools) => void

/** Connections of an engine with its intake at the back of the car. */
const usual: Connect = ({ black, rubber, metal, orange, put, block, pipe, screw }) => {
  // Hoses of the coolant tank
  pipe(rubber, [[-400, 360, -60], [-350, 350, -150], [-250, 420, -290], [120, 440, -330], [280, 360, -230], [262, 300, -150]], 10)
  pipe(rubber, [[-440, 335, -30], [-430, 250, -40], [-400, 170, -90], [-330, 150, -150]], 12)
  // Engine mount at the pulley end
  block(metal, [150, 34, 96], [-392, 214, 0], 12)
  put(rubber, new CylinderGeometry(50, 54, 46, 40), [-440, 244, 0])
  block(metal, [134, 24, 86], [-430, 276, 0], 10)
  for (const z of [-26, 26]) screw([-400, 291, z])
  // Air guide from the front to the cover, and radiator hoses
  block(black, [230, 74, 130], [-70, 452, 330], 24, [0.06, 0, 0])
  block(black, [190, 64, 130], [-78, 452, 220], 26)
  put(rubber, new TorusGeometry(50, 7, 10, 40).scale(1.9, 0.62, 1), [-76, 452, 274])
  pipe(rubber, [[268, 232, 10], [330, 262, 90], [360, 300, 220], [366, 316, 340], [366, 300, 380]], 19)
  pipe(rubber, [[276, 190, -120], [330, 130, 20], [352, 20, 180], [356, -40, 330], [360, -50, 380]], 19)
  // Wiring
  pipe(black, [[560, 440, -120], [420, 404, -60], [330, 396, -40], [262, 400, -46]], 7)
  pipe(black, [[240, 452, -300], [200, 410, -250], [60, 420, -262], [-120, 410, -262]], 8)
  // Oil dipstick
  pipe(metal, [[-60, 120, 96], [-64, 250, 116], [-70, 360, 126]], 5)
  put(orange, new TorusGeometry(15, 4.5, 10, 28), [-71, 380, 128])
}

/**
 * A plain engine bay, seen from the front of the car with the bonnet up. It is
 * there so that the engine looks the way an owner knows it. Nothing in it is
 * measured, and it is not the bay of one certain model. +z points to the front
 * of the car, and the pulley end of the engine to its right side. `connect` adds
 * the mount, the hoses and the cables for an engine with other ones. With `own` the car
 * around it is there already, so only the things in the bay are built.
 */
export function buildBay(connect: Connect = usual, own = false): Group {
  const sets = new Map<Material, BufferGeometry[]>()
  const put = (m: Material, g: BufferGeometry, at: P = [0, 0, 0], turn: P = [0, 0, 0]) => {
    const own = g.index ? g.toNonIndexed() : g
    own.deleteAttribute('uv')
    own.rotateX(turn[0]).rotateY(turn[1]).rotateZ(turn[2]).translate(...at)
    sets.set(m, [...(sets.get(m) ?? []), own])
  }
  const paint = new MeshPhysicalMaterial({ color: '#31363d', metalness: 0.55, roughness: 0.42, clearcoat: 1, clearcoatRoughness: 0.08, side: DoubleSide })
  const primer = new MeshStandardMaterial({ color: '#272b31', metalness: 0.35, roughness: 0.55, side: DoubleSide })
  const black = new MeshStandardMaterial({ color: '#131416', metalness: 0, roughness: 0.6, side: DoubleSide })
  const rubber = new MeshStandardMaterial({ color: '#0f1011', metalness: 0, roughness: 0.85 })
  const metal = new MeshStandardMaterial({ color: '#9da1a5', metalness: 0.9, roughness: 0.42 })
  const white = new MeshPhysicalMaterial({ color: '#d9dad2', roughness: 0.35, transparent: true, opacity: 0.82 })
  const pink = new MeshStandardMaterial({ color: '#b4476a', roughness: 0.3 })
  const blue = new MeshStandardMaterial({ color: '#2b5f9e', roughness: 0.45 })
  const orange = new MeshStandardMaterial({ color: '#c8701f', roughness: 0.45 })
  const mat = new MeshStandardMaterial({ color: '#1b1c1e', roughness: 0.97, side: DoubleSide })
  const glass = new MeshPhysicalMaterial({ color: '#9fb0bd', roughness: 0.05, metalness: 0, transparent: true, opacity: 0.3 })

  const block = (m: Material, size: P, at: P, r = 6, turn: P = [0, 0, 0]) => put(m, new RoundedBoxGeometry(...size, 3, Math.min(r, Math.min(...size) / 2.01)), at, turn)
  const pipe = (m: Material, points: P[], r: number) => put(m, new TubeGeometry(new CatmullRomCurve3(points.map((p) => new Vector3(...p)), false, 'catmullrom', 0.35), points.length * 9, r, 12))
  const round = (m: Material, r1: number, r2: number, h: number, at: P, turn: P = [0, 0, 0]) => put(m, new CylinderGeometry(r1, r2, h, 40), at, turn)
  /** A pressed sheet: an outline seen from above or the front, with soft edges */
  const sheet = (m: Material, outline: [number, number][], depth: number, at: P, turn: P = [0, 0, 0], holes: [number, number, number][] = []) => {
    const shape = new Shape(outline.map(([x, y]) => new Vector2(x, y)))
    for (const [x, y, r] of holes) {
      const hole = new Shape()
      hole.absarc(x, y, r, 0, Math.PI * 2, true)
      shape.holes.push(hole)
    }
    put(m, new ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelSize: 3, bevelThickness: 3, bevelSegments: 2, curveSegments: 28 }), at, turn)
  }
  const screw = (at: P, turn: P = [0, 0, 0]) => put(metal, new CylinderGeometry(7, 7, 7, 6), at, turn)

  const [left, right] = [-560, 690]
  // ------------------------------------------------------------ body
  if (!own) {
    for (const s of [-1, 1] as const) {
      const x = s < 0 ? left : right
      // Inner wing with its step, and the shiny edge of the outer wing
      sheet(primer, [[-470, -260], [430, -260], [470, 180], [470, 380], [-470, 470]], 8, [x + s * 4, 0, 0], [0, -Math.PI / 2, 0])
      block(primer, [118, 14, 900], [x + s * 60, 452, -20], 6, [0.035, 0, 0])
      block(rubber, [16, 20, 880], [x + s * 112, 470, -20], 8, [0.035, 0, 0])
      block(paint, [170, 420, 1180], [x + s * 208, 276, -110], 46, [0.035, 0, 0])
      block(paint, [200, 380, 190], [x + s * 168, 240, 452], 74, [0, s * 0.3, 0])
      for (const z of [-360, -200, -20, 150, 320]) screw([x + s * 62, 461 - z * 0.035, z])
      // Strut tower
      const tx = x + s * -62
      put(primer, new LatheGeometry([[0, 0], [88, 0], [96, -6], [104, -40], [118, -260]].map(([r, y]) => new Vector2(r!, y!)), 48), [tx, 430, -250])
      put(rubber, new LatheGeometry([[0, 26], [26, 26], [34, 18], [50, 10], [56, 0], [0, 0]].map(([r, y]) => new Vector2(r!, y!)), 40), [tx, 431, -250])
      for (let i = 0; i < 3; i++) screw([tx + 70 * Math.cos(i * 2.09 + 0.5), 434, -250 + 70 * Math.sin(i * 2.09 + 0.5)])
      round(metal, 13, 13, 16, [tx, 462, -250])
    }
    // Bulkhead, water channel and the cover under the windscreen
    sheet(primer, [[left, -260], [right, -260], [right, 440], [left, 440]], 8, [0, 0, -452])
    block(mat, [1010, 430, 16], [60, 170, -430], 8)
    block(black, [1230, 96, 92], [65, 476, -470], 16)
    block(rubber, [1230, 16, 14], [65, 528, -424], 7)
    for (let i = 0; i < 26; i++) block(rubber, [26, 5, 46], [-420 + i * 38, 527, -480], 2)
    block(black, [1330, 22, 120], [65, 536, -560], 10, [-0.22, 0, 0])
    sheet(glass, [[-660, 0], [660, 0], [560, 420], [-560, 420]], 4, [65, 560, -610], [-0.98, 0, 0])
    for (const x of [-250, 330]) {
      round(metal, 11, 11, 30, [x, 552, -520])
      block(black, [430, 13, 20], [x + 190, 572, -552], 6, [-0.3, 0.05, 0.02])
    }
    // Lower tray, so that nobody looks through to the road
    block(black, [1260, 10, 980], [65, -262, 0], 4)
  }

  // ------------------------------------------------------------ front end
  if (!own) {
    block(primer, [1260, 74, 62], [65, 398, 452], 14)
    block(black, [1180, 16, 118], [65, 442, 420], 7)
    for (const x of [-430, -160, 290, 560]) screw([x, 452, 420])
    block(metal, [74, 30, 46], [65, 456, 452], 8)
    block(black, [44, 12, 30], [65, 470, 476], 5)
    block(paint, [1560, 250, 150], [65, 130, 560], 66)
    block(paint, [1300, 40, 80], [65, 262, 560], 18)
    block(black, [760, 96, 40], [65, 332, 528], 12)
    for (let i = 0; i < 4; i++) block(metal, [740, 5, 22], [65, 304 + i * 19, 546], 2)
    block(black, [980, 90, 20], [65, 110, 630], 10)
    for (const s of [-1, 1]) {
      block(black, [290, 140, 150], [65 + s * 556, 356, 440], 30)
      block(glass, [300, 132, 76], [65 + s * 556, 350, 540], 32, [0, s * 0.16, 0])
      put(metal, new SphereGeometry(52, 32, 20, 0, 6.3, 0, 1.5).rotateX(Math.PI / 2), [65 + s * 500, 348, 498])
      put(metal, new SphereGeometry(44, 32, 20, 0, 6.3, 0, 1.5).rotateX(Math.PI / 2), [65 + s * 612, 350, 490])
    }
  }
  // Radiator with its two fans
  block(metal, [690, 440, 34], [40, 130, 392], 6)
  for (const s of [-1, 1]) {
    block(black, [44, 470, 52], [40 + s * 362, 130, 392], 14)
    const x = 40 + s * 172
    sheet(black, [[-170, -215], [170, -215], [170, 215], [-170, 215]], 7, [x, 132, 358], [0, 0, 0], [[0, 0, 146]])
    put(black, new TorusGeometry(148, 8, 10, 56), [x, 132, 352])
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2 + s * 0.3
      put(black, new BoxGeometry(44, 108, 3).rotateY(0.5).translate(0, 86, 0).rotateZ(a), [x, 132, 352])
    }
    for (let i = 0; i < 4; i++) put(black, new BoxGeometry(10, 292, 8).rotateZ((i * Math.PI) / 4 + 0.2), [x, 132, 336])
    round(black, 46, 46, 42, [x, 132, 340], [Math.PI / 2, 0, 0])
  }

  // ------------------------------------------------------------ parts of the car around the engine
  // Battery with its cover, in front of the left strut tower
  block(black, [188, 210, 268], [520, 262, 96], 10)
  block(mat, [200, 150, 280], [520, 235, 96], 12)
  block(black, [194, 30, 274], [520, 372, 96], 10)
  block(orange, [34, 16, 40], [470, 391, 176], 5)
  pipe(rubber, [[472, 392, 170], [430, 404, 150], [380, 380, 90], [330, 300, 130], [250, 190, 190]], 9)
  pipe(rubber, [[566, 392, 20], [585, 405, -30], [610, 330, -60], [640, 200, -20]], 9)
  // Fuse box
  block(black, [132, 72, 214], [618, 436, 110], 12)
  for (let i = 0; i < 5; i++) block(black, [110, 6, 9], [618, 474, 40 + i * 35], 2)
  // Coolant tank: the white ball every Volkswagen owner knows
  put(white, new SphereGeometry(74, 48, 32).scale(1, 0.84, 1), [-440, 396, -30])
  put(pink, new SphereGeometry(69, 40, 20, 0, Math.PI * 2, Math.PI * 0.53, Math.PI * 0.47).scale(1, 0.84, 1), [-440, 396, -30])
  put(white, new TorusGeometry(74, 3.4, 10, 64).rotateX(Math.PI / 2), [-440, 396, -30])
  round(blue, 33, 33, 27, [-440, 466, -30])
  for (let i = 0; i < 14; i++) block(blue, [5, 26, 7], [-440 + 33 * Math.cos((i / 14) * 6.283), 466, -30 + 33 * Math.sin((i / 14) * 6.283)], 2, [0, -(i / 14) * 6.283, 0])
  // Washer filler
  const filler = own ? 402 : 462
  round(black, 22, 22, 92, [-508, filler - 50, 280])
  round(blue, 31, 31, 13, [-508, filler, 280])
  // Brake fluid and servo
  put(black, new CylinderGeometry(122, 128, 92, 56).rotateX(Math.PI / 2), [470, 300, -372])
  put(metal, new CapsuleGeometry(20, 96, 6, 20).rotateX(Math.PI / 2), [470, 300, -270])
  block(white, [72, 62, 128], [470, 366, -270], 16)
  round(black, 25, 25, 20, [470, 406, -250])
  round(orange, 15, 15, 4, [470, 418, -250])
  // Gearbox. The car brings its own
  if (!own) {
    put(metal, new CylinderGeometry(168, 176, 120, 56).rotateZ(Math.PI / 2), [306, -4, 0])
    put(metal, new CylinderGeometry(92, 132, 250, 40).rotateZ(Math.PI / 2), [482, 6, 14])
    put(metal, new CylinderGeometry(76, 84, 170, 40).rotateZ(Math.PI / 2), [440, -60, 150])
    for (let i = 0; i < 9; i++) block(metal, [200, 11, 12], [452, 20 + 108 * Math.cos(i * 0.5 - 2), 12 + 108 * Math.sin(i * 0.5 - 2)], 3, [i * 0.5 - 2, 0, 0])
    block(black, [70, 46, 60], [420, 152, 40], 12)
    block(metal, [150, 30, 74], [380, 205, 30], 10)
    pipe(rubber, [[420, 176, 40], [428, 260, -40], [400, 300, -200], [380, 260, -420]], 7)
  }
  // Wiring
  pipe(black, [[616, 420, 20], [560, 440, -120], [400, 440, -210], [240, 452, -300], [-120, 452, -340], [-380, 436, -330]], 14)
  pipe(black, [[-380, 436, -330], [-500, 420, -120], [-512, 420, 120], [-500, 410, 330]], 9)
  // Ground strap and brake line
  pipe(metal, [[470, 270, -260], [300, 430, -400], [-300, 430, -410], [-520, 380, -330]], 3.4)
  pipe(metal, [[480, 262, -250], [310, 420, -402], [-300, 418, -412], [-512, 360, -320]], 3.4)

  connect({ black, rubber, metal, orange, put, block, pipe, screw })

  // ------------------------------------------------------------ bonnet, held up
  if (!own) {
    const hinge: P = [65, 566, -520]
    sheet(paint, [[-700, 0], [700, 0], [680, 760], [560, 960], [-560, 960], [-680, 760]], 7, hinge, [Math.PI / 2 - 0.98, 0, 0])
    sheet(primer, [[-660, 30], [660, 30], [640, 740], [530, 920], [-530, 920], [-640, 740]], 10, [hinge[0], hinge[1] - 14, hinge[2] + 9], [Math.PI / 2 - 0.98, 0, 0], [[-430, 420, 130], [430, 420, 130], [-430, 160, 90], [430, 160, 90], [0, 810, 80], [-300, 800, 70], [300, 800, 70]])
    sheet(mat, [[-330, 90], [330, 90], [330, 660], [-330, 660]], 9, [hinge[0], hinge[1] - 30, hinge[2] + 20], [Math.PI / 2 - 0.98, 0, 0])
  }

  const group = new Group()
  for (const [m, list] of sets) {
    const mesh = new Mesh(mergeGeometries(list), m)
    mesh.receiveShadow = true
    // The open bonnet must not keep the light of the studio away
    mesh.castShadow = m !== paint && m !== mat && m !== glass && m !== primer
    group.add(mesh)
  }
  return group
}
