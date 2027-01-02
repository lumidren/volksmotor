import { back, down, front, gearbox, pulley, type Row } from '../fours/removal'
import { vrRemoval } from '../vr6/removal'
import { layout } from './build/layout'
import { injectorOf, pumpLean } from './build/places'

const block = 'cylinder-block'
const head = 'cylinder-head'
const pump = 'fuel-pump'
/** Away from the slanted seat of the pump, and along each injector */
const offSeat = [0, Math.cos(pumpLean), Math.sin(pumpLean)] as const
const offInjector: Row[1] = (n) => [0, injectorOf(Number(n)).out.y, injectorOf(Number(n)).out.z]
const offNear = offInjector as (n: string) => readonly [number, number, number]
const manifold = 'intake-manifold'

export const removal = vrRemoval(layout, {
  shaft: 'oil-pump-inner-rotor',
  // The injectors of the far row lie close over its flange, so it comes off along them
  manifold: offNear('1'),
  boltNeeds: ['fuel-pump-spring', 'fuel-pump-tappet'],
  first: [
    ['intake-flap-motor', pulley, manifold],
    ['intake-flaps', pulley, manifold, ['intake-flap-motor', manifold]],
  ],
  fuel: [
    ['sensor-g247', front, 'fuel-rail-near', [manifold]],
    ['sensor-g410', gearbox, pump],
    ['fuel-pump-valve-n276', offSeat, pump, [manifold]],
    ['fuel-line', front, head, [manifold]],
    ['fuel-rail-line', front, head, [manifold]],
    ['fuel-rail-valve', offNear('1'), 'fuel-rail-far', [manifold]],
    ['fuel-rail-far', offNear('1'), head, [manifold, 'fuel-line', 'fuel-rail-line']],
    ['fuel-rail-near', offNear('2'), head, [manifold, 'fuel-rail-line', 'sensor-g247']],
    ['injector-#', offInjector, head, ['fuel-rail-near', 'fuel-rail-far', manifold]],
    ['fuel-pump-screws', offSeat, pump, [manifold]],
    ['fuel-pump-lid', offSeat, pump, [manifold]],
    ['fuel-pump-inlet-valve', offSeat, pump, ['fuel-pump-lid']],
    ['fuel-pump-outlet-valve', pulley, pump, ['fuel-line']],
    [pump, offSeat, head, ['fuel-pump-screws', 'fuel-line']],
    ['fuel-pump-spring', offSeat, 'fuel-pump-plunger', [pump, 'fuel-pump-plunger']],
    ['fuel-pump-plunger', offSeat, head, [pump]],
    ['fuel-pump-tappet', offSeat, head, ['fuel-pump-plunger', 'fuel-pump-spring']],
  ],
  chains: [
    ['fuel-pump-sprocket', gearbox, head, ['chain-cover-top', 'chain-cover-bottom', 'cam-chain', 'fuel-pump-tappet', 'control-housing']],
  ],
  pump: [
    ['oil-pump-pickup', down, block, ['sump']],
    ['oil-pump-valve-plug', back, block, ['catalyst-2']],
    ['oil-pump-valve-spring', back, block, ['oil-pump-valve-plug']],
    ['oil-pump-valve', back, block, ['oil-pump-valve-spring']],
    ['oil-pump-cover-screws', gearbox, 'oil-pump-cover', ['primary-chain', 'intermediate-sprockets', 'primary-chain-guide-rail']],
    ['oil-pump-cover', gearbox, block, ['oil-pump-cover-screws', 'primary-chain-rail', 'primary-chain-tensioner', 'cam-chain-rail-pin', 'cam-chain-rail']],
    ['oil-pump-inner-rotor', gearbox, block, ['oil-pump-cover', 'intermediate-sprockets', 'intermediate-shaft-bolt', 'primary-chain']],
    ['oil-pump-outer-rotor', gearbox, block, ['oil-pump-cover', 'oil-pump-inner-rotor']],
  ],
  headNeeds: ['fuel-pump-sprocket'],
  blockNeeds: ['sump', 'sump-baffle', 'oil-pump-pickup'],
})
