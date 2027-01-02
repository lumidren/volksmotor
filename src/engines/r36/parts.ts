import type { Family, Fault } from '../info'
import { vrFamilies, writer } from '../vr6/texts'
import { facts } from './facts'
import { partIds } from './partIds'

/** Reported by owners and databases. Trust C: nobody has measured how often. */
export const faults: Record<string, Fault> = {
  coils: { text: 'Some ignition coils failed in the first years of production.', sources: ['motorreviewer-vr6-36'] },
  seal: { text: 'The crankshaft oil seal can leak on engines that have run many kilometres.', sources: ['motorreviewer-vr6-36'] },
  carbon: { text: 'Carbon builds up on the inlet valves, because the fuel never washes them.', sources: ['mymotorlist-bws'] },
  pump: { text: 'When the pressure regulator fails, the pressure jumps, and the high-pressure pump can leak.', sources: ['mymotorlist-bws'] },
  breather: { text: 'The diaphragm in the valve of the crankcase ventilation is a known weak point.', sources: ['mymotorlist-bws'] },
  cold: { text: 'In winter the engine can be hard to start, because water collects in the exhaust.', sources: ['mymotorlist-bws'] },
}
const ssp = ['ssp823603']
const write = writer(partIds, new Set(facts.map((f) => f.id)), faults, ssp)
const { own, general } = write

/** What only this engine adds to the texts that both VR6 engines share */
const more: Record<string, Partial<Family>> = {
  'crankshaft': { facts: ['crank-material'] },
  'rod-#': { basis: 'training', how: 'The small end swings on the piston pin. VW makes it wedge-shaped, wider at the bottom, because the combustion pushes downwards. The model shows a straight one. The big end turns on the crankshaft.' },
  'crank-seal-rear': { faults: ['seal'], sources: ['motorreviewer-vr6-36'] },
  'intake-valve-#': { faults: ['carbon'], sources: ['motorreviewer-vr6-36', 'mymotorlist-bws', 'ssp248'] }, 'exhaust-valve-#': { sources: ['motorreviewer-vr6-36', 'ssp248'] },
  'intake-follower-#': { sources: ['ssp248'] }, 'ignition-coil-#': { sources: ['motorreviewer-vr6-36'] },
  'lambda-probe-#': { facts: ['lambda-count'] },
  'sump': { sources: ['mymotorlist-bws'] }, 'drain-plug': { sources: ['mymotorlist-bws'] }, 'oil-filter': { sources: ['mymotorlist-bws'] }, 'oil-filler-cap': { sources: ['mymotorlist-bws'] },
  'coolant-pump': { facts: ['coolant-capacity'] },
}

