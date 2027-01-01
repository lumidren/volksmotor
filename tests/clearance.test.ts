import { Box3, InstancedMesh, Matrix4, type BufferGeometry } from 'three'
import { meshesOf } from '../src/core/model'
import { MeshBVH } from 'three-mesh-bvh'
import { expect, it } from 'vitest'
import { loadExactModel } from './model'

/** Surfaces that touch on purpose, with the reason. */
const touching: readonly (readonly [RegExp, RegExp, string])[] = [
  [/camshaft$/, /follower/, 'the cam rolls on the roller'],
  [/follower/, /valve-\d/, 'the finger presses on the valve stem'],
  [/follower/, /lifter/, 'the finger rests on the ball of the lifter'],
  [/fuel-pump-tappet/, /inlet-camshaft$/, 'the double cam pushes the tappet'],
  [/^belt$/, /pulley$|roller$|alternator-rotor/, 'the belt runs on its pulleys'],
  [/cylinder-block/, /oil-pump-tensioner-spring/, 'the pin of the spring is pressed into the block'],
  [/coolant-hoses/, /distribution-housing|oil-cooler-pipes|egr-valve/, 'hoses are pushed over their spigots'],
  [/^oil-cooler$/, /oil-cooler-pipes/, 'the pipes are soldered into the cooler'],
  [/intake-flaps/, /flap-vacuum-unit/, 'the rod of the vacuum unit holds the lever of the flaps'],
  [/flap-valve-n316/, /flap-vacuum-unit|intake-manifold-upper/, 'its hoses are pushed on, and it is clipped to the manifold'],
  [/engine-cover-base/, /sensor-g299/, 'the sender is pushed into the wall of the filter housing'],
  [/^catalyst$/, /lambda-probe/, 'the probe is screwed into the catalyst'],
  [/timing-chain/, /sprocket$|adjuster-housing|rail$/, 'the chain runs on its teeth and rails; tested in timing.test.ts'],
]

it('no two parts pass through each other at any crank angle', { timeout: 60000 }, () => {
  const model = loadExactModel()
  // Every solid thing in the engine; chain links are covered by timing.test.ts
  const things = model.parts.filter((p) => !p.id.endsWith('-chain')).flatMap((p) =>
    meshesOf(p).flatMap((mesh) => {
      if (!(mesh instanceof InstancedMesh)) return [{ id: p.id, geometry: mesh.geometry as BufferGeometry, place: () => mesh.matrixWorld }]
      return Array.from({ length: mesh.count }, (_, i) => {
        const own = new Matrix4()
        mesh.getMatrixAt(i, own)
        return { id: p.id, geometry: mesh.geometry as BufferGeometry, place: () => own.clone().premultiply(mesh.matrixWorld) }
      })
    }),
  )
  const trees = new Map(things.map((t) => [t.geometry, new MeshBVH(t.geometry)]))
  // Parts of one body never move against each other, so they are compared once
  const body = (id: string) => {
    const number = id.match(/\d[ab]?$/)?.[0] ?? ''
    if (/^(crankshaft|crank-sprocket|crank-pulley|flywheel)/.test(id)) return 'crankshaft'
    if (/^oil-pump-(inner-rotor|sprocket)/.test(id)) return 'oil pump shaft'
    if (/^(oil-pump-(outer-rotor|control-)|thermostat-\d|throttle-plate|intake-flaps|belt-tensioner-roller|alternator-rotor|fuel-pump-(tappet|plunger|spring)|coolant-pump-(impeller|pulley))/.test(id)) return id
    if (/^rod/.test(id)) return `rod ${number}`
    if (/^(piston|pin|ring)-/.test(id)) return `piston ${number}`
    if (/^(intake|exhaust)-(valve|retainer)/.test(id)) return id.replace('retainer', 'valve')
    if (/^(intake|exhaust)-(spring|follower)/.test(id)) return id
    if (/^(inlet-camshaft|cam-adjuster-rotor|cam-adjuster-bolt)$/.test(id)) return 'inlet camshaft'
    if (/^(exhaust-camshaft|exhaust-sprocket.*)$/.test(id)) return 'exhaust camshaft'
    if (/^cam-adjuster-(housing|cover)$/.test(id)) return 'adjuster'
    return 'block'
  }
  const hits = new Set<string>()
  const toLocal = new Matrix4()
  // Two turns in uneven steps, with the cam adjuster at each end of its range in turn
  for (let angle = 0; angle < 720; angle += 37) {
    model.pose(angle, { advance: (angle / 37) % 2 ? model.maxAdvance : 0, oilControl: (angle / 37) % 3 ? 0 : 1, thermostats: (angle / 37) % 2 ? [1, 1] : [0, 0], throttle: (angle / 37) % 2, flaps: (angle / 37) % 2 })
    model.root.updateMatrixWorld(true)
    const places = things.map((t) => t.place())
    const boxes = things.map((t, i) => new Box3().copy(t.geometry.boundingBox!).applyMatrix4(places[i]!))
    for (let i = 0; i < things.length; i++) {
      for (let j = i + 1; j < things.length; j++) {
        const a = things[i]!
        const b = things[j]!
        if (a.id === b.id) continue
        const name = `${a.id} and ${b.id}`
        // Cylinders 3 and 4 are copies of 1 and 2, so their motion adds nothing new
        if (angle > 0 && /[34][ab]?$/.test(`${a.id} ${b.id}`)) continue
        if (hits.has(name) || (angle > 0 && body(a.id) === body(b.id))) continue
        if (!boxes[i]!.intersectsBox(boxes[j]!)) continue
        if (touching.some(([p, q]) => (p.test(a.id) && q.test(b.id)) || (p.test(b.id) && q.test(a.id)))) continue
        toLocal.copy(places[i]!).invert().multiply(places[j]!)
        b.geometry.boundsTree = trees.get(b.geometry)!
        if (trees.get(a.geometry)!.intersectsGeometry(b.geometry, toLocal)) hits.add(name)
      }
    }
  }
  expect([...hits].join("\n")).toBe("")
})
