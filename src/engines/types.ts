export type Trust = 'A' | 'B' | 'C' | 'estimated' | 'unconfirmed'

/** Engine codes that a fact can be documented for. Facts about the car around an engine name the car */
export type EngineCode = 'BLF' | 'BAG' | 'BLP' | 'BWA' | 'AXX' | 'CCZA' | 'CCZB' | 'CCTA' | 'CBFA' | 'CAWB' | 'BUB' | 'BWS' | 'BLV' | 'BHK' | 'BSE' | 'BSF' | 'BGU' | 'CCSA' | 'CMXA' | 'Golf 5' | 'Jetta 5'

export interface Fact {
  id: string
  label: string
  /** null only when trust is 'unconfirmed' */
  value: number | string | null
  unit?: string
  trust: Trust
  documentedFor: EngineCode[]
  /** ids in sources.ts; empty only for estimated or unconfirmed */
  sources: string[]
  note?: string
}

export interface Source {
  id: string
  title: string
  url: string
  /** Who published it, in plain words. */
  publisher: string
}

/** A value with its unit, or the words "Not confirmed". */
export function amount(f: Fact): string {
  if (f.value === null) return 'Not confirmed'
  if (f.unit === undefined) return String(f.value)
  return f.unit.startsWith(':') || /^°(?!C)/.test(f.unit) ? `${f.value}${f.unit}` : `${f.value} ${f.unit}`
}

/** Returns every broken rule, in plain English. An empty list means the facts are sound. */
export function factProblems(facts: readonly Fact[], sources: readonly Source[]): string[] {
  const problems: string[] = []
  const known = new Set(sources.map((s) => s.id))
  const seen = new Set<string>()
  for (const f of facts) {
    const say = (text: string) => problems.push(`${f.id}: ${text}`)
    if (seen.has(f.id)) say('id is used twice')
    seen.add(f.id)
    const sourced = f.trust === 'A' || f.trust === 'B' || f.trust === 'C'
    if (sourced && f.sources.length === 0) say(`trust ${f.trust} needs a source`)
    if (sourced && f.documentedFor.length === 0) say(`trust ${f.trust} needs an engine code`)
    if ((f.value === null) !== (f.trust === 'unconfirmed')) say('null value and "unconfirmed" must go together')
    for (const s of f.sources) if (!known.has(s)) say(`unknown source "${s}"`)
    const inNm = f.unit === 'Nm' || (typeof f.value === 'string' && /\bNm\b/.test(f.value))
    const torque = f.id.startsWith('torque-')
    if (torque && f.trust !== 'A' && f.trust !== 'B' && f.trust !== 'unconfirmed') {
      say(`a tightening torque with trust ${f.trust} must not be shown`)
    }
    if (inNm && !torque && !f.id.startsWith('engine-')) {
      say('a value in Nm must be an engine-* output or a torque-* fastener value')
    }
  }
  return problems
}
