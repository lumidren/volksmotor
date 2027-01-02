import type { Removal, Step } from '../../core/apart'

/** Part, direction, what it sits on, and what has to go first. `#` stands for the number in the id. */
export type Row = [id: string, towards: Removal['towards'] | ((number: string) => Removal['towards']), on: string, needs?: string[]]

export const up = [0, 1, 0] as const
export const down = [0, -1, 0] as const
export const pulley = [-1, 0, 0] as const
export const gearbox = [1, 0, 0] as const
/** The intake of these engines is at the front of the car, the exhaust at the back */
export const front = [0, 0, 1] as const
export const back = [0, 0, -1] as const
const block = 'cylinder-block'

/** Valves, pistons and crankshaft come apart in the same order in both 2.0 litre engines. */
export const coreRows = (crankNeeds: string[], capNeeds: string[], camshafts: Row[], headNeeds: string[] = []): Row[] => [
  ...camshafts,
  ...(['intake', 'exhaust'] as const).flatMap((s): Row[] => {
    const cam = s === 'intake' ? 'inlet-camshaft' : 'exhaust-camshaft'
    return [
      [`${s}-follower-#`, up, 'cylinder-head', [cam]],
      [`${s}-lifter-#`, [0, 0.883, s === 'intake' ? 0.469 : -0.469], 'cylinder-head', [`${s}-follower-#`]],
      [`${s}-retainer-#`, [0, 0.94, s === 'intake' ? 0.342 : -0.366], `${s}-valve-#`, [`${s}-follower-#`]],
      [`${s}-spring-#`, [0, 0.94, s === 'intake' ? 0.342 : -0.366], `${s}-valve-#`, [`${s}-retainer-#`]],
      [`${s}-valve-#`, [0, -0.94, s === 'intake' ? -0.342 : 0.366], 'cylinder-head', [`${s}-retainer-#`, `${s}-spring-#`, 'cylinder-head']],
    ]
  }),
  ['head-bolts', up, 'cylinder-head', ['inlet-camshaft', 'exhaust-camshaft']],
  ['cylinder-head', up, block, ['head-bolts', ...headNeeds]],
  ['head-gasket', up, block, ['cylinder-head']],
  ['ring-top-#', up, 'piston-#', ['cylinder-head', 'head-gasket', 'rod-cap-#', 'piston-#']],
  ['ring-second-#', up, 'piston-#', ['ring-top-#', 'piston-#']],
  ['ring-oil-#', up, 'piston-#', ['ring-second-#', 'piston-#']],
  ['pin-clips-#', gearbox, 'piston-#', ['piston-#']],
  ['piston-pin-#', gearbox, 'piston-#', ['pin-clips-#', 'piston-#']],
  ['rod-bolts-#', down, 'rod-cap-#', capNeeds],
  ['rod-cap-#', down, block, ['rod-bolts-#']],
  ['rod-shells-#', down, 'rod-#', ['rod-cap-#', 'piston-#']],
  ['piston-#', up, block, ['cylinder-head', 'head-gasket', 'rod-cap-#']],
  ['rod-#', down, 'piston-#', ['piston-pin-#', 'rod-cap-#', 'piston-#']],
  ['main-cap-bolts-#', down, 'main-cap-#', capNeeds],
  ['main-cap-#', down, block, ['main-cap-bolts-#']],
  ['crankshaft', down, block, ['main-cap-1', 'main-cap-2', 'main-cap-3', 'main-cap-4', 'main-cap-5', 'rod-cap-1', 'rod-cap-2', 'rod-cap-3', 'rod-cap-4', ...crankNeeds]],
  ['main-shells-#', down, block, ['crankshaft']],
]

const upTo = (n: number) => Array.from({ length: n }, (_, i) => String(i + 1))
const numbers = (id: string, cylinders: number): string[] => {
  if (/^(intake|exhaust)-(valve|spring|retainer|lifter|follower)/.test(id)) return upTo(cylinders).flatMap((c) => [`${c}a`, `${c}b`])
  return upTo(id.startsWith('main') ? cylinders + 1 : cylinders)
}
/** Writes out every step. `aside` moves whole assemblies beside the block in the end, so that everything fits on a screen. */
export const steps = (rows: readonly Row[], aside: Readonly<Record<string, readonly [number, number, number]>>, cylinders = 4): Step[] =>
  rows.flatMap(([id, towards, on, needs = []]) => (id.includes('#') ? numbers(id, cylinders) : ['']).map((n): Step => {
    const own = (s: string) => s.replace('#', n)
    return { id: own(id), towards: typeof towards === 'function' ? towards(n) : towards, on: own(on), ...(id in aside ? { aside: aside[id]! } : {}), needs: needs.map(own) }
  }))