export const families: readonly Family[] = [
  own('cylinder-block', {
    name: 'Cylinder block', group: 'bottom', what: 'The large casting that holds the cylinders and the crankshaft.',
    how: 'Six cylinders stand in two rows that lean apart by only a small angle. They are pushed into each other like the teeth of a zip, so both rows fit under one cylinder head. VW made this engine larger than the one before without making the block larger outside. To keep enough metal between the cylinders, the rows lean less and stand further from the middle of the crankshaft. The oil pump sits in the block too. On the real engine the returning oil comes together in one duct. The model leads it down in three.',
    links: ['cylinder-head', 'crankshaft', 'piston-1', 'primary-chain', 'oil-pump-inner-rotor'], facts: ['layout', 'displacement', 'bore', 'stroke', 'v-angle', 'crank-offset', 'block-material', 'cylinder-spacing'], sources: [...ssp, 'km77-r36', 'mymotorlist-bws', 'goauto-r36'],
  }),
  own('piston-#', {
    name: 'Piston #', group: 'bottom', what: 'Turns the pressure of the burning mixture into a push on the crankshaft.',
    how: 'The piston draws air in, compresses it, is pushed down by the fire and pushes the exhaust gas out. This takes two turns of the crankshaft. Its skirt has a graphite coating that helps while it is new. A hollow in the crown makes the sprayed fuel swirl and mix with the air. VW gives the two rows different pistons, because the injectors reach them at different angles. The model uses one shape for both, turned round.',
    links: ['ring-top-#', 'piston-pin-#', 'rod-#', 'cylinder-block', 'injector-#'], facts: ['bore', 'stroke', 'compression', 'v-angle'], sources: [...ssp, 'km77-r36', 'mymotorlist-bws'],
  }),
  own('cylinder-head', {
    name: 'Cylinder head', group: 'head', what: 'Closes all six cylinders and lets air in and exhaust gas out.',
    how: 'One head covers both rows. All the air comes in at the front and all the exhaust gas leaves at the back. So each row has one short way and one long way through the head. All injectors also come from the front: three pass below the intake flange and three above it. Those three cross the inlet ports on their way to the far row. VW moved the valves apart to give them room.',
    links: ['head-gasket', 'inlet-camshaft', 'exhaust-camshaft', 'injector-1', 'injector-2', 'intake-manifold', 'fuel-pump'], facts: ['head-material', 'valve-gear', 'valve-spacing', 'compression', 'camshaft-height'], sources: [...ssp, 'vw-valve-gear-bub', 'km77-r36', 'mymotorlist-bws'],
  }),
  own('cylinder-head-cover', {
    name: 'Cylinder head cover', group: 'head', what: 'Closes the top of the engine and carries the ignition coils.',
    how: 'Oil splashes around the camshafts below it. On the real engine an oil separator is built into the cover. It makes the gas from the crankcase spin, so the oil drops fly outwards and run back. The gas goes to the intake to be burned. The model does not show the separator, and its shape is an estimate.',
    links: ['inlet-camshaft', 'exhaust-camshaft', 'ignition-coil-1', 'oil-filler-cap', 'cylinder-head-cover-screws'], faults: ['breather'], sources: [...ssp, 'mymotorlist-bws'],
  }),
  own('cam-chain', {
    name: 'Cam chain', group: 'timing', what: 'Brings the drive from the intermediate wheel to both camshafts and to the fuel pump.', how: 'This is the second of two stages. The chain runs over both cam adjusters, so the two camshafts always keep time with each other and with the pistons. On its way it also turns the wheel of the high-pressure pump. When it stretches, the valves open too late.',
    links: ['intermediate-sprockets', 'inlet-adjuster-housing', 'exhaust-adjuster-housing', 'fuel-pump-sprocket', 'cam-chain-rail', 'cam-chain-tensioner'], facts: ['cam-drive', 'chain-pitch', 'cam-links', 'cam-teeth', 'cam-drive-teeth', 'pump-teeth'],
  }),
  // ------------------------------------------------------------ oil pump in the block
  own('oil-pump-inner-rotor', { name: 'Inner rotor of the oil pump', group: 'oil', what: 'Turns with the chain wheels and moves the oil.', how: 'The pump sits in the block, right behind the chain wheels. Its inner rotor has one tooth less than the outer one. So the gaps between them grow on one side and draw oil in, and shrink on the other side and press it out. Behind the pump is a small room that stays full of oil. That way the pump has oil at once after a long stop.', links: ['oil-pump-outer-rotor', 'oil-pump-cover', 'intermediate-sprockets', 'oil-pump-pickup', 'oil-pump-valve'], facts: ['oil-tank'] }),
  own('oil-pump-outer-rotor', { name: 'Outer rotor of the oil pump', group: 'oil', what: 'The ring that the inner rotor turns.', how: 'It turns around its own middle, a little beside that of the inner rotor. Because it has one tooth more, it turns a little slower. The numbers of teeth are estimated.', links: ['oil-pump-inner-rotor', 'oil-pump-cover'] }),
  general('oil-pump-cover', { name: 'Oil pump cover', group: 'oil', what: 'Closes the pump towards the chains.', how: 'It lies very close to the rotors, so that little oil can slip back. Its shape and screws are estimated.', links: ['oil-pump-inner-rotor', 'oil-pump-outer-rotor', 'oil-pump-cover-screws', 'cylinder-block'] }),
  own('oil-pump-valve', { name: 'Pressure piston of the oil pump', group: 'oil', what: 'Lets oil off when the pressure gets too high.', how: 'The oil pushes the piston against its spring. When it moves far enough, an opening lets oil back to the inlet side. VW gave it its own service opening in the block: the piston can be checked while the chains stay on. Its place in the model is estimated.', links: ['oil-pump-valve-spring', 'oil-pump-valve-plug', 'oil-pump-inner-rotor'] }),
  general('oil-pump-valve-spring', { name: 'Spring of the pressure piston', group: 'oil', what: 'Sets the pressure at which the piston opens.', how: 'A stiffer spring means a higher oil pressure.', links: ['oil-pump-valve', 'oil-pump-valve-plug'] }),
  own('oil-pump-valve-plug', { name: 'Cover screw of the service opening', group: 'oil', what: 'Closes the way to the pressure piston.', how: 'On the real engine there is a second screw behind this one. The model shows one.', links: ['oil-pump-valve', 'oil-pump-valve-spring', 'cylinder-block'] }),
  // ------------------------------------------------------------ intake
  own('intake-manifold', {
    name: 'Intake manifold', group: 'intake', what: 'Shares the air between the six cylinders, on two ways of different length.',
    how: 'It is made of plastic in one piece and lies over the engine. Long pipes lead the air from the main chamber to the head. Each time a valve opens or shuts, a pressure wave runs through the pipe and back. At the right speed it pushes extra air into the cylinder. For high speed the way has to be shorter. Then flaps open a second chamber close to the head.',
    links: ['intake-flaps', 'throttle-body', 'intake-flap-motor', 'cylinder-head', 'sensor-g42'], facts: ['barrel-low', 'barrel-high'],
  }),
  own('intake-flaps', { name: 'Intake flaps', group: 'intake', what: 'Open and close the second chamber of the manifold.', how: 'Six flaps sit on one shaft, one in each short pipe. They are open at idle, shut at about {barrel-low} and open again at about {barrel-high}. Shut means more torque, open means more power.', links: ['intake-manifold', 'intake-flap-motor'], facts: ['barrel-low', 'barrel-high'] }),
  own('intake-flap-motor', { name: 'Vacuum motor of the flaps', group: 'intake', what: 'Turns the shaft of the flaps.', how: 'Vacuum pulls a diaphragm in the can, and a rod turns the shaft. The electric valve N316 switches the vacuum, and a tank inside the manifold stores it. Without vacuum the flaps stand open. Valve and tank are not in this model.', links: ['intake-flaps', 'intake-manifold'] }),
  general('sensor-g42', { name: 'Intake air temperature sender G42', code: 'G42', group: 'sensors', what: 'Measures how warm the incoming air is.', how: 'Warm air is thinner than cold air. So the engine computer needs the temperature to work out how much air the cylinders get. VW’s document names an air mass meter for this engine, which sits in the car’s intake pipe. This sender and its place in the model are estimates.', links: ['intake-manifold'] }),
  // ------------------------------------------------------------ fuel
  own('fuel-pump', { name: 'High-pressure fuel pump', group: 'fuel', what: 'Presses the fuel for injection straight into the cylinders.', how: 'It sits on the cylinder head. One plunger goes up and down and makes a pressure of {fuel-pressure-high}. The pressure can injure you, so it has to be let off before any pipe is opened. Its exact place and lean in the model are estimated.', links: ['fuel-pump-plunger', 'fuel-pump-sprocket', 'fuel-pump-valve-n276', 'fuel-line', 'sensor-g410'], facts: ['fuel-pressure-high', 'fuel-pressure-low'], faults: ['pump'], sources: [...ssp, 'mymotorlist-bws'] }),
  own('fuel-pump-sprocket', { name: 'Chain wheel with the cam of the fuel pump', group: 'fuel', what: 'Drives the high-pressure pump.', how: 'The cam chain turns this small wheel from outside. On its shaft sits a cam with two lobes, so the plunger makes two strokes in each turn. VW warns that the wheel must be locked with a special tool when the chain is fitted.', links: ['cam-chain', 'fuel-pump-tappet', 'fuel-pump'], facts: ['pump-teeth', 'fuel-pump-lobes'] }),
  own('fuel-pump-tappet', { name: 'Follower of the fuel pump', group: 'fuel', what: 'Passes the push of the cam to the plunger.', how: 'On the real engine it rolls on the cam with a roller. The model shows a flat one, and its size is estimated.', links: ['fuel-pump-sprocket', 'fuel-pump-plunger'] }),
  general('fuel-pump-plunger', { name: 'Plunger of the fuel pump', group: 'fuel', what: 'Presses the fuel together.', how: 'On its way out it pushes fuel to the rails. On its way back it makes room for new fuel. It fits its bore so closely that it needs no seal there.', links: ['fuel-pump-tappet', 'fuel-pump-spring', 'fuel-pump'], facts: ['fuel-pump-stroke'] }),
  general('fuel-pump-spring', { name: 'Spring of the fuel pump', group: 'fuel', what: 'Brings the plunger back.', how: 'It keeps the follower on the cam at every speed.', links: ['fuel-pump-plunger', 'fuel-pump-tappet'] }),
  general('fuel-pump-inlet-valve', { name: 'Inlet valve of the fuel pump', group: 'fuel', what: 'Lets fuel into the pump room.', how: 'Fuel flows in while the plunger goes back. When the plunger comes forward, the valve shuts and the pressure rises.', links: ['fuel-pump', 'fuel-pump-valve-n276'] }),
  general('fuel-pump-outlet-valve', { name: 'Outlet valve of the fuel pump', group: 'fuel', what: 'Lets fuel out to the rails and stops it from coming back.', how: 'It opens when the pressure in the pump is higher than in the rails.', links: ['fuel-pump', 'fuel-line'] }),
  own('fuel-pump-valve-n276', { name: 'Fuel pressure regulating valve N276', code: 'N276', group: 'fuel', what: 'Decides how high the pressure in the rails is.', how: 'It is screwed into the pump. The engine computer compares the signal of the sender G247 with the pressure it wants, and moves this valve.', links: ['fuel-pump', 'sensor-g247'], faults: ['pump'], sources: [...ssp, 'mymotorlist-bws'] }),
  general('fuel-pump-lid', { name: 'Fuel pump cap with damper', group: 'fuel', what: 'Smooths the pressure waves on the low-pressure side.', how: 'The damper under the cap takes up the shocks that the plunger makes.', links: ['fuel-pump'] }),
  general('fuel-pump-screws', { name: 'Fuel pump screws', group: 'fuel', what: 'Hold the pump on the head.', how: 'The spring and the cam push against the pump, so they are loosened a little at a time. Their number and places are estimated.', links: ['fuel-pump', 'cylinder-head'] }),
  general('fuel-line', { name: 'High-pressure fuel line', group: 'fuel', what: 'Brings the fuel from the pump to the rails.', how: 'It is a steel pipe, because a hose could not stand the pressure. Its way in the model is an estimate.', links: ['fuel-pump', 'fuel-rail-far', 'fuel-rail-line'], facts: ['fuel-pressure-high'] }),
  general('fuel-rail-line', { name: 'Line between the two fuel rails', group: 'fuel', what: 'Joins both rails, so that they have the same pressure.', how: 'The pump feeds one rail, and this line feeds the other. Its way in the model is an estimate.', links: ['fuel-rail-far', 'fuel-rail-near', 'fuel-line'] }),
  own('fuel-rail-near', { name: 'Lower fuel rail', group: 'fuel', what: 'Feeds the injectors of cylinders two, four and six.', how: 'This engine has one rail for each row of cylinders. This one lies below the intake flange and carries the pressure sender.', links: ['injector-2', 'injector-4', 'injector-6', 'sensor-g247', 'fuel-rail-line'], facts: ['fuel-pressure-high'] }),
  own('fuel-rail-far', { name: 'Upper fuel rail', group: 'fuel', what: 'Feeds the injectors of cylinders one, three and five.', how: 'It lies above the intake flange, under the intake pipes. The valve that limits the pressure sits on it.', links: ['injector-1', 'injector-3', 'injector-5', 'fuel-rail-valve', 'fuel-line'], facts: ['fuel-pressure-high'] }),
  own('fuel-rail-valve', { name: 'Pressure relief valve of the fuel rail', group: 'fuel', what: 'Protects the high-pressure side.', how: 'It opens when the pressure rises above {fuel-relief-pressure} and lets fuel back to the low-pressure side. The pipe for that is not in this model.', links: ['fuel-rail-far'], facts: ['fuel-relief-pressure'] }),
  own('injector-#', { name: 'Injector #', group: 'fuel', what: 'Sprays fuel straight into the cylinder.', how: 'A magnet lifts a needle for a very short time, and the high pressure does the rest. All six come from the intake side. So those for the far row are much longer than those for the near row. When the engine is cold, they spray a second time just before the spark. The late fire heats the catalysts quickly.', links: ['fuel-rail-near', 'fuel-rail-far', 'cylinder-head', 'piston-#'], facts: ['injection', 'fuel-pressure-high'] }),
  own('sensor-g247', { name: 'Fuel pressure sender G247', code: 'G247', group: 'sensors', what: 'Measures the pressure in the rails.', how: 'It sits on the lower rail. The engine computer uses it to steer the valve N276 on the pump.', links: ['fuel-rail-near', 'fuel-pump-valve-n276'], facts: ['fuel-pressure-high'] }),
  own('sensor-g410', { name: 'Low fuel pressure sender G410', code: 'G410', group: 'sensors', what: 'Measures the pressure of the fuel before the pump.', how: 'The electric pump in the tank brings the fuel here with {fuel-pressure-low}. With this signal the engine computer makes that pump run only as hard as it has to.', links: ['fuel-pump'], facts: ['fuel-pressure-low'] }),
  // ------------------------------------------------------------ exhaust
  own('catalyst-#', { name: 'Pre-catalyst #', group: 'exhaust', what: 'Cleans the exhaust gas of three cylinders, close to the engine.', how: 'This engine has two small catalysts right behind the manifolds, which get hot quickly. Two larger ones follow further back. Those belong to the car and are not in this model. The shape of these two is an estimate.', links: ['catalyst-core-#', 'exhaust-manifold-#', 'catalyst-bolts-#'], facts: ['catalysts'], faults: ['cold'], sources: [...ssp, 'mymotorlist-bws'] }),
  ...vrFamilies(write, more),
]
