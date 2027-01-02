import { Box3, Group, Matrix4, Mesh, MeshStandardMaterial, Vector3, type BufferGeometry, type Material } from 'three'
import { material, type SurfaceName } from '../../../core/materials'
import { meshesOf, type EnginePart } from '../../../core/model'
import type { CarModel, Focus } from '../../car'
import { axles, drive, front, middle, road, size, strut, x, y, z } from '../build/layout'
import type { Shapes } from '../build/shapes'
import { runs } from './flows'
import { frontPlace, rearPlace, type FrontPlace, type RearPlace } from './linkage'

/** Largest way of a wheel, up and down. Estimated */
export const TRAVEL = 55
/** Way of the steering rack to each side */
export const RACK = 50

const paint = (colour: string, roughness: number, metalness = 0) => new MeshStandardMaterial({ color: colour, roughness, metalness })

/** Puts the parts of the car together around the engine, which stays where it is. */
export function assemble(shapes: Shapes): CarModel {
  const root = new Group()
  const parts: EnginePart[] = []
  const clear = new Set<EnginePart>()
  const looks = { blue: paint('#2c62b0', 0.45), rim: paint('#c9cccf', 0.24, 0.85), tyre: paint('#121213', 0.88), white: paint('#d7d6cd', 0.5), foam: paint('#c99a3c', 0.8) }
  const add = (id: string, parent: Group, list: readonly (readonly [keyof Shapes, SurfaceName | keyof typeof looks])[]): EnginePart => {
    const meshes = list.map(([shape, look]) => {
      const m: Material = look in looks ? looks[look as keyof typeof looks] : material(look as SurfaceName)
      const mesh = new Mesh(shapes[shape] as BufferGeometry, m)
      mesh.matrixAutoUpdate = false
      mesh.castShadow = mesh.receiveShadow = true
      parent.add(mesh)
      return mesh
    })
    const part: EnginePart = { id, mesh: meshes[0]!, more: meshes.slice(1), surface: 'castIron', cutGroup: id }
    parts.push(part)
    return part
  }
  const frames = (at: number) => [1, -1].map((side) => {
    const g = new Group()
    g.position.set(middle, road, at)
    g.scale.x = side
    root.add(g)
    return g
  }) as [Group, Group]

  const [frontLeft, frontRight] = frames(axles.front.z)
  const [rearLeft, rearRight] = frames(axles.rear.z)
  const moving: { mesh: Mesh; place: (p: { front: Record<'left' | 'right', FrontPlace>; rear: RearPlace }) => Matrix4 }[] = []
  const moves = (part: EnginePart, place: (typeof moving)[number]['place']) => meshesOf(part).forEach((mesh) => moving.push({ mesh, place }))

  for (const [side, f, r] of [['left', frontLeft, rearLeft], ['right', frontRight, rearRight]] as const) {
    const ahead = (name: string, list: Parameters<typeof add>[2], with_: keyof FrontPlace | null) => {
      const part = add(`${name}-${side}`, f, list)
      if (with_) moves(part, (p) => p.front[side][with_])
      return part
    }
    const behind = (name: string, list: Parameters<typeof add>[2], with_: keyof RearPlace | null) => {
      const part = add(`${name}-${side}`, r, list)
      if (with_) moves(part, (p) => p.rear[with_])
      return part
    }
    ahead('front-strut', [['strut', 'blackPlastic']], 'wheel')
    const rod = add(`front-damper-rod-${side}`, f, [['damperRod', 'polishedSteel'], ['bumpStop', 'foam']])
    moves(rod, (p) => p.front[side].rod)
    ahead('front-spring', [['frontSpring', 'springSteel']], 'spring')
    ahead('front-top-mount', [['topMount', 'rubber']], null)
    ahead('front-arm', [['lowerArm', 'castIron']], 'arm')
    ahead('front-ball-joint', [['ballJoint', 'forgedSteel']], 'arm')
    ahead('front-knuckle', [['knuckle', 'castIron']], 'wheel')
    ahead('front-hub', [['hub', 'forgedSteel']], 'wheel')
    ahead('front-disc', [['frontDisc', 'polishedSteel']], 'wheel')
    ahead('front-caliper', [['caliper', 'castAluminium'], ['frontHose', 'rubber']], 'wheel')
    moving.splice(moving.findIndex((m) => m.mesh.geometry === shapes.frontHose && m.mesh.parent === f), 1)
    moves({ id: '', mesh: parts.at(-1)!.more![0]!, surface: 'rubber', cutGroup: '' }, (p) => p.front[side].hose)
    ahead('track-rod', [['trackRod', 'forgedSteel']], 'trackRod')
    ahead('front-link', [['frontLink', 'forgedSteel']], 'link')
    ahead('drive-shaft', [[side === 'left' ? 'shaftLeft' : 'shaftRight', 'rodSteel']], 'shaft')

    behind('trailing-arm', [['trailingArm', 'blackPlastic']], 'trailing')
    behind('trailing-bracket', [['trailingBracket', 'boltSteel']], null)
    behind('upper-link', [['upperLink', 'castIron']], 'upper')
    behind('tie-link', [['tieLink', 'forgedSteel']], 'tie')
    behind('lower-link', [['lowerLink', 'boltSteel']], 'lower')
    behind('rear-spring', [['rearSpring', 'springSteel']], 'spring')
    behind('spring-seat', [['springSeat', 'rubber']], null)
    behind('rear-damper', [['rearDamper', 'blackPlastic']], 'damper')
    moves(add(`rear-damper-rod-${side}`, r, [['rearRod', 'polishedSteel'], ['rearTop', 'castAluminium']]), (p) => p.rear.rod)
    behind('rear-knuckle', [['rearKnuckle', 'castIron']], 'wheel')
    behind('rear-hub', [['rearHub', 'forgedSteel']], 'wheel')
    behind('rear-disc', [['rearDisc', 'polishedSteel']], 'wheel')
    behind('rear-caliper', [['rearCaliper', 'castAluminium']], 'wheel')
    behind('rear-link', [['rearLink', 'forgedSteel']], 'link')
    for (const [name, half, h, parent, place] of [
      ['front-wheel', axles.front.half, 316, f, (p: Parameters<(typeof moving)[number]['place']>[0]) => p.front[side].wheel],
      ['rear-wheel', axles.rear.half, 316, r, (p: Parameters<(typeof moving)[number]['place']>[0]) => p.rear.wheel],
    ] as const) {
      const part = add(`${name}-${side}`, parent, [['rim', 'rim'], ['tyre', 'tyre']])
      const rest = new Matrix4().makeTranslation(half, h, 0)
      moves(part, (p) => place(p).clone().multiply(rest))
      clear.add(part)
    }
    // The discs are built around their own middle
    for (const [name, half, place] of [['front-disc', axles.front.half, (p: Parameters<(typeof moving)[number]['place']>[0]) => p.front[side].wheel], ['rear-disc', axles.rear.half, (p: Parameters<(typeof moving)[number]['place']>[0]) => p.rear.wheel]] as const) {
      const { mesh } = parts.find((q) => q.id === `${name}-${side}`)!
      const rest = new Matrix4().makeTranslation(half + 54, 316, 0)
      moving.find((m) => m.mesh === mesh)!.place = (p) => place(p).clone().multiply(rest)
    }
  }
  moves(add('front-bar', frontLeft, [['frontBar', 'forgedSteel']]), (p) => p.front.left.bar)
  add('steering-rack', frontLeft, [['rack', 'castAluminium']])
  add('front-subframe', frontLeft, [['frontFrame', 'castAluminium']])
  moves(add('rear-bar', rearLeft, [['rearBar', 'forgedSteel']]), (p) => p.rear.bar)
  add('rear-subframe', rearLeft, [['rearFrame', 'boltSteel']])

  const own = new Group()
  root.add(own)
  clear.add(add('fuel-tank', own, [['tank', 'blackPlastic']]))
  add('tank-straps', own, [['straps', 'gasketSteel']])
  add('fuel-pump', own, [['pump', 'white']])
  add('pump-ring', own, [['lockRing', 'gasketSteel']])
  add('fuel-filter', own, [['filter', 'polishedSteel'], ['filterClamp', 'boltSteel']])
  add('supply-line', own, [['supply', 'blackPlastic']])
  add('return-line', own, [['returnLine', 'blue']])
  add('engine-line', own, [['engineLine', 'blackPlastic']])
  add('filler-neck', own, [['fillerNeck', 'blackPlastic'], ['cap', 'rubber']])
  add('vapour-line', own, [['breather', 'rubber']])
  add('charcoal-filter', own, [['charcoal', 'blackPlastic']])
  add('gearbox', own, [['gearbox', 'castAluminium']])
  add('exhaust-middle', own, [['exhaustMiddle', 'exhaustSteel']])
  add('exhaust-rear', own, [['exhaustRear', 'exhaustSteel']])

  const pose = (travel: number, steer: number) => {
    // The steering rack lies behind the axle: to steer left it moves to the right
    const all = { front: { left: frontPlace(travel, -steer * RACK, drive.left, strut), right: frontPlace(travel, steer * RACK, drive.right, strut) }, rear: rearPlace(travel) }
    for (const { mesh, place } of moving) mesh.matrix.copy(place(all))
    root.updateMatrixWorld(true)
  }
  pose(0, 0)
  const box = (a: [number, number, number], b: [number, number, number]) => new Box3().setFromPoints([new Vector3(x(a[0]), y(a[1]), z(a[2])), new Vector3(x(b[0]), y(b[1]), z(b[2]))])
  const boxes: Record<Focus, Box3> = {
    car: box([-size.width / 2, 0, 0], [size.width / 2, size.height, size.length]),
    front: box([-870, 0, front - axles.front.z - 330], [870, 820, front - axles.front.z + 400]),
    rear: box([-870, 0, front - axles.rear.z - 440], [870, 760, front - axles.rear.z + 340]),
    fuel: box([-620, 150, 560], [260, 800, 3700]),
    engine: box([-620, 120, 150], [640, 860, 1150]),
  }
  return { root, parts, clear, pose, travel: TRAVEL, boxes, runs, road }
}
