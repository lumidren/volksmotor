import type { Family } from './info'
import { families } from './blf/parts'

/**
 * Text for a part that works the same way in every engine. Only texts that
 * explain the principle may be shared. What a document says about one engine
 * stays with that engine.
 */
export function same(id: string, own: Partial<Family> & Pick<Family, 'sources' | 'links'>): Family {
  const found = families.find((f) => f.ids.includes(id))
  if (!found) throw new Error(`There is no text for "${id}"`)
  if (found.basis !== 'general' && own.how === undefined) throw new Error(`The text for "${id}" is about another engine`)
  return { ids: found.ids, name: found.name, group: found.group, what: found.what, how: found.how, basis: 'general', ...own }
}
