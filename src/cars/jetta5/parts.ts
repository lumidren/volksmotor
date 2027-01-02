import type { Family, PartInfo } from '../../engines/info'

/** Texts about the car. Parts that exist on both sides have one text; `@` in a link stands for the same side. */
type Text = Omit<Family, 'ids' | 'basis'> & { id: string; sides?: true; basis?: Family['basis'] }
const golf = ['ssp321']

const texts: readonly Text[] = [
  // ------------------------------------------------------------ front suspension
  {
    id: 'front-strut', sides: true, name: 'Front strut', group: 'front',
    what: 'Carries the spring, damps its movement and guides the wheel.',
    how: 'The strut is a damper that also leads the wheel, a design named after MacPherson. Its tube is clamped in the wheel bearing housing and its rod is held by the body. Oil inside has to pass narrow valves whenever the wheel moves. That turns the movement into heat, so the car does not keep bouncing.',
    links: ['front-damper-rod-@', 'front-spring-@', 'front-knuckle-@', 'front-link-@'], facts: ['sport-lower', 'rough-higher'], sources: golf,
  },
  {
    id: 'front-damper-rod', sides: true, name: 'Front piston rod and extra spring', group: 'front',
    what: 'The rod moves the piston in the strut. The yellow piece on it is a second spring made of polyurethane.',
    how: 'The coil spring gets stiffer evenly. When the wheel comes up a long way, the soft plastic spring is squeezed as well, and it gets harder and harder. So the wheel never hits a hard stop.',
    links: ['front-strut-@', 'front-top-mount-@'], sources: golf,
  },
  {
    id: 'front-spring', sides: true, name: 'Front coil spring', group: 'front',
    what: 'Carries the weight of the front of the car and lets the wheel follow the road.',
    how: 'The steel wire is twisted when the spring is pressed together, and it pushes back. The force grows evenly with the way. The ends are wound narrower than the middle.',
    links: ['front-strut-@', 'front-top-mount-@'], facts: ['sport-lower', 'rough-higher'], sources: golf,
  },
  {
    id: 'front-top-mount', sides: true, name: 'Front top mount', group: 'front',
    what: 'Joins the strut to the body and keeps the noise of the road out.',
    how: 'Rubber and metal take the force of the spring and the force of the damper on separate ways into the body. It is soft in the direction of travel, for comfort, and stiff to the side, so that the steering answers quickly.',
    links: ['front-damper-rod-@', 'front-spring-@'], sources: golf,
  },
  {
    id: 'front-arm', sides: true, name: 'Front lower arm', group: 'front',
    what: 'Holds the lower end of the wheel and lets it swing up and down.',
    how: 'The arm is a triangle, so it holds the wheel sideways and lengthways at once. It turns in two rubber bushes on the subframe, and at the outer end there is a ball joint. Depending on the engine it is cast iron or sheet steel.',
    links: ['front-subframe', 'front-ball-joint-@'], sources: golf,
  },
  {
    id: 'front-ball-joint', sides: true, name: 'Front ball joint', group: 'front',
    what: 'Joins the lower arm to the wheel bearing housing.',
    how: 'A steel ball sits in a greased cup. It carries force and still turns in every direction, for the spring and for the steering. A rubber boot keeps the grease in and the dirt out.',
    links: ['front-arm-@', 'front-knuckle-@'], sources: golf,
  },
  {
    id: 'front-knuckle', sides: true, name: 'Front wheel bearing housing', group: 'front',
    what: 'The part that everything at the wheel is fixed to.',
    how: 'At the top it clamps the strut, below it stands on the ball joint, and behind the axle the track rod takes hold of it. When the track rod pushes or pulls, the whole housing turns with the wheel. The brake caliper is ahead of the axle.',
    links: ['front-strut-@', 'front-ball-joint-@', 'track-rod-@', 'front-hub-@', 'front-caliper-@'], sources: golf,
  },
  {
    id: 'front-hub', sides: true, name: 'Front wheel bearing and hub', group: 'front',
    what: 'Lets the wheel turn and brings the force of the drive shaft to it.',
    how: 'Hub and bearing are one compact unit, which VW calls the third generation. Four bolts from inside hold it on the housing. Its play never has to be set.',
    links: ['front-knuckle-@', 'drive-shaft-@', 'front-disc-@', 'front-wheel-@'], sources: golf,
  },
  {
    id: 'front-disc', sides: true, name: 'Front brake disc', group: 'front',
    what: 'Turns with the wheel. The pads press on it to slow the car down.',
    how: 'Braking turns movement into heat. The front brakes do most of the work, so this disc is two rings with air channels between them. It works as a fan while it turns.',
    links: ['front-caliper-@', 'front-hub-@'], facts: ['disc-front', 'disc-front-thickness'], sources: golf,
  },
  {
    id: 'front-caliper', sides: true, name: 'Front brake caliper', group: 'front',
    what: 'Presses the two brake pads onto the disc.',
    how: 'Brake fluid pushes one piston against the inner pad. The caliper can slide, so it pulls the outer pad against the disc with the same force.',
    links: ['front-disc-@', 'front-knuckle-@'], sources: golf,
  },
  {
    id: 'track-rod', sides: true, name: 'Track rod', group: 'front',
    what: 'Brings the movement of the steering gear to the wheel.',
    how: 'It has a ball joint at each end, so it can follow the spring. Its length sets the toe of the wheel, which is the small angle at which the wheel points inwards.',
    links: ['steering-rack', 'front-knuckle-@'], sources: golf,
  },
  {
    id: 'steering-rack', name: 'Steering gear with electric motor', group: 'front',
    what: 'Turns the movement of the steering wheel into a push to the left or right.',
    how: 'A small gear on the steering column moves a toothed bar. An electric motor helps with a second gear on the same bar. It helps more when parking and less at speed, and it needs no hydraulic pump on the engine.',
    links: ['track-rod-left', 'track-rod-right', 'front-subframe'], sources: golf,
  },
  {
    id: 'front-bar', name: 'Front anti-roll bar', group: 'front',
    what: 'Keeps the car from leaning too much in a bend.',
    how: 'The tube joins both front wheels. When both move together it only turns with them. In a bend one wheel goes up and the other down, and the tube is twisted and pushes back. It is linked to the strut one to one, so even a thin tube works well.',
    links: ['front-link-left', 'front-link-right', 'front-subframe'], sources: golf,
  },
  {
    id: 'front-link', sides: true, name: 'Front coupling rod', group: 'front',
    what: 'Joins the anti-roll bar to the strut.',
    how: 'Because it is fixed to the strut and not to the arm, its end moves exactly as far as the wheel.',
    links: ['front-bar', 'front-strut-@'], sources: golf,
  },
  {
    id: 'front-subframe', name: 'Front subframe', group: 'front',
    what: 'A strong frame that carries the lower arms, the steering gear and the anti-roll bar.',
    how: 'It is made of three pieces of aluminium: a plate in the middle and a console on each side. Six bolts hold it on the body, which also makes the front of the car stiffer.',
    links: ['front-arm-left', 'front-arm-right', 'steering-rack', 'front-bar'], sources: golf,
  },
  {
    id: 'drive-shaft-left', name: 'Left drive shaft', group: 'drive',
    what: 'Brings the force from the gearbox to the left front wheel.',
    how: 'The gearbox is on the left side of the car, so this shaft is the shorter one. It is solid. Joints at both ends let it turn while the wheel moves and steers.',
    links: ['gearbox', 'front-hub-left', 'drive-shaft-right'], sources: golf,
  },
  {
    id: 'drive-shaft-right', name: 'Right drive shaft', group: 'drive',
    what: 'Brings the force from the gearbox to the right front wheel.',
    how: 'It is the longer shaft and passes behind the engine. It is a tube: that makes it stiff against twisting without much weight.',
    links: ['gearbox', 'front-hub-right', 'drive-shaft-left'], sources: golf,
  },
  {
    id: 'front-wheel', sides: true, name: 'Front wheel', group: 'front', basis: 'general',
    what: 'Rim and tyre. They carry the car, steer it and pull it along.',
    how: 'The rim has fourteen spokes in seven pairs, drawn after photos of the owner’s car. The tyre grips the road with an area about the size of a hand.',
    links: ['front-hub-@'], facts: ['rim-size', 'tyre-size', 'track-front'], sources: ['ssp321', 'cars-data-jetta'],
  },
  // ------------------------------------------------------------ rear suspension
  {
    id: 'rear-subframe', name: 'Rear subframe', group: 'rear',
    what: 'Carries the links of both rear wheels.',
    how: 'It is welded from steel tubes and pressed sheets, and bolted firmly to the body. The links swing on its two side brackets.',
    links: ['upper-link-left', 'tie-link-left', 'lower-link-left', 'rear-bar'], sources: golf,
  },
  {
    id: 'trailing-arm', sides: true, name: 'Trailing arm', group: 'rear',
    what: 'Leads the rear wheel and takes the forces of braking and bumps.',
    how: 'It carries hardly any force from the side, because three other links do that. So its front bush can be very soft and swallow the edges of the road. This is the idea of the four-link axle: comfort and precise steering no longer get in the way of each other.',
    links: ['trailing-bracket-@', 'rear-knuckle-@'], work: ['torque-trailing-arm'], sources: ['ssp321', 'vw-rear-axle'],
  },
  {
    id: 'trailing-bracket', sides: true, name: 'Trailing arm bracket', group: 'rear',
    what: 'Holds the front end of the trailing arm on the body.',
    how: 'The soft bush of the arm sits between its two cheeks. The place of the bracket on the body also sets the direction of the wheel, so it is marked before it comes off.',
    links: ['trailing-arm-@'], work: ['torque-trailing-bracket'], sources: ['vw-rear-axle', 'ssp321'],
  },
  {
    id: 'upper-link', sides: true, name: 'Rear upper link', group: 'rear',
    what: 'Holds the top of the rear wheel sideways.',
    how: 'Together with the lower link it decides how far the wheel leans in when the spring moves. This lean is called camber, and on this axle it can be set apart from the toe.',
    links: ['rear-subframe', 'rear-knuckle-@'], sources: golf,
  },
  {
    id: 'tie-link', sides: true, name: 'Rear tie link', group: 'rear',
    what: 'Sets the direction of the rear wheel.',
    how: 'The three cross links have different lengths and angles. So in a bend the outer rear wheel turns in very slightly by itself. That keeps the car calm and easy to control.',
    links: ['rear-subframe', 'rear-knuckle-@'], sources: golf,
  },
  {
    id: 'lower-link', sides: true, name: 'Rear lower link', group: 'rear',
    what: 'Holds the bottom of the rear wheel and carries the spring.',
    how: 'The spring stands on it about halfway between the body and the wheel. So the spring moves less than the wheel, and it has to be stronger than one that stands right at the wheel.',
    links: ['rear-subframe', 'rear-spring-@', 'rear-knuckle-@'], sources: golf,
  },
  {
    id: 'rear-spring', sides: true, name: 'Rear coil spring', group: 'rear',
    what: 'Carries the weight of the back of the car.',
    how: 'It stands apart from the damper. That leaves room for a wide and low boot, because only the slim damper reaches up high.',
    links: ['lower-link-@', 'spring-seat-@', 'rear-damper-@'], facts: ['sport-lower', 'rough-higher'], sources: golf,
  },
  {
    id: 'spring-seat', sides: true, name: 'Rear spring seat', group: 'rear', basis: 'general',
    what: 'A rubber ring between the spring and the body.',
    how: 'It keeps the spring in its place and keeps its noise away from the body.',
    links: ['rear-spring-@'], sources: golf,
  },
  {
    id: 'rear-damper', sides: true, name: 'Rear damper', group: 'rear',
    what: 'Stops the rear wheel from bouncing.',
    how: 'It is fixed close to the wheel, so it moves nearly as far as the wheel does. The longer the way, the finer it can work. Inside, oil is pressed through small valves.',
    links: ['rear-damper-rod-@', 'rear-knuckle-@', 'rear-spring-@'], sources: golf,
  },
  {
    id: 'rear-damper-rod', sides: true, name: 'Rear damper rod and top bearing', group: 'rear',
    what: 'Joins the damper to the body.',
    how: 'The rod goes down into the damper and moves the piston there. Two bolts hold the top bearing in the wheel arch.',
    links: ['rear-damper-@'], sources: golf,
  },
  {
    id: 'rear-knuckle', sides: true, name: 'Rear wheel bearing housing', group: 'rear',
    what: 'All four links, the damper and the brake meet here.',
    how: 'It is forged from steel. A strong stub axle is part of it, and the wheel bearing sits on that.',
    links: ['trailing-arm-@', 'upper-link-@', 'tie-link-@', 'lower-link-@', 'rear-hub-@'], sources: golf,
  },
  {
    id: 'rear-hub', sides: true, name: 'Rear wheel bearing and hub', group: 'rear',
    what: 'Lets the rear wheel turn.',
    how: 'Hub and bearing are one piece. A single stretch bolt presses it onto the stub axle, and this bolt gives the bearing the tension that it needs.',
    links: ['rear-knuckle-@', 'rear-disc-@', 'rear-wheel-@'], work: ['torque-rear-hub'], sources: ['ssp321', 'vw-rear-axle'],
  },
  {
    id: 'rear-disc', sides: true, name: 'Rear brake disc', group: 'rear',
    what: 'Slows the rear wheel down when the pads press on it.',
    how: 'When the car brakes, its weight moves to the front. The rear brakes do less work, so this disc is smaller and solid.',
    links: ['rear-caliper-@', 'rear-hub-@'], facts: ['disc-rear', 'disc-rear-thickness'], sources: golf,
  },
  {
    id: 'rear-caliper', sides: true, name: 'Rear brake caliper', group: 'rear',
    what: 'Works as the foot brake and as the handbrake.',
    how: 'The brake pedal moves the piston with fluid. The handbrake moves the same piston with a cable and a lever, so the car stays parked even without pressure in the fluid.',
    links: ['rear-disc-@', 'rear-knuckle-@'], sources: golf,
  },
  {
    id: 'rear-bar', name: 'Rear anti-roll bar', group: 'rear',
    what: 'Keeps the back of the car from leaning in a bend.',
    how: 'It works like the one in front: it is twisted when one wheel moves more than the other.',
    links: ['rear-link-left', 'rear-link-right', 'rear-subframe'], sources: golf,
  },
  {
    id: 'rear-link', sides: true, name: 'Rear coupling rod', group: 'rear',
    what: 'Joins the rear anti-roll bar to the wheel.',
    how: 'Small joints at both ends let it follow the swing of the trailing arm.',
    links: ['rear-bar', 'rear-knuckle-@'], work: ['torque-rear-link'], sources: ['ssp321', 'vw-rear-axle'],
  },
  {
    id: 'rear-wheel', sides: true, name: 'Rear wheel', group: 'rear', basis: 'general',
    what: 'Rim and tyre of the rear axle. They carry the car and keep it on its way.',
    how: 'The front wheels drive and steer. The rear wheels follow, and their exact direction decides how calm the car feels in a bend.',
    links: ['rear-hub-@'], facts: ['rim-size', 'tyre-size', 'track-rear'], sources: ['ssp321', 'cars-data-jetta'],
  },
  // ------------------------------------------------------------ fuel, in the order of its way
  {
    id: 'fuel-tank', name: 'Fuel tank', group: 'tank', basis: 'manual',
    what: 'Stores the fuel. It lies under the rear seats, ahead of the rear axle.',
    how: 'This place is safe in a crash, and the weight of the fuel stays low and between the axles. The tank is plastic, and two steel straps hold it up.',
    links: ['fuel-pump', 'tank-straps', 'filler-neck', 'vapour-line'], work: ['torque-tank-strap'], sources: ['vw-fuel-tank'],
  },
  {
    id: 'tank-straps', name: 'Tank straps', group: 'tank', basis: 'manual',
    what: 'Hold the tank under the floor.',
    how: 'They go around the bottom of the tank and are bolted to the body in front and behind.',
    links: ['fuel-tank'], work: ['torque-tank-strap'], sources: ['vw-fuel-tank'],
  },
  {
    id: 'fuel-pump', name: 'Fuel delivery unit', code: 'G6 and G', group: 'tank', basis: 'manual',
    what: 'Here the way of the fuel begins: an electric pump inside the tank pushes it to the engine.',
    how: 'The pump stands in a pot that stays full even in a bend. A strainer at the bottom holds dirt back, and the fuel around the pump cools it. A valve keeps the pressure in the line when the pump stops, so the engine starts quickly. The arm with the float measures how much fuel is left. The unit is reached through a cover under the rear seat.',
    links: ['fuel-tank', 'pump-ring', 'supply-line', 'return-line'], work: ['holding-pressure', 'torque-tank-ring'], sources: ['vw-fuel-tank', 'vw-fuel-unit', 'vw-fuel-holding'],
  },
  {
    id: 'pump-ring', name: 'Locking ring of the delivery unit', group: 'tank', basis: 'manual',
    what: 'Presses the delivery unit onto the tank, so that nothing leaks.',
    how: 'A rubber seal lies under the flange. The ring is turned on with a special tool.',
    links: ['fuel-pump', 'fuel-tank'], work: ['torque-tank-ring'], sources: ['vw-fuel-tank', 'vw-fuel-unit'],
  },
  {
    id: 'supply-line', name: 'Supply line to the filter', group: 'tank', basis: 'manual',
    what: 'The black line that brings fuel from the pump to the filter.',
    how: 'The lines clip onto their connections without a tool. In the workshop manual the supply is black and the return is blue, and so they are here.',
    links: ['fuel-pump', 'fuel-filter'], facts: ['regulator-pressure'], sources: ['vw-fuel-filter', 'vw-fuel-unit'],
  },
  {
    id: 'fuel-filter', name: 'Fuel filter with pressure regulator', group: 'tank', basis: 'manual',
    what: 'Cleans the fuel and keeps its pressure even.',
    how: 'Fine paper in the can stops dirt that would block the injectors. The regulator holds the pressure at {regulator-pressure}. What the engine does not need goes back to the tank from here, so only one line has to run to the front. Since {regulator-since} filter and regulator are one piece.',
    links: ['supply-line', 'return-line', 'engine-line', 'fuel-tank'], facts: ['regulator-pressure', 'regulator-since'], work: ['holding-pressure', 'torque-filter-clamp'], sources: ['vw-fuel-filter', 'vw-fuel-filter-fit'],
    notes: [{ text: 'The fuel in the lines is under pressure, also when the engine is off. An arrow on the filter shows the direction of flow.', sources: ['vw-fuel-filter-fit'] }],
  },
  {
    id: 'return-line', name: 'Return line to the tank', group: 'tank', basis: 'manual',
    what: 'The blue line that brings spare fuel back into the tank.',
    how: 'The pump always delivers more than the engine burns. The pressure regulator lets the rest flow back. Because the way is short, this fuel never gets warm at the engine.',
    links: ['fuel-filter', 'fuel-pump'], sources: ['vw-fuel-filter', 'vw-fuel-unit'],
  },
  {
    id: 'engine-line', name: 'Fuel line to the engine', group: 'tank', basis: 'manual',
    what: 'Brings the clean fuel from the filter under the floor to the fuel rail.',
    how: 'It is a single line, because nothing flows back from the engine. In the engine bay a hose joins it to the rail, and there the injectors spray the fuel into the intake ducts.',
    links: ['fuel-filter'], facts: ['regulator-pressure'], work: ['holding-pressure'], sources: ['vw-fuel-filter'],
    notes: [{ text: 'The exact way of this line under the floor is estimated in this model.', sources: ['vw-fuel-filter'] }],
  },
  {
    id: 'filler-neck', name: 'Filler neck and cap', group: 'tank', basis: 'manual',
    what: 'The way for the fuel from the flap at the right rear wing into the tank.',
    how: 'The thin pipe beside it lets air out while fuel flows in. When the fuel reaches its end, the pump nozzle at the station switches off.',
    links: ['fuel-tank', 'vapour-line'], sources: ['vw-fuel-tank'],
  },
  {
    id: 'vapour-line', name: 'Vapour line with its valves', group: 'tank', basis: 'manual',
    what: 'Leads petrol vapour from the top of the tank to the charcoal filter.',
    how: 'Petrol always gives off vapour, above all when it is warm. A gravity valve closes the line when the car leans more than {vapour-angle}, so that no fuel runs out if the car rolls over.',
    links: ['fuel-tank', 'charcoal-filter'], facts: ['vapour-angle'], sources: ['vw-charcoal', 'vw-charcoal-overview'],
  },
  {
    id: 'charcoal-filter', name: 'Activated charcoal filter', group: 'tank', basis: 'manual',
    what: 'Catches petrol vapour, so that it does not get into the air.',
    how: 'Charcoal has countless tiny holes that hold the vapour. While the warm engine runs, an electric valve opens from time to time. Then fresh air is drawn through the charcoal, and the engine burns the vapour that comes out.',
    links: ['vapour-line'], work: ['torque-charcoal'], sources: ['vw-charcoal', 'vw-charcoal-overview'],
  },
  // ------------------------------------------------------------ gearbox and exhaust
  {
    id: 'gearbox', name: 'Gearbox', group: 'drive', basis: 'general',
    what: 'Changes the speed of the engine into a speed and a force that suit the road.',
    how: 'Pairs of gear wheels of different sizes turn with the engine. The driver chooses which pair drives. The differential behind it shares the force between both wheels and lets them turn at different speeds in a bend. The shape here is estimated.',
    links: ['drive-shaft-left', 'drive-shaft-right'], sources: golf,
  },
  {
    id: 'exhaust-middle', name: 'Centre silencer with front pipe', group: 'drive', basis: 'general',
    what: 'Takes the exhaust gas on from the catalytic converter and makes it quieter.',
    how: 'The gas comes in hard pulses. Chambers in the can let them spread and cancel each other out. Shape and way are estimated.',
    links: ['exhaust-rear'], sources: ['cars-data-jetta'],
  },
  {
    id: 'exhaust-rear', name: 'Rear silencer with tail pipe', group: 'drive', basis: 'general',
    what: 'Takes away the last noise and leads the gas out behind the car.',
    how: 'The pipe passes over the links of the rear axle. Rubber loops carry the can, so that it can move and grow with the heat. Shape and way are estimated.',
    links: ['exhaust-middle'], sources: ['cars-data-jetta'],
  },
]

/** The text of every part, with both sides spelt out. */
export const info: ReadonlyMap<string, PartInfo> = new Map(texts.flatMap(({ sides, ...text }) => (sides ? ['left', 'right'] : ['']).map((side): [string, PartInfo] => {
  const id = side ? `${text.id}-${side}` : text.id
  return [id, { basis: 'training', ...text, id, name: side ? `${text.name}, ${side}` : text.name, links: text.links.map((l) => l.replace('@', side)) }]
})))
