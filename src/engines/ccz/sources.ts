import type { Source } from '../types'

const vw = 'Volkswagen workshop manual for the Golf 6, edition 09.2015, read from a third-party copy'
const base = 'https://workshop-manuals.com/volkswagen/golf-mk6/4_cylinder_injection_engine_1_8_and_2_0/'
const page = (id: string, title: string, path: string): Source => ({ id, title: `Workshop manual: ${title}`, publisher: vw, url: `${base}${path}` })

export const sources: readonly Source[] = [
  { id: 'ssp824803', title: 'Self-study program 824803: the 2.0 liter TSI engine', publisher: 'Volkswagen of America training document for the CCTA and CBFA. Read from a third-party copy', url: 'https://www.vaglinks.com/Docs/SSP/VWUSA.COM_SSP_824803_2.0L_TSI_Turbo_Motor.pdf' },
  page('vw-pistons-ccz', 'checking pistons and cylinder bores', 'pistons_and_conrods/checking_pistons_and_cylinder_bores/'),
  page('vw-cam-play', 'checking the end play of the camshafts', 'valve_gear/checking_axial_clearance_of_camshafts/'),
  page('vw-sump', 'sump and oil pump', 'sump_and_oil_pump/sump_and_oil_pump/'),
  page('vw-sump-low', 'lower part of the sump', 'sump_and_oil_pump/removing_and_installing_lower_part_of_sump/'),
  page('vw-sump-high', 'upper part of the sump', 'sump_and_oil_pump/removing_and_installing_upper_part_of_sump/'),
  page('vw-coolant-pump', 'coolant pump and thermostat', 'coolant_pump_thermostat_coolant_pipes/coolant_pump_and_thermostat_exploded_view/'),
  { id: 'mymotorlist-ccza', title: 'Volkswagen CCZA engine', publisher: 'mymotorlist.com, a database', url: 'https://mymotorlist.com/engines/volkswagen/ea888/ccza/' },
  { id: 'mymotorlist-cczb', title: 'Volkswagen CCZB engine', publisher: 'mymotorlist.com, a database', url: 'https://mymotorlist.com/engines/volkswagen/ea888/cczb/' },
  { id: 'motorreviewer-ea888', title: '2.0 TSI/TFSI EA888', publisher: 'motorreviewer.com, a database', url: 'https://www.motorreviewer.com/engine.php?engine_id=119' },
]
