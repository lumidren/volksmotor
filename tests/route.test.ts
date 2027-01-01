import { describe, expect, test } from 'vitest'
import { config } from '../src/config'
import { engines } from '../src/engines'
import { href, read } from '../src/route'

describe('addresses', () => {
  test('addresses that were published before still work', () => {
    expect(read('#/engine/blf')).toEqual({ engine: 'blf', page: 'engine' })
    expect(read('#/engine/blf/data')).toEqual({ engine: 'blf', page: 'data' })
    expect(read('#/engine/blf/part/high-pressure-pump')).toEqual({ engine: 'blf', page: 'part', id: 'high-pressure-pump' })
  })
  test('every address leads back to itself', () => {
    for (const { id } of engines) for (const r of [{ engine: id, page: 'engine' }, { engine: id, page: 'data' }, { engine: id, page: 'part', id: 'piston-1' }] as const) expect(read(href(r))).toEqual(r)
  })
  test('an unknown engine leads to the first one', () => {
    for (const hash of ['', '#/', '#/engine/none/part/piston-1']) expect(read(hash)).toEqual({ engine: config.defaultEngine, page: 'engine' })
  })
})
