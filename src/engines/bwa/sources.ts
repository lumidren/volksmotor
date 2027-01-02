import type { Source } from '../types'

const skoda = 'Škoda workshop manual for the Octavia II, edition 02.2005 and later, read from a third-party copy'
const vw = 'Volkswagen workshop manual for the Golf, read from a third-party copy'
const base = 'https://workshop-manuals.com/skoda/octavia-mk2/drive_unit/2.0/110;_147_kw_fsi_engine/'
const head = `${base}engine_cylinder_head_valve_gear/`
const group = `${base}enginecrankshaft_group_pistons/`
const fuel = `${base}mixture_preparation_system_electronic_inj.gas/`
const sk = (id: string, title: string, url: string): Source => ({ id, title: `Workshop manual: ${title}`, publisher: skoda, url })

export const sources: readonly Source[] = [
  sk('sk-data', 'engine characteristics', `${base}technical_data/technical_data/engine_characteristics/`),
  sk('sk-number', 'engine number', `${base}technical_data/technical_data/engine_number/`),
  sk('sk-crank', 'crankshaft', `${group}crankshaft/summary_of_components/`),
  sk('sk-rods', 'pistons and conrods', `${group}pistons_and_conrods/summary_of_components/`),
  sk('sk-drive-plate', 'sealing flanges and flywheel', `${group}sealing_flanges_and_flywheel/drive_plate/summary_of_components/`),
  sk('sk-belt-parts', 'toothed belt drive, summary of components', `${group}disassembling_and_assembling_engine_part_1/toothed_belt_drive_summary_of_components_engines_without_split_toothed_belt_guard/`),
  sk('sk-belt', 'installing the toothed belt', `${group}disassembling_and_assembling_engine_part_2/removing_and_installing_the_toothed_belt_engines_without_split_toothed_belt_guard/installing/`),
  sk('sk-head', 'installing the cylinder head', `${head}cylinder_head_engine_identification_character_bwa/removing_and_installing_cylinder_head/installing/`),
  sk('sk-cover', 'cylinder head cover', `${head}cylinder_head_engine_identification_character_bwa/removing_and_installing_cylinder_head_cover/`),
  sk('sk-head-parts', 'cylinder head, summary of components, BWA', `${head}cylinder_head_summaries_of_components/summary_of_components_engine_identification_character_bwa/`),
  sk('sk-valve-gear', 'valve gear, summary of components', `${head}valve_gear_part_1/summary_of_components/`),
  sk('sk-valves', 'valve dimensions', `${head}valve_gear_part_1/valve_dimensions/`),
  sk('sk-camshafts', 'installing the camshafts', `${head}valve_gear_part_2/removing_and_installing_camshafts/installing/`),
  sk('sk-camshafts-out', 'removing the camshafts', `${head}valve_gear_part_2/removing_and_installing_camshafts/removing/`),
  sk('sk-n205', 'camshaft adjustment valve N205, BWA', `${head}valve_gear_part_2/removing_and_installing__camshaft_adjustment_valve_1_n205__engine_identification_characters_bwa/`),
  sk('sk-unit', 'balancing shaft module with oil pump, BWA', `${base}engine_lubrication/parts_of_the_lubrication_system_part_1/balancing_shaft_module_with_oil_pump_summary_of_components_engine_identification_characters_bwa/`),
  sk('sk-unit-out', 'removing the balancing shaft module', `${base}engine_lubrication/parts_of_the_lubrication_system_part_2/removing_and_installing_balancing_shaft_module_with_oil_pum/removing/`),
  sk('sk-oil-holder', 'oil filter holder, BWA', `${base}engine_lubrication/parts_of_the_lubrication_system_part_2/removing_and_installing_the_oil_holder_engine_identification_character_bwa/`),
  sk('sk-cooling', 'cooling system, engine side, BWA', `${base}engine_cooling/parts_of_cooling_system_summaries_of_components_engine_identification_character_bwa/parts_of_cooling_system_engine_side/`),
  sk('sk-pump', 'coolant pump', `${base}engine_cooling/removing_and_installing_parts_of_the_cooling_system_part_1/removing_and_installing_coolant_pump/`),
  sk('sk-turbo-1', 'exhaust turbocharger, part I', `${base}exhaust_turbocharger_g-charger/exhaust_gas_turbocharger/exhaust_turbocharger_summary_of_components/part_i/`),
  sk('sk-turbo-2', 'exhaust turbocharger, part II', `${base}exhaust_turbocharger_g-charger/exhaust_gas_turbocharger/exhaust_turbocharger_summary_of_components/part_ii/`),
  sk('sk-turbo-3', 'exhaust turbocharger, part III', `${base}exhaust_turbocharger_g-charger/exhaust_gas_turbocharger/exhaust_turbocharger_summary_of_components/part_iii/`),
  sk('sk-turbo-out', 'removing and installing the turbocharger', `${base}exhaust_turbocharger_g-charger/exhaust_gas_turbocharger/removing_and_installing_exhaust_gas_turbocharger/`),
  sk('sk-intake', 'intake manifold, BWA', `${fuel}repairing_the_injection_system/removing_and_installing_the_intake_manifold_engine_identification_character_bwa/`),
  sk('sk-rail', 'fuel distributor, BWA', `${fuel}repairing_the_injection_system/removing_and_installing_the_fuel_distributor_engine_identification_character_bwa/`),
  sk('sk-fuel-pump', 'high-pressure pump, BWA', `${fuel}repairing_the_injection_system/removing_and_installing_the_high_pressure_pump_engine_identification_character_bwa/`),
  sk('sk-exhaust', 'front part of the exhaust system, BWA', `${base}exhaust_system/removing_and_installing_parts_of_the_exhaust_system/removing_and_installing_front_part_of_exhaust_system_engine_identification_character_bwa/`),
  sk('sk-coils', 'ignition coils with power output stages', `${base}ignition_system_glow_plug_system/ignition_system/removing_and_installing_ignition_coils_with_power_output_stages/`),
  sk('sk-air', 'air filter and engine cover, BWA', 'https://workshop-manuals.com/skoda/octavia-mk2/mixture_preparation_system_electronic_in/2_0_110_147_kw_fsi_engine_blr_blx_bly_bvx_bvy_bvz_bwa/remove_and_disassemble_air_filter_engine_cover_engine_identi/'),
  { id: 'vw-pistons', title: 'Workshop manual: checking piston and cylinder bore, 2.0 litre engine with turbocharger', publisher: vw, url: 'https://workshop-manuals.com/volkswagen/golf-mk5/4_cylinder_injection_engine_2_0_l_engine/pistons_and_conrods/checking_piston_and_cylinder_bore/' },
  { id: 'vw-oil-pressure', title: 'Workshop manual: checking oil pressure and oil pressure switch, 2.0 litre engine with turbocharger', publisher: vw, url: 'https://workshop-manuals.com/volkswagen/golf-mk5/4_cylinder_injection_engine_2_0_l_engine/parts_of_lubrication_system/checking_oil_pressure_and_oil_pressure_switch_1_pin_oil_pres/' },
  { id: 'ssp821503', title: 'Self-study program 821503: the 2.0L FSI turbocharged engine', publisher: 'Volkswagen of America training document, August 2005. Its drawing of the block carries the code AXX. Read from a third-party copy', url: 'https://www.vaglinks.com/Docs/SSP/VWUSA.COM_SSP_821503_FSI_Turbo_Motor.pdf' },
  { id: 'ssp824803', title: 'Self-study program 824803: the 2.0 liter TSI engine', publisher: 'Volkswagen of America training document for the CCTA and CBFA. Read from a third-party copy', url: 'https://www.vaglinks.com/Docs/SSP/VWUSA.COM_SSP_824803_2.0L_TSI_Turbo_Motor.pdf' },
  { id: 'mymotorlist-bwa', title: 'Volkswagen BWA engine', publisher: 'mymotorlist.com, a database', url: 'https://mymotorlist.com/engines/volkswagen/ea113/bwa/' },
  { id: 'motorreviewer-ea113', title: '2.0 TSI/TFSI EA113', publisher: 'motorreviewer.com, a database', url: 'https://www.motorreviewer.com/engine.php?engine_id=5' },
  { id: 'motorreviewer-ea888', title: '2.0 TSI/TFSI EA888', publisher: 'motorreviewer.com, a database', url: 'https://www.motorreviewer.com/engine.php?engine_id=119' },
]
