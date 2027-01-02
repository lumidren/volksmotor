import { config } from './config'
import { engineOf } from './engines'

/** What the address points to. Addresses stay the same for ever. */
export type Route = { engine: string } & ({ page: 'engine' } | { page: 'data' } | { page: 'part'; id: string })

export const href = (r: Route): string => {
  const root = `#/engine/${r.engine}`
  return r.page === 'part' ? `${root}/part/${r.id}` : r.page === 'data' ? `${root}/data` : root
}

/** An address of an engine that does not exist leads to the first one. */
export function read(hash: string): Route {
  const [, , id = '', page, part] = hash.split('/')
  if (!engineOf(id)) return { engine: config.defaultEngine, page: 'engine' }
  if (page === 'part' && part) return { engine: id, page: 'part', id: decodeURIComponent(part) }
  return { engine: id, page: page === 'data' ? 'data' : 'engine' }
}

export function go(r: Route): void {
  if (location.hash !== href(r)) location.hash = href(r)
}
