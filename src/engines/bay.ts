import {
  BoxGeometry, BufferGeometry, CapsuleGeometry, CatmullRomCurve3, Color, CylinderGeometry, DoubleSide, ExtrudeGeometry, Float32BufferAttribute, Group, LatheGeometry, Mesh,
  Matrix4, MeshStandardMaterial, Shape, SphereGeometry, TorusGeometry, TubeGeometry, Vector2, Vector3, type Material,
} from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

type P = [number, number, number]

/**
 * A plain engine bay, seen from the front of the car with the bonnet up. It is
 * there so that the engine looks the way an owner knows it. Nothing in it is
 * measured, and it is not the bay of one certain model. +z points to the front
 * of the car, and the pulley end of the engine to its right side.
 * `tall` leaves out what would stand where the intake pipes of a taller engine are.
 */
export function buildBay(color: string, tall = false): Group {
  const sets = new Map<Material, BufferGeometry[]>()
  const put = (m: Material, g: BufferGeometry, at: P = [0, 0, 0], turn: P = [0, 0, 0]) => {
    const own = g.index ? g.toNonIndexed() : g
    own.deleteAttribute('uv')
    own.rotateX(turn[0]).rotateY(turn[1]).rotateZ(turn[2]).translate(...at)
    sets.set(m, [...(sets.get(m) ?? []), own])
  }
  const paint = new MeshStandardMaterial({ color, envMapIntensity: 1.5, metalness: 0.62, roughness: 0.22, side: DoubleSide })
  // The same colour without its shine, as on the inside of a real body
  const inner = new MeshStandardMaterial({ color: new Color(color).multiplyScalar(0.62), metalness: 0.3, roughness: 0.55, side: DoubleSide })
  const chrome = new MeshStandardMaterial({ color: '#d5d8da', metalness: 1, roughness: 0.16, side: DoubleSide })
  const lens = new MeshStandardMaterial({ color: '#aab6c0', metalness: 0.9, roughness: 0.06 })
  const lamp = new MeshStandardMaterial({ color: '#e9eef2', emissive: '#dfe9f2', emissiveIntensity: 0.9, roughness: 0.4 })
  const clear = new MeshStandardMaterial({ color: '#c3d2dc', metalness: 0.2, roughness: 0.04, transparent: true, opacity: 0.16, depthWrite: false })
  const black = new MeshStandardMaterial({ color: '#131416', metalness: 0, roughness: 0.6, side: DoubleSide })
  const rubber = new MeshStandardMaterial({ color: '#0f1011', metalness: 0, roughness: 0.85 })
  const metal = new MeshStandardMaterial({ color: '#9da1a5', metalness: 0.9, roughness: 0.42 })
  const white = new MeshStandardMaterial({ color: '#d9dad2', roughness: 0.35, transparent: true, opacity: 0.86 })
  const pink = new MeshStandardMaterial({ color: '#b4476a', roughness: 0.3 })
  const blue = new MeshStandardMaterial({ color: '#2b5f9e', roughness: 0.45 })
  const orange = new MeshStandardMaterial({ color: '#c8701f', roughness: 0.45 })
  const mat = new MeshStandardMaterial({ color: '#1b1c1e', roughness: 0.97, side: DoubleSide })
  const glass = new MeshStandardMaterial({ color: '#9fb0bd', roughness: 0.05, metalness: 0, transparent: true, opacity: 0.3 })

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
  /** A smooth skin over rows of points. Each row runs across the body, and the rows follow each other along it. */
  const skin = (m: Material, rows: P[][], fine = 5) => {
    const curve = (points: P[], n: number) => new CatmullRomCurve3(points.map((p) => new Vector3(...p)), false, 'centripetal').getPoints(n)
    const across = rows.map((r) => curve(r, (r.length - 1) * fine))
    const lines = across[0]!.map((_, i) => curve(across.map((r) => r[i]!.toArray() as P), (rows.length - 1) * fine))
    const [w, l] = [lines.length, lines[0]!.length]
    const g = new BufferGeometry()
    g.setAttribute('position', new Float32BufferAttribute(Array.from({ length: l }, (_, j) => lines.flatMap((line) => line[j]!.toArray())).flat(), 3))
    const index: number[] = []
    for (let j = 0; j < l - 1; j++) for (let i = 0; i < w - 1; i++) {
      const k = j * w + i
      index.push(k, k + 1, k + w, k + 1, k + w + 1, k + w)
    }
    g.setIndex(index)
    g.computeVertexNormals()
    put(m, g)
  }
  const middle = (left + right) / 2
  /** How far the front of the car reaches forward, for a distance from its middle */
  const nose = (x: number) => 612 - 170 * (Math.abs(x) / 880) ** 2.7
  // ------------------------------------------------------------ body
  for (const s of [-1, 1] as const) {
    const x = s < 0 ? left : right
    // Inner wing, and the edge with the gutter that the bonnet closes on
    sheet(inner, [[-470, -260], [430, -260], [470, 180], [470, 380], [-470, 470]], 8, [x + s * 4, 0, 0], [0, -Math.PI / 2, 0])
    block(inner, [70, 12, 900], [x + s * 34, 444, -20], 5, [0.035, 0, 0])
    block(inner, [10, 34, 900], [x + s * 70, 456, -20], 4, [0.035, 0, 0])
    block(rubber, [11, 15, 880], [x + s * 84, 463, -20], 5, [0.035, 0, 0])
    // Outer wing: round over the wheel, lower and narrower towards the headlight
    const wing = (z: number, out: number, up: number): P[] => ([[96, 440], [102, 462], [130, 480], [180, 489], [232, 482], [272, 456], [296, 405], [306, 330], [306, 230], [296, 110]] as const).map(([d, y]) => [x + s * (d < 110 ? d : 102 + (d - 102) * out), y + up - z * 0.035, z])
    const rows = [wing(-760, 0.98, 18), wing(-560, 1, 10), wing(-300, 1.03, 2), wing(-60, 1.05, 0), wing(160, 1.05, -2), wing(300, 1.02, -6), wing(390, 0.96, -14), wing(440, 0.9, -28), wing(474, 0.82, -50), wing(496, 0.73, -84), wing(504, 0.66, -128)]
    skin(paint, s < 0 ? rows : rows.reverse())
    for (const z of [-360, -200, -20, 150, 320]) screw([x + s * 34, 454 - z * 0.035, z])
    // Strut tower
    const tx = x + s * -62
    put(inner, new LatheGeometry([[0, 0], [88, 0], [96, -6], [104, -40], [118, -260]].map(([r, y]) => new Vector2(r!, y!)), 48), [tx, 430, -250])
    put(rubber, new LatheGeometry([[0, 26], [26, 26], [34, 18], [50, 10], [56, 0], [0, 0]].map(([r, y]) => new Vector2(r!, y!)), 40), [tx, 431, -250])
    for (let i = 0; i < 3; i++) screw([tx + 70 * Math.cos(i * 2.09 + 0.5), 434, -250 + 70 * Math.sin(i * 2.09 + 0.5)])
    round(metal, 13, 13, 16, [tx, 462, -250])
  }
  // Bulkhead, water channel and the cover under the windscreen
  sheet(inner, [[left, -260], [right, -260], [right, 440], [left, 440]], 8, [0, 0, -452])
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
  block(black, [1120, 10, 860], [65, -262, -30], 4)


  // ------------------------------------------------------------ front end
  /** One line along the front of the car, `back` behind its foremost place */
  const along = (y: number, back: number, from = -880, to = 880, n = 15, lower = 0): P[] => Array.from({ length: n }, (_, i) => {
    const d = from + ((to - from) * i) / (n - 1)
    return [middle + d, y - lower * (Math.abs(d) / 880) ** 2, nose(d) - back]
  })
  // Bumper, from its upper edge down to the lip
  skin(paint, [along(296, 46), along(292, 20), along(276, 4), along(236, -8), along(196, -6), along(168, 8), along(158, 30)], 4)
  skin(black, [along(160, 30), along(150, 24), along(110, 30), along(76, 24), along(66, 4), along(58, 2), along(50, 30)], 3)
  skin(black, [along(54, 34), along(0, 70), along(-90, 110), along(-250, 150)], 3)
  for (let i = 0; i < 4; i++) skin(black, [along(146 - i * 19, 6, -420, 420, 9), along(138 - i * 19, 2, -420, 420, 9), along(138 - i * 19, 22, -420, 420, 9)], 3)
  // Carrier of the lock, with its cover
  block(inner, [1230, 54, 58], [middle, 404, 446], 12)
  sheet(black, [[-575, -66], [-520, -92], [520, -92], [575, -66], [590, 40], [420, 66], [-420, 66], [-590, 40]], 8, [middle, 452, 420], [Math.PI / 2, 0, 0])
  for (const x of [-500, -250, 250, 500]) block(black, [150, 6, 92], [middle + x * 0.94, 456, 420], 3)
  for (const x of [-470, -170, 170, 470]) screw([middle + x, 462, 378])
  block(metal, [74, 30, 46], [middle, 458, 462], 8)
  block(black, [44, 12, 30], [middle, 474, 482], 5)
  // Grille between the headlights, in a bright frame
  skin(black, [along(300, 62, -345, 345, 9), along(396, 74, -345, 345, 9)], 4)
  for (let i = 0; i < 5; i++) skin(chrome, [along(311 + i * 19, 40, -330, 330, 9), along(315 + i * 19, 32, -330, 330, 9), along(319 + i * 19, 42, -330, 330, 9)], 3)
  for (const y of [300, 398]) pipe(chrome, along(y, 36, -345, 345, 11), 4)
  for (const s of [-1, 1]) pipe(chrome, [[middle + s * 345, 300, nose(345) - 36], [middle + s * 350, 350, nose(350) - 38], [middle + s * 345, 398, nose(345) - 42]], 4)
  for (const s of [-1, 1] as const) {
    // Headlight: dark housing, two lamps with bright rings, a strip of light and a clear cover
    const strip = (y: number, back: number, n = 7) => {
      const points = along(y, back, s < 0 ? -772 : 362, s < 0 ? -362 : 772, n)
      return points.map(([x, h, z], i): P => [x, h + 20 * ((s < 0 ? n - 1 - i : i) / (n - 1)) ** 2 * (y > 340 ? 0.2 : 1), z])
    }
    skin(black, [strip(302, 26), strip(306, 120), strip(350, 138), strip(392, 126), strip(398, 52)], 4)
    for (const [d, r] of [[462, 41], [590, 46]] as const) {
      const at: P = [middle + s * d, 350 + (d > 500 ? 5 : 0), nose(d) - 58]
      const turn: P = [Math.PI / 2, 0, 0]
      put(chrome, new LatheGeometry([[r - 9, -34], [r - 3, -16], [r, 2], [r + 5, 6], [r + 6, 0], [r + 2, -6]].map(([a, h]) => new Vector2(a!, h!)), 48), at, turn)
      put(lens, new SphereGeometry(r - 7, 36, 18, 0, 6.3, 0, 1.25).scale(1, 0.55, 1), [at[0], at[1], at[2] - 26], turn)
    }
    pipe(lamp, strip(311, 52), 3.4)
    skin(clear, [strip(300, 34), strip(312, 10), strip(350, 8), strip(384, 26), strip(397, 52)], 4)
    pipe(rubber, [...strip(300, 32), ...strip(398, 50).reverse()], 3)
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
  pipe(rubber, [[-400, 360, -60], [-350, 350, -150], [-250, 420, -290], [120, 440, -330], [280, 360, -230], [262, 300, -150]], 10)
  pipe(rubber, [[-440, 335, -30], [-430, 250, -40], [-400, 170, -90], [-330, 150, -150]], 12)
  // Washer filler
  round(black, 22, 22, 92, [-508, 412, 280])
  round(blue, 31, 31, 13, [-508, 462, 280])
  // Brake fluid and servo
  put(black, new CylinderGeometry(122, 128, 92, 56).rotateX(Math.PI / 2), [470, 300, -372])
  put(metal, new CapsuleGeometry(20, 96, 6, 20).rotateX(Math.PI / 2), [470, 300, -270])
  block(white, [72, 62, 128], [470, 366, -270], 16)
  round(black, 25, 25, 20, [470, 406, -250])
  round(orange, 15, 15, 4, [470, 418, -250])
  // Gearbox
  put(metal, new CylinderGeometry(168, 176, 120, 56).rotateZ(Math.PI / 2), [306, -4, 0])
  put(metal, new CylinderGeometry(92, 132, 250, 40).rotateZ(Math.PI / 2), [482, 6, 14])
  put(metal, new CylinderGeometry(76, 84, 170, 40).rotateZ(Math.PI / 2), [440, -60, 150])
  for (let i = 0; i < 9; i++) block(metal, [200, 11, 12], [452, 20 + 108 * Math.cos(i * 0.5 - 2), 12 + 108 * Math.sin(i * 0.5 - 2)], 3, [i * 0.5 - 2, 0, 0])
  block(black, [70, 46, 60], [420, 152, 40], 12)
  block(metal, [150, 30, 74], [380, 205, 30], 10)
  pipe(rubber, [[420, 176, 40], [428, 260, -40], [400, 300, -200], [380, 260, -420]], 7)
  // Engine mount at the pulley end
  block(metal, [150, 34, 96], [-392, 214, 0], 12)
  put(rubber, new CylinderGeometry(50, 54, 46, 40), [-440, 244, 0])
  block(metal, [134, 24, 86], [-430, 276, 0], 10)
  for (const z of [-26, 26]) screw([-400, 291, z])
  // Air guide from the front to the cover, and radiator hoses
  block(black, [230, 74, 130], [-70, 452, 330], 24, [0.06, 0, 0])
  if (!tall) {
    block(black, [190, 64, 130], [-78, 452, 220], 26)
    put(rubber, new TorusGeometry(50, 7, 10, 40).scale(1.9, 0.62, 1), [-76, 452, 274])
  }
  pipe(rubber, [[268, 232, 10], [330, 262, 90], [360, 300, 220], [366, 316, 340], [366, 300, 380]], 19)
  pipe(rubber, [[276, 190, -120], [330, 130, 20], [352, 20, 180], [356, -40, 330], [360, -50, 380]], 19)
  // Wiring
  pipe(black, [[616, 420, 20], [560, 440, -120], [400, 440, -210], [240, 452, -300], [-120, 452, -340], [-380, 436, -330]], 14)
  pipe(black, [[560, 440, -120], [420, 404, -60], [330, 396, -40], [262, 400, -46]], 7)
  pipe(black, [[240, 452, -300], [200, 410, -250], [60, 420, -262], [-120, 410, -262]], 8)
  pipe(black, [[-380, 436, -330], [-500, 420, -120], [-512, 420, 120], [-500, 410, 330]], 9)
  // Oil dipstick
  if (!tall) {
    pipe(metal, [[-60, 120, 96], [-64, 250, 116], [-70, 360, 126]], 5)
    put(orange, new TorusGeometry(15, 4.5, 10, 28), [-71, 380, 128])
  }
  // Ground strap and brake line
  pipe(metal, [[470, 270, -260], [300, 430, -400], [-300, 430, -410], [-520, 380, -330]], 3.4)
  pipe(metal, [[480, 262, -250], [310, 420, -402], [-300, 418, -412], [-512, 360, -320]], 3.4)

  // ------------------------------------------------------------ bonnet, held up
  const hinge: P = [65, 566, -520]
  const open = Math.PI / 2 - 0.98
  sheet(paint, [[-700, 0], [700, 0], [680, 760], [560, 960], [-560, 960], [-680, 760]], 7, hinge, [open, 0, 0])
  // Inner frame with its openings, and the mat that swallows noise, held by clips
  sheet(inner, [[-660, 30], [660, 30], [640, 740], [530, 920], [-530, 920], [-640, 740]], 12, [hinge[0], hinge[1] - 15, hinge[2] + 10], [open, 0, 0], [[-470, 520, 92], [470, 520, 92], [-500, 250, 84], [500, 250, 84], [-360, 820, 62], [360, 820, 62], [-150, 838, 54], [150, 838, 54]])
  const turned = new Matrix4().makeTranslation(hinge[0], hinge[1] - 32, hinge[2] + 21).multiply(new Matrix4().makeRotationX(open))
  const mount = (m: Material, g: BufferGeometry) => put(m, g.applyMatrix4(turned))
  mount(mat, new RoundedBoxGeometry(690, 620, 14, 4, 7).translate(0, 400, 0))
  for (const y of [180, 290, 400, 510, 620]) mount(rubber, new RoundedBoxGeometry(660, 5, 20, 2, 2.4).translate(0, y, 0))
  for (const x of [-220, 0, 220]) mount(rubber, new RoundedBoxGeometry(5, 590, 20, 2, 2.4).translate(x, 400, 0))
  for (const x of [-325, -110, 110, 325]) for (const y of [112, 688]) mount(black, new CylinderGeometry(11, 11, 8, 24).rotateX(Math.PI / 2).translate(x, y, 9))
  mount(metal, new RoundedBoxGeometry(60, 26, 40, 3, 5).translate(0, 905, 16))

  const group = new Group()
  for (const [m, list] of sets) {
    const mesh = new Mesh(mergeGeometries(list), m)
    mesh.receiveShadow = true
    // The open bonnet must not keep the light of the studio away
    mesh.castShadow = ![paint, inner, mat, glass, clear, rubber].includes(m as MeshStandardMaterial)
    group.add(mesh)
  }
  return group
}
