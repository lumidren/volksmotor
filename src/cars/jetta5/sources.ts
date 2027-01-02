import type { Source } from '../../engines/types'

const copy = 'Volkswagen workshop manual for the Golf, edition 10.2010, read from a third-party copy'
const fuel = '/volkswagen/golf-mk5/power_unit/4-cylinder_injection_engine_(1.6_l_roller_rocker_finger)/fuel_supply_gas_operation'
const pages: readonly (readonly [id: string, title: string, path: string])[] = [
  ['vw-fuel-tank', 'fuel tank', `${fuel}/fuel_tank/assembly_overview_fuel_tank/`],
  ['vw-fuel-filter', 'fuel filter with attachments', `${fuel}/repairing_fuel_supply/assembly_overview_fuel_filter_with_attachments/`],
  ['vw-fuel-filter-fit', 'removing and installing the fuel filter', `${fuel}/repairing_fuel_supply/removing_and_installing_fuel_filter/`],
  ['vw-fuel-unit', 'removing and installing the fuel delivery unit', `${fuel}/repairing_fuel_supply/removing_and_installing_fuel_delivery_unit/`],
  ['vw-fuel-holding', 'checking the non-return valve of the fuel pump', `${fuel}/repairing_fuel_supply/checking_fuel_pump/checking_non-return_valve_of_fuel_pump_engine_codes_bse_bsf_ccsa_cmxa/`],
  ['vw-charcoal-overview', 'activated charcoal filter system', `${fuel}/activated_charcoal_filter_system/assembly_overview_activated_charcoal_filter_system/`],
  ['vw-charcoal', 'how the activated charcoal filter system works', `${fuel}/activated_charcoal_filter_system/function/`],
  ['vw-rear-axle', 'rear suspension, front-wheel drive', '/volkswagen/golf-mk5/running_gear_axles_steering/repairing_rear_suspension/repairing_rear_suspension_front_wheel_drive/'],
]

export const sources: readonly Source[] = [
  ...pages.map(([id, title, path]): Source => ({ id, title: `Golf 5 workshop manual: ${title}`, publisher: copy, url: `https://workshop-manuals.com${path}` })),
  { id: 'ssp321', title: 'Self-study programme 321: the Golf 2004, running gear (in French)', publisher: 'Volkswagen training document, read from a third-party copy', url: 'https://www.vag-technique.fr/ext_files/ssp/vw/SSP_321_La_golf_2004_Trains_roulants.pdf' },
  { id: 'cars-data-jetta', title: 'Volkswagen Jetta 1.6 Trendline: specifications', publisher: 'Cars-Data, a general car database', url: 'https://cars-data.com/en/volkswagen/jetta/a5/1-6-trendline-53133--53133/specs' },
  { id: 'auto-data-jetta', title: 'Volkswagen Jetta V 1.6 (102 hp): specifications', publisher: 'Auto-Data.net, a general car database', url: 'https://www.auto-data.net/en/volkswagen-jetta-v-1.6-i-102hp-9078' },
]
