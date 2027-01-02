import type { WebGLRenderer } from 'three'
import { expect, test } from 'vitest'
import { GpuClock } from '../src/core/gpuClock'

/** A graphics chip that answers two pictures late. */
function chip(has = true) {
  const queries: { ms: number; ready: number; gone: boolean }[] = []
  let picture = 0
  let open = 0
  const gl = {
    QUERY_RESULT_AVAILABLE: 1, QUERY_RESULT: 2, broken: false, next: 5,
    getExtension: () => (has ? { TIME_ELAPSED_EXT: 7, GPU_DISJOINT_EXT: 8 } : null),
    createQuery: () => ({ ms: 0, ready: Infinity, gone: false }),
    beginQuery(_: number, q: (typeof queries)[number]) {
      expect(++open).toBe(1)
      queries.push(q)
    },
    endQuery() {
      open--
      Object.assign(queries.at(-1)!, { ms: gl.next, ready: ++picture + 2 })
    },
    getQueryParameter: (q: (typeof queries)[number], what: number) => {
      expect(q.gone).toBe(false)
      return what === 1 ? q.ready <= picture : q.ms * 1e6
    },
    getParameter: () => gl.broken,
    deleteQuery: (q: (typeof queries)[number]) => (q.gone = true),
  }
  return { gl, queries, clock: new GpuClock({ getContext: () => gl } as unknown as WebGLRenderer) }
}
test('gives the time of each picture once, a little late, and cleans up', () => {
  const { gl, queries, clock } = chip()
  const seen: (number | null)[] = []
  for (let i = 0; i < 40; i++) {
    seen.push(clock.take())
    gl.next = i < 20 ? 5 : 9
    clock.begin()
    clock.end()
  }
  expect(seen.slice(0, 2)).toEqual([null, null])
  expect(seen.filter((v) => v === 5).length).toBeGreaterThan(12)
  expect(seen.at(-1)).toBe(9)
  expect(queries.filter((q) => !q.gone).length).toBeLessThan(6)
  clock.forget()
  expect(queries.every((q) => q.gone)).toBe(true)
})
test('ignores answers that the chip calls unreliable, and does without a timer', () => {
  const { gl, clock } = chip()
  gl.broken = true
  for (let i = 0; i < 12; i++) {
    expect(clock.take()).toBe(null)
    clock.begin()
    clock.end()
  }
  const without = chip(false).clock
  without.begin()
  without.end()
  expect([without.works, without.take()]).toEqual([false, null])
})
