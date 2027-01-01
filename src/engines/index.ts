import type { EngineEntry } from './kit'
import blfPicture from './blf/picture.jpg'

/** Every engine that is finished. An engine that is not finished is not listed anywhere. */
export const engines: readonly EngineEntry[] = [
  {
    id: 'blf', name: '1.6 FSI', code: 'BLF', picture: blfPicture, cars: 'Golf 5, Jetta 5, Touran, Passat B6',
    card: [
      { fact: 'displacement', label: 'Size', value: '1598 cc' },
      { fact: 'engine-power', label: 'Power', value: '85 kW' },
      { fact: 'engine-torque', label: 'Torque', value: '155 Nm' },
    ],
    load: async () => (await import('./blf/kit')).kit,
  },
]

export const engineOf = (id: string): EngineEntry | undefined => engines.find((e) => e.id === id)
