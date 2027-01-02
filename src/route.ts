import { config } from './config'

export const engineIds = ['blf', 'bse'] as const
export type EngineId = (typeof engineIds)[number]

/** What the address points to. Addresses stay the same when other engines are added. */
export type Route = { page: 'engine' } | { page: 'data' } | { page: 'part'; id: string }

/** The engine that an address names, or the first one. */
export const engineIn = (hash: string): EngineId => engineIds.find((id) => id === /^#\/engine\/([a-z0-9]+)/.exec(hash)?.[1]) ?? config.defaultEngine

/** The page shows one engine at a time. Another one starts the page anew. */
export const engineId: EngineId = typeof location === 'undefined' ? config.defaultEngine : engineIn(location.hash)

export const rootOf = (id: EngineId): string => `#/engine/${id}`

export const href = (r: Route, engine = engineId): string => {
  const root = rootOf(engine)
  return r.page === 'part' ? `${root}/part/${r.id}` : r.page === 'data' ? `${root}/data` : root
}

export function read(hash: string): Route {
  const rest = hash.split('/').slice(3).filter(Boolean)
  if (rest[0] === 'part' && rest[1]) return { page: 'part', id: decodeURIComponent(rest[1]) }
  return rest[0] === 'data' ? { page: 'data' } : { page: 'engine' }
}

export function go(r: Route): void {
  if (location.hash !== href(r)) location.hash = href(r)
}
