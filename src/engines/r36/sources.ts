import { sources as r32 } from '../r32/sources'
import type { Source } from '../types'

/** Pages of the R32's manual whose values this model takes over, labelled with the R32's code */
const taken = new Set(['ssp823603', 'ssp248', 'vw-crank-bub', 'vw-valve-gear-bub', 'vw-valves-bub'])

/** No page of Volkswagen that could be opened names the code BWS. */
export const sources: readonly Source[] = [
  ...r32.filter((s) => taken.has(s.id)),
  { id: 'goauto-r36', title: 'First drive: Volkswagen’s Passat opens up to say R', publisher: 'goauto.com.au, a car magazine', url: 'https://goauto.com.au/new-models/volkswagen/passat/r36/2008-08-14/3310.html' },
  { id: 'km77-r36', title: 'Volkswagen Passat R36 3.6 V6 FSI, technical data', publisher: 'km77.com, a car magazine', url: 'https://www.km77.com/coches/volkswagen/passat/2005/berlina/r36/passat-r36-36-v6-fsi-dsg-4motion/datos' },
  { id: 'mymotorlist-bws', title: 'Volkswagen BWS engine', publisher: 'mymotorlist.com, a database', url: 'https://mymotorlist.com/engines/volkswagen/ea390/bws/' },
  { id: 'motorreviewer-vr6-36', title: '3.6 VR6 FSI EA390', publisher: 'motorreviewer.com, a database', url: 'https://www.motorreviewer.com/engine.php?engine_id=121' },
]
