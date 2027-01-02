import type { Source } from '../types'

const workshopManual = 'Volkswagen workshop manual for the Golf, edition 10.2010, read from a third-party copy'
const site = 'https://workshop-manuals.com'
/** Pages of the workshop manual: id, title and path. */
const pages: readonly (readonly [id: string, title: string, path: string])[] = [
  ['vw-engine-data', 'engine data', '/volkswagen/golf-mk5/power_unit/4-cylinder_injection_engine_(1.6_l_roller_rocker_finger)/technical_data/engine_data/'],
  ['vw-injection-data', 'injection system, technical data', '/volkswagen/golf-mk5/power_unit/4-cylinder_injection_engine_(1.6_l_roller_rocker_finger)/mixture_preparation_system_electronic_inj.gas/injection_system/technical_data/'],
  ['vw-head-overview', 'cylinder head', '/volkswagen/golf-mk5/power_unit/4-cylinder_injection_engine_(1.6_l_roller_rocker_finger)/engine_cylinder_head_valve_gear/cylinder_head/assembly_overview_cylinder_head/'],
  ['vw-compression', 'compression test', '/volkswagen/golf-mk5/power_unit/4-cylinder_injection_engine_(1.6_l_roller_rocker_finger)/engine_cylinder_head_valve_gear/cylinder_head/compression_test/'],
  ['vw-head-fitting', 'installing the cylinder head', '/volkswagen/golf-mk5/power_unit/4-cylinder_injection_engine_(1.6_l_roller_rocker_finger)/engine_cylinder_head_valve_gear/cylinder_head/removing_and_installing_cylinder_head/installing_cylinder_head/'],
  ['vw-belt-fitting', 'installing the toothed belt', '/volkswagen/golf-mk5/power_unit/4-cylinder_injection_engine_(1.6_l_roller_rocker_finger)/engine_cylinder_head_valve_gear/cylinder_head/removing_installing_and_tensioning_toothed_belts/installing_toothed_belt/'],
  ['vw-valve-gear', 'valve gear', '/volkswagen/golf-mk5/power_unit/4-cylinder_injection_engine_(1.6_l_roller_rocker_finger)/engine_cylinder_head_valve_gear/repairing_valve_gear/assembly_overview_valve_gear/'],
  ['vw-valve-seats', 'reworking valve seats', '/volkswagen/golf-mk5/power_unit/4-cylinder_injection_engine_(1.6_l_roller_rocker_finger)/engine_cylinder_head_valve_gear/repairing_valve_gear/reworking_valve_seats/'],
  ['vw-exhaust-seat', 'exhaust valve seat', '/volkswagen/golf-mk5/power_unit/4-cylinder_injection_engine_(1.6_l_roller_rocker_finger)/engine_cylinder_head_valve_gear/repairing_valve_gear/reworking_valve_seats/reworking_exhaust_valve/'],
  ['vw-inlet-seat', 'inlet valve seat', '/volkswagen/golf-mk5/power_unit/4-cylinder_injection_engine_(1.6_l_roller_rocker_finger)/engine_cylinder_head_valve_gear/repairing_valve_gear/reworking_valve_seats/reworking_inlet_valve_seat/'],
  ['vw-valve-sizes', 'valve dimensions', '/volkswagen/golf-mk5/power_unit/4-cylinder_injection_engine_(1.6_l_roller_rocker_finger)/engine_cylinder_head_valve_gear/repairing_valve_gear/valve_dimensions/'],
  ['vw-oil-pump', 'oil pump and sump', '/volkswagen/golf-mk5/power_unit/4-cylinder_injection_engine_(1.6_l_roller_rocker_finger)/engine_lubrication/parts_of_lubrication_system/assembly_overview_parts_of_lubrication_system/part_i_oil_pump/'],
  ['vw-oil-filter', 'oil filter bracket', '/volkswagen/golf-mk5/power_unit/4-cylinder_injection_engine_(1.6_l_roller_rocker_finger)/engine_lubrication/parts_of_lubrication_system/assembly_overview_parts_of_lubrication_system/part_ii_oil_filter_bracket_engine_codes_bse_bsf_ccsa_cmxa/'],
  ['vw-oil-pressure', 'checking the oil pressure', '/volkswagen/golf-mk5/power_unit/4-cylinder_injection_engine_(1.6_l_roller_rocker_finger)/engine_lubrication/parts_of_lubrication_system/checking_oil_pressure_and_oil_pressure_switch/'],
  ['vw-oil', 'engine oil', '/volkswagen/golf-mk5/power_unit/4-cylinder_injection_engine_(1.6_l_roller_rocker_finger)/engine_lubrication/parts_of_lubrication_system/engine_oil/'],
  ['vw-sump', 'removing and installing the sump', '/volkswagen/golf-mk5/power_unit/4-cylinder_injection_engine_(1.6_l_roller_rocker_finger)/engine_lubrication/parts_of_lubrication_system/removing_and_installing_sump/'],
  ['vw-crankshaft', 'crankshaft', '/volkswagen/golf-mk5/power_unit/4-cylinder_injection_engine_(1.6_l_roller_rocker_finger)/enginecrankshaft_group_pistons/crankshaft/assembly_overview_crankshaft/'],
  ['vw-crank-sizes', 'crankshaft dimensions', '/volkswagen/golf-mk5/power_unit/4-cylinder_injection_engine_(1.6_l_roller_rocker_finger)/enginecrankshaft_group_pistons/crankshaft/crankshaft_dimensions/'],
  ['vw-ribbed-belt', 'engine, part one: ribbed belt and ancillaries', '/volkswagen/golf-mk5/power_unit/4-cylinder_injection_engine_(1.6_l_roller_rocker_finger)/enginecrankshaft_group_pistons/dismantling_and_assembling_engine/assembly_overview/part_i/'],
  ['vw-toothed-belt', 'engine, part two: toothed belt', '/volkswagen/golf-mk5/power_unit/4-cylinder_injection_engine_(1.6_l_roller_rocker_finger)/enginecrankshaft_group_pistons/dismantling_and_assembling_engine/assembly_overview/part_ii/'],
  ['vw-block', 'engine, part three: cylinder block', '/volkswagen/golf-mk5/power_unit/4-cylinder_injection_engine_(1.6_l_roller_rocker_finger)/enginecrankshaft_group_pistons/dismantling_and_assembling_engine/assembly_overview/part_iii/'],
  ['vw-pistons', 'pistons and conrods', '/volkswagen/golf-mk5/power_unit/4-cylinder_injection_engine_(1.6_l_roller_rocker_finger)/enginecrankshaft_group_pistons/dismantling_and_assembling_pistons_and_conrods/assembly_overview_pistons_and_conrods/'],
  ['vw-piston-check', 'checking pistons, rings and bores', '/volkswagen/golf-mk5/power_unit/4-cylinder_injection_engine_(1.6_l_roller_rocker_finger)/enginecrankshaft_group_pistons/dismantling_and_assembling_pistons_and_conrods/checking_pistons_piston_rings_and_cylinder_bores/'],
  ['vw-piston-sizes', 'piston and cylinder dimensions', '/volkswagen/golf-mk5/power_unit/4-cylinder_injection_engine_(1.6_l_roller_rocker_finger)/enginecrankshaft_group_pistons/dismantling_and_assembling_pistons_and_conrods/piston_and_cylinder_dimensions/'],
  ['vw-flanges', 'sealing flanges and flywheel', '/volkswagen/golf-mk5/power_unit/4-cylinder_injection_engine_(1.6_l_roller_rocker_finger)/enginecrankshaft_group_pistons/removing_and_installing_sealing_flanges_and_flywheel_or_drive_plate/assembly_overview_sealing_flange/'],
  ['vw-exhaust', 'exhaust system', '/volkswagen/golf-mk5/power_unit/4-cylinder_injection_engine_(1.6_l_roller_rocker_finger)/exhaust_system/exhaust_system_engine_codes_bgu_bse_bsf_ccsa/assembly_overview_exhaust_system/'],
  ['vw-manifold', 'removing and installing the exhaust manifold', '/volkswagen/golf-mk5/power_unit/4-cylinder_injection_engine_(1.6_l_roller_rocker_finger)/exhaust_system/exhaust_system_engine_codes_bgu_bse_bsf_ccsa/removing_and_installing_exhaust_manifold/'],
  ['vw-secondary-air', 'secondary air system', '/volkswagen/golf-mk5/power_unit/4-cylinder_injection_engine_(1.6_l_roller_rocker_finger)/exhaust_system/secondary_air_system_engine_codes_bgu_bse_ccsa_cmxa/assembly_overview_secondary_air_system_engine_codes_bse_ccsa_cmxa/'],
  ['vw-ignition', 'ignition system', '/volkswagen/golf-mk5/power_unit/4-cylinder_injection_engine_(1.6_l_roller_rocker_finger)/ignition_system_glow_plug_system/repairing_ignition/assembly_overview_ignition_system/'],
  ['vw-spark', 'spark plug test data', '/volkswagen/golf-mk5/power_unit/4-cylinder_injection_engine_(1.6_l_roller_rocker_finger)/ignition_system_glow_plug_system/repairing_ignition/spark_plug_test_data/'],
  ['vw-fuel-pressure', 'checking the fuel pressure', '/volkswagen/golf-mk5/power_unit/4-cylinder_injection_engine_(1.6_l_roller_rocker_finger)/mixture_preparation_system_electronic_inj.gas/checking_components/checking_fuel_pressure_regulator_and_holding_pressure/'],
  ['vw-air-filter', 'air filter', '/volkswagen/golf-mk5/power_unit/4-cylinder_injection_engine_(1.6_l_roller_rocker_finger)/mixture_preparation_system_electronic_inj.gas/injection_system/assembly_overview_air_filter_with_attachments/'],
  ['vw-fuel-rail', 'fuel rail with injectors', '/volkswagen/golf-mk5/power_unit/4-cylinder_injection_engine_(1.6_l_roller_rocker_finger)/mixture_preparation_system_electronic_inj.gas/injection_system/assembly_overview_fuel_rail_with_injectors/'],
  ['vw-intake', 'intake manifold', '/volkswagen/golf-mk5/power_unit/4-cylinder_injection_engine_(1.6_l_roller_rocker_finger)/mixture_preparation_system_electronic_inj.gas/injection_system/assembly_overview_intake_manifold_with_attachments_engine_codes_bse_bsf_ccsa_cmxa/'],
]

export const sources: readonly Source[] = [
  ...pages.map(([id, title, path]) => ({ id, title: `Workshop manual: ${title}`, publisher: workshopManual, url: site + path })),
  {
    id: 'mymotorlist-bse',
    title: '1.6 BSE engine: data and common problems',
    publisher: 'MyMotorList, a general engine database',
    url: 'https://mymotorlist.com/engines/volkswagen/ea113/bse/',
  },
  {
    id: 'mymotorlist-bsf',
    title: '1.6 BSF engine: data and common problems',
    publisher: 'MyMotorList, a general engine database',
    url: 'https://mymotorlist.com/engines/volkswagen/ea113/bsf/',
  },
  {
    id: 'thecarspec',
    title: 'Volkswagen Jetta V 1.6 i (102 hp), 2005',
    publisher: 'The Car Spec, a general car database',
    url: 'https://www.thecarspec.net/car-detail/volkswagen-jetta-v-16-i-102-hp-2005',
  },
]
