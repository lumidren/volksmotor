import type { Source } from '../types'

const vw = 'Volkswagen workshop manual for the Golf 5, 6-cylinder engine, read from a third-party copy'
const base = 'https://workshop-manuals.com/volkswagen/golf-mk5/power_unit/6-cylinder_injection_engine/'
const page = (id: string, title: string, path: string): Source => ({ id, title: `Workshop manual: ${title}`, publisher: vw, url: `${base}${path}` })
const head = 'engine_cylinder_head_valve_gear/'
const crank = 'enginecrankshaft_group_pistons/'
const oil = 'engine_lubrication/parts_of_lubrication_system/'

/** Only the page with the engine data names the code BUB. The other pages belong to the same chapter of the same manual. */
export const sources: readonly Source[] = [
  page('vw-data-bub', 'engine data, which names the code BUB', 'technical_data/engine_data/'),
  page('vw-crank-bub', 'crankshaft', `${crank}crankshaft/assembly_overview_crankshaft/`),
  page('vw-rods-bub', 'pistons and conrods', `${crank}pistons_and_conrods/assembly_overview_pistons_and_conrods/`),
  page('vw-pistons-bub', 'checking pistons, piston rings and cylinder bores', `${crank}pistons_and_conrods/checking_pistons_piston_rings_and_cylinder_bores/`),
  page('vw-valve-gear-bub', 'valve gear', `${head}valve_gear/assembly_overview/`),
  page('vw-valves-bub', 'valve dimensions', `${head}valve_gear/valve_stem_seals/installing/`),
  page('vw-head-bub', 'fitting the cylinder head', `${head}cylinder_head/removing_and_installing_cylinder_head/installing/`),
  page('vw-head-parts-bub', 'cylinder head, overview', `${head}cylinder_head/assembly_overview_cylinder_head/`),
  page('vw-camshafts-bub', 'fitting the camshafts', `${head}valve_gear/removing_and_installing_camshafts/installing/`),
  page('vw-chains-bub', 'camshaft timing chain and drive chain of the intermediate shaft', `${head}cylinder_head/removing_and_installing_camshaft_timing_chain_and_intermediate_shaft_drive_chain/`),
  page('vw-timing-bub', 'checking the valve timing', `${head}cylinder_head/checking_valve_timing/`),
  page('vw-oil-bub', 'engine oil', `${oil}engine_oil/`),
  page('vw-oil-pump-bub', 'oil pump', `${oil}assembly_overview_oil_pump/`),
  page('vw-filter-bub', 'oil filter bracket', `${oil}assembly_overview_oil_filter_bracket/`),
  page('vw-sump-bub', 'sump', `${oil}assembly_overview_sump/`),
  page('vw-coolant-pump-bub', 'coolant pump', 'engine_cooling/removing_and_installing_parts_of_cooling_system/removing_and_installing_coolant_pump/'),
  page('vw-intake-bub', 'intake manifold', 'mixture_preparation_system_electronic_inj.gas/repairing_injection_system/removing_and_installing_intake_manifold/'),
  page('vw-fuel-rail-bub', 'fuel rail', 'mixture_preparation_system_electronic_inj.gas/repairing_injection_system/assembly_overview_fuel_rail/'),
  page('vw-exhaust-bub', 'exhaust manifolds and catalysts', 'exhaust_system/exhaust_manifold_front_exhaust_pipe_with_catalytic_converters_and_lambda_probes/assembly_overview_exhaust_manifold_front_exhaust_pipe_with_catalytic_converters/'),
  page('vw-plugs-bub', 'spark plugs', 'ignition_system_glow_plug_system/ignition_system/test_data_spark_plugs/'),
  { id: 'ssp823603', title: 'Self-study program 823603: the 3.2 and 3.6 liter FSI engine', publisher: 'Volkswagen of America training document about the later VR6 engines. Read from a third-party copy', url: 'https://www.vaglinks.com/Docs/SSP/VWUSA.COM_SSP_823603_3.2L-3.6L_VR6_FSI_Engine.pdf' },
  { id: 'ssp248', title: 'Self-study programme 248: the W engine concept', publisher: 'Volkswagen training document about engines with the same kind of cylinder head. Read from a third-party copy', url: 'https://www.thedrive.com/uploads/2023/08/02/SSP_248.pdf' },
  { id: 'mymotorlist-bub', title: 'Volkswagen BUB engine', publisher: 'mymotorlist.com, a database', url: 'https://mymotorlist.com/engines/volkswagen/ea360/bub/' },
  { id: 'motorreviewer-vr6-32', title: 'R32 3.2 VR6 EA390', publisher: 'motorreviewer.com, a database', url: 'https://www.motorreviewer.com/engine.php?engine_id=120' },
]
