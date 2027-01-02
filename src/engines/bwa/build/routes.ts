import { outerRoutes } from '../../fours/routes'
import { layout, ports } from './layout'

export const routes = outerRoutes(layout, ports, { oilFeed: [[14, 130, -190], [42, 102, -128], [44, 96, -96]], water: [[-44, 120, -84], [-38, 136, -102], [-12, 180, -122]] })
export const {
  plenum, runner, flapAt, throttle, turbo, airInlet, airHose, chargeOut, exhaustRunner, scroll, n249At, turbineScroll, compressorScroll, catalyst, downPipe, exhaustEnd, turboOilIn, turboOilOut, turboWaterIn, turboWaterOut, fuelPumpAt, injector, rail, injectorSpot, pumpOut, feed, fuelLine,
} = routes
