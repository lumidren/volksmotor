import { config } from './config'

/** What the address points to. Addresses stay the same when other engines are added. */
export type Route = { page: 'engine' } | { page: 'data' } | { page: 'part'; id: string }

const root = `#/engine/${config.defaultEngine}`

export const href = (r: Route): string => (r.page === 'part' ? `${root}/part/${r.id}` : r.page === 'data' ? `${root}/data` : root)

export function read(hash: string): Route {
  const rest = hash.startsWith(root) ? hash.slice(root.length).split('/').filter(Boolean) : []
  if (rest[0] === 'part' && rest[1]) return { page: 'part', id: decodeURIComponent(rest[1]) }
  return rest[0] === 'data' ? { page: 'data' } : { page: 'engine' }
}

export function go(r: Route): void {
  if (location.hash !== href(r)) location.hash = href(r)
}
