import type { EngineEntry } from './kit'
import blfPicture from './blf/picture.jpg'
import bwaPicture from './bwa/picture.jpg'
import cczPicture from './ccz/picture.jpg'
import r32Picture from './r32/picture.jpg'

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
  {
    id: 'bwa', name: '2.0 TFSI', code: 'BWA', picture: bwaPicture, cars: 'Golf 5 GTI, Octavia RS, Jetta 5, Passat B6',
    card: [
      { fact: 'displacement', label: 'Size', value: '1984 cc' },
      { fact: 'engine-power', label: 'Power', value: '147 kW' },
      { fact: 'engine-torque', label: 'Torque', value: '280 Nm' },
    ],
    load: async () => (await import('./bwa/kit')).kit,
  },
  {
    id: 'ccz', name: '2.0 TSI', code: 'CCZA, CCZB', picture: cczPicture, cars: 'Golf 6 GTI, Scirocco, Tiguan, Passat CC',
    card: [
      { fact: 'displacement', label: 'Size', value: '1984 cc' },
      { fact: 'engine-power', label: 'Power, CCZA', value: '147 kW' },
      { fact: 'engine-torque', label: 'Torque', value: '280 Nm' },
    ],
    load: async () => (await import('./ccz/kit')).kit,
  },
  {
    id: 'r32', name: '3.2 VR6', code: 'BUB', picture: r32Picture, cars: 'Golf 5 R32, Audi A3, Audi TT, Eos',
    card: [
      { fact: 'displacement', label: 'Size', value: '3189 cc' },
      { fact: 'engine-power', label: 'Power', value: '184 kW' },
      { fact: 'engine-torque', label: 'Torque', value: '320 Nm' },
    ],
    load: async () => (await import('./r32/kit')).kit,
  },
]

export const engineOf = (id: string): EngineEntry | undefined => engines.find((e) => e.id === id)
