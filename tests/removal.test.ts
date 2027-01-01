import { InstancedMesh, Matrix4, Vector3, type BufferGeometry } from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { expect, test } from 'vitest'
import { FLIGHT } from '../src/core/apart'
import { meshesOf } from '../src/core/model'
import { removal } from '../src/engines/blf/removal'
import { loadModel } from './model'

/** Pairs that slide or press on each other on the way out. */
const sliding: [RegExp, RegExp, string][] = [
  [/(bolts|nuts|screws)(-\d)?$/, /^(cylinder-(block|head)|exhaust-manifold)$/, 'threads and bolt holes'],
  [/^belt$/, /pulley$|^alternator-rotor$/, 'the belt lies in the grooves'],
  [/^cam-adjuster-(housing|rotor)$/, /^cam-adjuster-(housing|rotor)$/, 'vanes in their chambers'],
  [/^coolant-hoses$/, /./, 'hose ends are pushed onto pipes'],
  [/^coolant-pipe$/, /^coolant-distribution-housing$/, 'pushed in with a seal'],
  [/^oil-cooler-pipes$/, /^oil-cooler$/, 'pushed in with a seal'],
  [/^(main|rod)-shells-\d$|^crankshaft$/, /^(main|rod)-shells-\d$|^crankshaft$/, 'the shaft lies in its bearings'],
  [/-(retainer|spring)-\d[ab]$/, /-valve-\d[ab]$/, 'slide along the valve stem'],
  [/^flap-va/, /^(intake-flaps|flap-vacuum-unit)$/, 'rod and hose connection'],
  [/^fuel-line$/, /^fuel-(pump|rail)$/, 'screwed connections'],
  [/^fuel-rail$/, /^injector/, 'injectors sit in the rail with a seal'],
  [/^oil-pump-(chain|cover|outer-rotor|control-ring)$/, /^(oil-pump-(sprocket|inner-rotor|outer-rotor|control-ring)|crank-sprocket)$/, 'teeth, shafts and rotors'],
  [/^timing-chain$/, /sprocket$|^cam-adjuster-(housing|cover)$/, 'the chain comes off over the teeth'],
  [/^(ring-|piston|rod)/, /^cylinder-block$/, 'rings touch the bore all the way up'],
  [/^rail-pins$/, /-rail$/, 'pins in their holes'],
]

test('a part that is free to go does not run into anything on its way off', () => {
  const model = loadModel()
  const trees = new Map<BufferGeometry, MeshBVH>()
  const treeOf = (g: BufferGeometry) => {
    let t = trees.get(g)
    if (!t) trees.set(g, (t = new MeshBVH(g)))
    return t
  }
  const solids = model.parts.flatMap((p) => meshesOf(p).flatMap((mesh) =>
    Array.from({ length: mesh instanceof InstancedMesh ? mesh.count : 1 }, (_, i) => {
      const at = mesh.matrixWorld.clone()
      const own = new Matrix4()
      if (mesh instanceof InstancedMesh) mesh.getMatrixAt(i, own)
      at.multiply(own)
      return { id: p.id, geometry: mesh.geometry, at, back: at.clone().invert(), box: mesh.geometry.boundingBox!.clone().applyMatrix4(at) }
    }),
  ))
  const steps = new Map(removal.map((s) => [s.id, s]))
  /** The part and everything on it, which goes along */
  const carried = (id: string): Set<string> => new Set([id, ...removal.filter((s) => s.on === id).flatMap((s) => [...carried(s.id)])])
  const held = (id: string, all = new Set<string>()): Set<string> => {
    for (const n of steps.get(id)!.needs) if (!all.has(n)) for (const c of carried(n)) if (c !== id) held(c, all.add(c))
    return all
  }
  const hits = new Map<string, number>()
  const local = new Matrix4()
  const moved = new Matrix4()
  for (const { id, towards } of removal) {
    // Copies add nothing new
    if (/-[2-5][ab]?$|-1b$/.test(id) && !id.startsWith('thermostat')) continue
    // Lifted together with its carrier first, and then free
    if (steps.get(id)!.needs.includes(steps.get(id)!.on)) continue
    const gone = held(id)
    const dir = new Vector3(...towards).normalize()
    const along = carried(id)
    const own = solids.filter((s) => along.has(s.id) && !gone.has(s.id))
    for (const d of [3, 12, 30, 60, FLIGHT]) {
      moved.makeTranslation(dir.clone().multiplyScalar(d))
      for (const a of own) {
        const box = a.box.clone().translate(dir.clone().multiplyScalar(d))
        for (const b of solids) {
          const name = a.id === id ? `${id} by ${b.id}` : `${id} (${a.id}) by ${b.id}`
          if (along.has(b.id) || gone.has(b.id) || hits.has(name) || !box.intersectsBox(b.box)) continue
          if (steps.get(a.id)!.on === b.id) continue
          if (sliding.some(([p, q]) => p.test(a.id) && q.test(b.id))) continue
          local.copy(b.back).multiply(moved).multiply(a.at)
          a.geometry.boundsTree = treeOf(a.geometry)
          if (treeOf(b.geometry).intersectsGeometry(a.geometry, local)) hits.set(name, d)
        }
      }
    }
  }
  expect([...hits].map(([n, d]) => `${n} at ${d}`).join('\n')).toBe('')
})
