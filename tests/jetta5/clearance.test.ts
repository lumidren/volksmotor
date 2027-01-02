import { expect, it } from 'vitest'
import { crossing, type Touching } from '../shared/clearance'
import { loadExactModel as loadEngine } from '../bse/model'
import { loadExactModel } from './model'

/** Joints: here one part sits in the other on purpose. */
const touching: Touching = [
  [/^front-damper-rod/, /^front-(strut|top-mount)/, 'the rod slides in the strut and is bolted to the top mount'],
  [/^front-spring/, /^front-(top-mount|strut)/, 'the spring stands between its seats'],
  [/^front-link/, /^front-(strut|bar)/, 'coupling rod'],
  [/^front-ball-joint/, /^front-(arm|knuckle)/, 'ball joint'],
  [/^front-arm/, /^front-subframe$/, 'the two bushes of the arm'],
  [/^front-knuckle/, /^(front-(hub|caliper|strut)|track-rod)/, 'bolted or clamped'],
  [/^front-hub/, /^(front-(disc|wheel)|drive-shaft)/, 'bolted, and the joint of the shaft sits in it'],
  [/^(front|rear)-disc/, /^(front|rear)-wheel/, 'the wheel is bolted onto the disc'],
  [/^drive-shaft/, /^gearbox$/, 'the inner joint sits on the flange'],
  [/^(front-bar|steering-rack)$/, /^front-subframe$/, 'bolted'],
  [/^steering-rack$/, /^track-rod/, 'the inner joint sits in the boot'],
  [/^trailing-arm/, /^(trailing-bracket|rear-knuckle)/, 'bolted'],
  [/^(upper|tie|lower)-link/, /^rear-(knuckle|subframe)/, 'the eyes of the links'],
  [/^rear-spring/, /^(spring-seat|lower-link)/, 'the spring stands between its seats'],
  [/^rear-damper/, /^rear-(damper-rod|knuckle)/, 'the rod slides in the damper, and its foot is bolted'],
  [/^rear-hub/, /^rear-(disc|wheel|knuckle)/, 'bolted'],
  [/^rear-knuckle/, /^rear-(caliper|link)/, 'bolted'],
  [/^rear-bar$/, /^rear-(link|subframe)/, 'its joints and bearings'],
  [/^fuel-tank$/, /^(tank-straps|fuel-pump|filler-neck|vapour-line)$/, 'they are fixed to the tank'],
  [/^fuel-pump$/, /^(pump-ring|supply-line|return-line)$/, 'lines and ring on the flange'],
  [/^fuel-filter$/, /^(supply|return|engine)-line$/, 'the connections of the filter'],
  [/^engine-line$/, /^fuel-feed$/, 'the line meets the hose of the engine'],
  [/^exhaust-middle$/, /^(exhaust-rear|front-pipe)$/, 'the pipes are put together'],
  [/^vapour-line$/, /^charcoal-filter$/, 'the line is pushed on'],
]
const side = (id: string) => id.match(/-(left|right)$/)?.[1]

it('no two parts of the car, or of car and engine, pass through each other at any travel and steering', { timeout: 60000 }, () => {
  const car = loadExactModel()
  const engine = loadEngine()
  engine.pose(0)
  engine.root.updateMatrixWorld(true)
  const own = new Set(car.parts.map((p) => p.id))
  const poses = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1]].map(([t, s]) => () => car.pose(t! * car.travel, s!))
  const hits = crossing([...car.parts, ...engine.parts], poses, touching,
    // The engine has its own test. Both sides are mirrored, so the left one is enough, except beside the engine
    (a, b, pose) => (!own.has(a) && !own.has(b)) || (side(a) === 'right' && side(b) === 'right' && pose < 3 && !/shaft/.test(a + b)))
  expect(hits.join('\n')).toBe('')
})
