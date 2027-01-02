/** What the site says about the parts of an engine. */
export type Group = 'bottom' | 'head' | 'timing' | 'oil' | 'cooling' | 'intake' | 'fuel' | 'exhaust' | 'ignition' | 'sensors' | 'ancillaries' | 'front' | 'rear' | 'tank' | 'drive'
/** bag: training document for the BAG. vw: workshop manual for every code of the engine. golf: VW's document about the running gear of the Golf 5. general: how such a part works in any engine. */
export type Basis = 'bag' | 'vw' | 'golf' | 'general'

export interface Fault {
  text: string
  sources: readonly string[]
}

export interface Family {
  /** Ids of the parts, with # for the number */
  ids: readonly string[]
  name: string
  /** Volkswagen's component code */
  code?: string
  group: Group
  basis: Basis
  what: string
  how: string
  links: readonly string[]
  /** Fact ids: material and dimensions */
  facts?: readonly string[]
  /** Keys of the reported faults */
  faults?: readonly string[]
  /** Fact ids: workshop data */
  work?: readonly string[]
  /** Workshop advice without numbers */
  notes?: readonly Fault[]
  sources: readonly string[]
}

export interface PartInfo extends Omit<Family, 'ids'> {
  id: string
}

/** Finds the text for every part id and fills in the numbers. */
export function describe(ids: readonly string[], families: readonly Family[], words: Record<string, string>): Map<string, PartInfo> {
  const result = new Map<string, PartInfo>()
  for (const family of families) {
    for (const pattern of family.ids) {
      const test = new RegExp(`^${pattern.replace('#', '(\\d[ab]?)')}$`)
      for (const id of ids) {
        const found = test.exec(id)
        if (!found) continue
        const n = found[1] ?? ''
        // @ stands for the side of the engine, or for the part that this one belongs to
        const side = /^(intake|inlet|exhaust)/.exec(id)?.[1] ?? id.replace(/-spring$/, '')
        const own = (link: string) => {
          const at = link.replace('@-cam', side === 'exhaust' ? 'exhaust-camshaft' : 'inlet-camshaft').replace('@', side).replace('#', n)
          const plain = at.replace('camshaftshaft', 'camshaft')
          return ids.includes(plain) ? plain : plain.replace(/(\d)[ab]$/, '$1')
        }
        const { ids: _, ...rest } = family
        void _
        const name = family.name.replace('@', words[side] ?? side).replace('#', n)
        result.set(id, { ...rest, id, name: name[0]!.toUpperCase() + name.slice(1), links: family.links.map(own) })
      }
    }
  }
  return result
}
