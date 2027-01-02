import type { Family, Fault } from '../info'

/** Reported by owners and databases. Trust C: nobody has measured how often. */
export const faults: Record<string, Fault> = {
  chain: { text: 'The timing chain stretches. It can jump teeth, also while the car is parked in gear.', sources: ['mymotorlist-blf', 'auto-abc'] },
  carbon: { text: 'Carbon builds up on the intake valves, because no fuel washes over them.', sources: ['mymotorlist-blf', 'auto-abc'] },
  throttle: { text: 'Carbon makes the throttle stick.', sources: ['mymotorlist-blf', 'auto-abc'] },
  egr: { text: 'Carbon makes the exhaust gas recirculation valve stick.', sources: ['mymotorlist-blf', 'auto-abc'] },
  cold: { text: 'Hard starting in cold weather.', sources: ['mymotorlist-blf', 'auto-abc'] },
  rings: { text: 'Piston rings stick after about {ring-sticking-distance}, and the engine begins to use oil.', sources: ['mymotorlist-blf'] },
  coils: { text: 'Ignition coils do not last long.', sources: ['mymotorlist-blf'] },
  thermostat: { text: 'The thermostat does not last long.', sources: ['mymotorlist-blf'] },
  adjuster: { text: 'The cam adjuster does not last long.', sources: ['mymotorlist-blf'] },
}

const overview = {
  block: ['vw-block'], head: ['vw-head-overview'], crank: ['vw-flywheel-end'], pistons: ['vw-pistons'], oil: ['vw-oil-parts'], cooling: ['vw-cooling-parts'],
  intake: ['vw-intake-blf'], exhaust: ['vw-exhaust-blf'], ignition: ['vw-ignition'], belt: ['vw-belt'], air: ['vw-air-filter'], egr: ['vw-egr'], rail: ['vw-fuel-rail'],
}

/**
 * Text for every part. `#` stands for the number in the part's id. Numbers never
 * stand in the text itself: {fact-id} puts in a fact with its unit.
 * `basis` says what the text rests on: the training document for the BAG, the
 * workshop manual for all three codes, or general knowledge of engines.
 */
export const families: readonly Family[] = [
  // ------------------------------------------------------------ bottom end
  {
    ids: ['cylinder-block'], name: 'Cylinder block', group: 'bottom', basis: 'general',
    what: 'The main casting. It holds the cylinders, the crankshaft and the passages for oil and coolant.',
    how: 'Each piston runs in its own bore. Coolant flows around the bores in a closed jacket. Five walls below the bores carry the crankshaft in the main bearings. Oil under pressure reaches these bearings through drillings in the walls. The head is bolted on top, the sump closes the bottom.',
    links: ['cylinder-head', 'crankshaft', 'piston-1', 'sump', 'timing-cover'], facts: ['block-material', 'displacement', 'bore', 'bore-honed', 'stroke', 'compression-pressure'], work: ['main-cap-warning'], sources: overview.block,
  },
  {
    ids: ['crankshaft'], name: 'Crankshaft', group: 'bottom', basis: 'general',
    what: 'Turns the up and down movement of the pistons into rotation.',
    how: 'Each rod pushes on a journal that sits off centre, so the push becomes a turning force. Cylinders one and four move together, two and three move the other way. The heavy webs opposite the journals balance part of the moving weight. Oil passes through drillings from the main bearings to the rod bearings.',
    links: ['rod-1', 'main-cap-1', 'flywheel', 'crank-pulley', 'crank-sprocket'], facts: ['stroke', 'crankpin-diameter', 'main-bearings', 'firing-order'], work: ['main-cap-warning'], sources: overview.crank,
  },
  {
    ids: ['main-cap-#'], name: 'Main bearing cap #', group: 'bottom', basis: 'manual',
    what: 'Holds the crankshaft against the block from below.',
    how: 'The cap and the block form one round bearing seat. They are bored together at the factory, so a cap only fits in its own place. VW says the caps must never be loosened.',
    links: ['crankshaft', 'main-shells-#', 'main-cap-bolts-#'], work: ['main-cap-warning'], sources: overview.crank,
  },
  {
    ids: ['main-cap-bolts-#'], name: 'Main bearing bolts #', group: 'bottom', basis: 'manual',
    what: 'Two bolts that clamp the main bearing cap to the block.',
    how: 'They carry the full force of combustion, which pushes the crankshaft down. VW gives no tightening value, because these bolts must never be loosened.',
    links: ['main-cap-#', 'cylinder-block'], work: ['torque-main-bearing', 'main-cap-warning'], sources: overview.crank,
  },
  {
    ids: ['main-shells-#'], name: 'Main bearing shells #', group: 'bottom', basis: 'general',
    what: 'Two thin half shells of soft metal that the crankshaft turns in.',
    how: 'Oil under pressure fills the small gap between shell and shaft. When the engine runs, the shaft floats on this film and does not touch the metal. The soft surface takes up small particles and protects the shaft.',
    links: ['crankshaft', 'main-cap-#', 'oil-pump-housing'], facts: ['main-bearings'], work: ['main-cap-warning'], sources: overview.crank,
  },
  {
    ids: ['rod-#'], name: 'Connecting rod #', group: 'bottom', basis: 'manual',
    what: 'Links the piston to the crankshaft.',
    how: 'The small end swings on the piston pin. The big end turns around the crank journal. VW breaks the big end in two at the factory instead of sawing it, so the two rough faces fit together in only one way.',
    links: ['piston-#', 'piston-pin-#', 'rod-cap-#', 'rod-shells-#', 'crankshaft'], facts: ['rod-length', 'crankpin-diameter'], work: ['rod-bearing-clearance', 'torque-rod-m7', 'torque-rod-m8'], sources: overview.pistons,
  },
  {
    ids: ['rod-cap-#'], name: 'Rod bearing cap #', group: 'bottom', basis: 'manual',
    what: 'Closes the big end of the rod around the crank journal.',
    how: 'The cap is broken off its own rod during manufacture. It fits only that rod, and only one way round. Mark both before you take them apart.',
    links: ['rod-#', 'rod-bolts-#', 'rod-shells-#'], work: ['torque-rod-m7', 'torque-rod-m8'], sources: overview.pistons,
  },
  {
    ids: ['rod-bolts-#'], name: 'Rod bolts #', group: 'bottom', basis: 'manual',
    what: 'Two bolts that hold the cap on the rod.',
    how: 'They are tightened until they stretch a little, which keeps the clamping force even. For that reason they are used once. VW lists two thread sizes with different values.',
    links: ['rod-#', 'rod-cap-#'], work: ['torque-rod-m7', 'torque-rod-m8'], sources: overview.pistons,
  },
  {
    ids: ['rod-shells-#'], name: 'Rod bearing shells #', group: 'bottom', basis: 'general',
    what: 'Two half shells between the rod and the crank journal.',
    how: 'They work like the main bearing shells. Oil comes through a drilling in the crankshaft and forms a film that carries the load.',
    links: ['rod-#', 'rod-cap-#', 'crankshaft'], facts: ['crankpin-diameter'], work: ['rod-bearing-clearance'], sources: overview.pistons,
  },
  {
    ids: ['piston-#'], name: 'Piston #', group: 'bottom', basis: 'general',
    what: 'Takes the pressure of combustion and passes it to the rod.',
    how: 'The piston draws air in on its way down, compresses it on its way up, and is pushed down when the mixture burns. Then it pushes the exhaust gas out. This takes two turns of the crankshaft. The hollow in the crown guides the air and leaves room for the valves.',
    links: ['ring-top-#', 'piston-pin-#', 'rod-#', 'cylinder-block', 'injector-#'], facts: ['piston-diameter', 'piston-pin-height', 'stroke', 'compression'], faults: ['rings'], work: ['compression-pressure'], sources: ['vw-pistons', 'vw-piston-sizes'],
  },
  {
    ids: ['piston-pin-#'], name: 'Piston pin #', group: 'bottom', basis: 'general',
    what: 'The hinge between piston and rod.',
    how: 'A hollow steel pin sits in both sides of the piston and passes through the small end of the rod. The rod swings on it with every stroke.',
    links: ['piston-#', 'rod-#', 'pin-clips-#'], sources: overview.pistons,
  },
  {
    ids: ['pin-clips-#'], name: 'Pin clips #', group: 'bottom', basis: 'general',
    what: 'Two spring clips that keep the piston pin in place.',
    how: 'Each clip snaps into a groove at the end of the pin bore. Without them the pin could slide out and scratch the cylinder.',
    links: ['piston-pin-#', 'piston-#'], sources: overview.pistons,
  },
  {
    ids: ['ring-top-#'], name: 'First compression ring #', group: 'bottom', basis: 'general',
    what: 'Seals the gas pressure above the piston.',
    how: 'The ring is open at one point, so it can spring outwards against the cylinder. Gas pressure behind the ring presses it out even harder. It also passes heat from the piston to the cool cylinder wall.',
    links: ['piston-#', 'ring-second-#', 'cylinder-block'], faults: ['rings'], work: ['ring-gap-1'], sources: ['vw-piston-check'],
  },
  {
    ids: ['ring-second-#'], name: 'Second compression ring #', group: 'bottom', basis: 'general',
    what: 'Stops gas that gets past the first ring, and scrapes oil down.',
    how: 'It works like the first ring, at a lower pressure. Its edge wipes oil from the cylinder wall on the way down.',
    links: ['piston-#', 'ring-top-#', 'ring-oil-#'], faults: ['rings'], work: ['ring-gap-2'], sources: ['vw-piston-check'],
  },
  {
    ids: ['ring-oil-#'], name: 'Oil scraper ring #', group: 'bottom', basis: 'general',
    what: 'Takes extra oil off the cylinder wall.',
    how: 'Two thin rails are pushed against the wall by a spring ring between them. The oil runs back to the sump through openings in the groove. When this ring sticks, oil stays on the wall and burns.',
    links: ['piston-#', 'ring-second-#', 'sump'], faults: ['rings'], work: ['ring-gap-oil'], sources: ['vw-piston-check'],
  },
  {
    ids: ['flywheel'], name: 'Flywheel', group: 'bottom', basis: 'general',
    what: 'Smooths the turning of the crankshaft and carries the clutch.',
    how: 'The cylinders push one after another. The heavy disc stores energy from each push and gives it back in between. The starter turns the engine through the teeth on the rim.',
    links: ['crankshaft', 'flywheel-bolts', 'crank-seal-flange'], work: ['torque-flywheel'], sources: overview.crank,
  },
  {
    ids: ['flywheel-bolts'], name: 'Flywheel bolts', group: 'bottom', basis: 'manual',
    what: 'Hold the flywheel on the crankshaft.',
    how: 'They pass the whole torque of the engine to the flywheel by clamping it. VW asks for new bolts.',
    links: ['flywheel', 'crankshaft'], work: ['torque-flywheel'], sources: overview.crank,
  },
  {
    ids: ['crank-seal-flange'], name: 'Sealing flange, flywheel end', group: 'bottom', basis: 'manual',
    what: 'Closes the block around the crankshaft at the flywheel end and keeps the oil in.',
    how: 'A seal in the flange lies against the turning shaft. The sender wheel for the engine speed sender belongs to the same unit, so the speed sender sits right beside it.',
    links: ['crankshaft', 'flywheel', 'sensor-g28'], sources: overview.crank,
  },
  {
    ids: ['sump'], name: 'Sump', group: 'bottom', basis: 'manual',
    what: 'Holds the engine oil and closes the engine from below.',
    how: 'Oil that has done its work runs back here. The pump draws it up again through the pickup, which sits just above the floor. The sump is sealed with silicone sealant and not with a loose gasket.',
    links: ['oil-pump-pickup', 'drain-plug', 'sump-bolts', 'cylinder-block'], facts: ['oil-capacity'], work: ['torque-sump', 'oil-capacity', 'oil-grade'], sources: overview.oil,
  },
  {
    ids: ['sump-bolts'], name: 'Sump bolts', group: 'bottom', basis: 'manual',
    what: 'Hold the sump against the block.',
    how: 'They are first tightened lightly all round, so the sealant spreads evenly, and then to the full value.',
    links: ['sump', 'cylinder-block'], work: ['torque-sump'], sources: ['vw-sump'],
  },
  {
    ids: ['drain-plug'], name: 'Oil drain plug', group: 'bottom', basis: 'manual',
    what: 'Opens the lowest point of the sump to let the old oil out.',
    how: 'The plug has its own seal, which cannot be changed alone. VW asks for a new plug each time.',
    links: ['sump'], work: ['torque-drain-plug', 'oil-capacity', 'oil-grade'], sources: overview.oil,
  },

  // ------------------------------------------------------------ cylinder head
  {
    ids: ['cylinder-head'], name: 'Cylinder head', group: 'head', basis: 'general',
    what: 'Closes the cylinders from above. It holds the valves, ports, spark plugs and injectors.',
    how: 'Air comes in on one side and exhaust gas leaves on the other. Coolant crosses the head and takes the heat away around the combustion chambers. Each chamber has two inlet and two exhaust valves, with the spark plug in the middle and the injector on the inlet side.',
    links: ['head-gasket', 'camshaft-housing', 'intake-valve-1a', 'exhaust-valve-1a', 'intake-manifold-lower'], facts: ['head-material', 'head-height', 'compression'], work: ['torque-head', 'head-bolt-order', 'head-height'], sources: ['vw-head', 'vw-head-overview'],
  },
  {
    ids: ['head-gasket'], name: 'Cylinder head gasket', group: 'head', basis: 'manual',
    what: 'Seals combustion gas, coolant and oil between block and head.',
    how: 'It is a metal gasket. Raised beads around each bore and each passage are pressed flat when the head is bolted down. VW says all the coolant must be renewed after the gasket was changed.',
    links: ['cylinder-head', 'cylinder-block', 'head-bolts'], work: ['torque-head', 'coolant-capacity'], sources: ['vw-head-overview', 'vw-head'],
  },
  {
    ids: ['head-bolts'], name: 'Cylinder head bolts', group: 'head', basis: 'manual',
    what: 'Ten bolts that clamp the head and its gasket to the block.',
    how: 'They are tightened in steps and then turned by an angle, from the middle outwards. This stretches them evenly, so the gasket is pressed the same everywhere. VW asks for new bolts.',
    links: ['cylinder-head', 'head-gasket', 'cylinder-block'], work: ['torque-head', 'head-bolt-order'], sources: ['vw-head'],
  },
  {
    ids: ['intake-valve-#'], name: 'Inlet valve #', group: 'head', basis: 'general',
    what: 'Opens to let air into the cylinder and closes to seal it.',
    how: 'The cam pushes the valve down through the follower. The spring pulls it shut again. Fuel is sprayed straight into the cylinder on this engine, so it never washes the valve clean.',
    links: ['intake-follower-#', 'intake-spring-#', 'inlet-camshaft', 'cylinder-head'], facts: ['inlet-valve-diameter', 'inlet-stem-diameter', 'inlet-valve-length', 'inlet-seat-diameter', 'valve-seat-angle'], faults: ['carbon'], work: ['inlet-seat-diameter'], sources: ['vw-valve-sizes', 'vw-valve-gear'],
  },
  {
    ids: ['exhaust-valve-#'], name: 'Exhaust valve #', group: 'head', basis: 'general',
    what: 'Opens to let burned gas out of the cylinder.',
    how: 'It works like the inlet valve, but hot gas flows past it. The valve gives its heat to the seat each time it closes, and to the guide along its stem.',
    links: ['exhaust-follower-#', 'exhaust-spring-#', 'exhaust-camshaft', 'exhaust-manifold'], facts: ['exhaust-valve-diameter', 'exhaust-stem-diameter', 'exhaust-valve-length', 'exhaust-seat-diameter', 'valve-seat-angle'], work: ['exhaust-seat-diameter'], sources: ['vw-valve-sizes', 'vw-valve-gear'],
  },
  {
    ids: ['intake-spring-#', 'exhaust-spring-#'], name: '@ valve spring #', group: 'head', basis: 'general',
    what: 'Closes the valve and keeps the follower on the cam.',
    how: 'The cam presses the spring together while it opens the valve. The spring must be strong enough to close the valve in time at high speed.',
    links: ['@-valve-#', '@-retainer-#', '@-follower-#'], sources: ['vw-valve-gear'],
  },
  {
    ids: ['intake-retainer-#', 'exhaust-retainer-#'], name: '@ spring plate and wedges #', group: 'head', basis: 'general',
    what: 'Passes the force of the spring to the valve.',
    how: 'Two small wedges grip a groove in the valve stem. The spring pushes the plate up over their cone, which squeezes them tighter.',
    links: ['@-valve-#', '@-spring-#'], sources: ['vw-valve-gear'],
  },
  {
    ids: ['intake-follower-#', 'exhaust-follower-#'], name: '@ roller follower #', group: 'head', basis: 'manual',
    what: 'A small lever between cam and valve.',
    how: 'One end rests on the hydraulic support, the other on the valve stem. The cam presses on a roller in the middle. Rolling instead of sliding saves friction. Because the lever pivots at one end, the valve moves further than the cam pushes.',
    links: ['@-lifter-#', '@-valve-#', '@-cam'], facts: ['valve-gear'], sources: overview.head,
  },
  {
    ids: ['intake-lifter-#', 'exhaust-lifter-#'], name: '@ hydraulic support #', group: 'head', basis: 'manual',
    what: 'Carries one end of the follower and takes up any gap by itself.',
    how: 'Engine oil fills a small chamber inside. A spring pushes the plunger out until there is no play. When the cam presses, a ball valve closes and the oil holds the plunger still. The valve clearance therefore never needs to be set.',
    links: ['@-follower-#', 'cylinder-head', 'oil-pump-housing'], facts: ['valve-gear'], sources: overview.head,
  },
  {
    ids: ['camshaft-housing'], name: 'Camshaft housing', group: 'head', basis: 'manual',
    what: 'Carries both camshafts and closes the top of the head.',
    how: 'The camshafts turn in bearings inside the housing, so there are no loose bearing caps. The high-pressure fuel pump, the valve for the cam adjuster and the Hall sender are fitted to it. The joint to the head is sealed with sealant.',
    links: ['inlet-camshaft', 'exhaust-camshaft', 'cylinder-head', 'fuel-pump', 'camshaft-housing-bolts'], work: ['torque-cam-housing'], sources: overview.head,
  },
  {
    ids: ['camshaft-housing-bolts'], name: 'Camshaft housing bolts', group: 'head', basis: 'manual',
    what: 'Hold the camshaft housing on the head.',
    how: 'They are tightened from the inside outwards, and the housing must not tilt while they pull it down. VW asks for new bolts.',
    links: ['camshaft-housing', 'cylinder-head'], work: ['torque-cam-housing'], sources: overview.head,
  },
  {
    ids: ['inlet-camshaft'], name: 'Inlet camshaft', group: 'head', basis: 'training',
    what: 'Opens the inlet valves and drives the high-pressure fuel pump.',
    how: 'It turns at half the speed of the crankshaft. Eight cams open the inlet valves. A double cam at one place pushes the fuel pump twice in every turn. The cam adjuster at the chain end can turn the shaft forwards against its sprocket.',
    links: ['cam-adjuster-rotor', 'fuel-pump-tappet', 'intake-follower-1a', 'camshaft-housing', 'sensor-g40'], facts: ['inlet-duration', 'inlet-peak', 'adjuster-range-cam'], sources: ['ssp296', 'vw-valve-gear'],
  },
  {
    ids: ['exhaust-camshaft'], name: 'Exhaust camshaft', group: 'head', basis: 'general',
    what: 'Opens the exhaust valves.',
    how: 'It turns at half the speed of the crankshaft, because each cylinder needs two turns for one full cycle. Its sprocket is bolted on directly, so its timing is fixed.',
    links: ['exhaust-sprocket', 'exhaust-follower-1a', 'camshaft-housing'], facts: ['exhaust-duration', 'exhaust-peak'], sources: ['vw-valve-gear'],
  },
  {
    ids: ['inlet-camshaft-cover', 'exhaust-camshaft-cover'], name: '@ camshaft end cap', group: 'head', basis: 'general',
    what: 'Closes the opening behind the camshaft.',
    how: 'The cap keeps oil in. Behind it lies the end of the camshaft, which the workshop holds with a locking tool when the timing is checked.',
    links: ['@-camshaft', 'camshaft-housing'], sources: ['sealey', 'vw-head-overview'],
  },

  // ------------------------------------------------------------ timing
  {
    ids: ['timing-chain'], name: 'Timing chain', group: 'timing', basis: 'training',
    what: 'Drives both camshafts from the crankshaft.',
    how: 'The chain runs around the crank sprocket and the two camshaft sprockets. It keeps the valves in step with the pistons. If it stretches or jumps a tooth, the valves open at the wrong time, and on many engines they then hit the pistons.',
    links: ['crank-sprocket', 'cam-adjuster-housing', 'exhaust-sprocket', 'chain-tensioner', 'guide-rail'], facts: ['cam-drive', 'chain-links', 'crank-teeth', 'cam-teeth'], faults: ['chain'], sources: ['ssp296', 'vw-chain'],
  },
  {
    ids: ['crank-sprocket'], name: 'Crankshaft sprocket', group: 'timing', basis: 'manual',
    what: 'Drives the timing chain and the oil pump chain.',
    how: 'It has two rows of teeth. The pulley bolt clamps it to the crankshaft together with the bush and the pulley. Nothing else stops it from turning on the shaft, so that bolt matters a lot.',
    links: ['timing-chain', 'oil-pump-chain', 'crank-pulley-bolt', 'crankshaft'], facts: ['crank-teeth', 'pump-drive-teeth'], work: ['torque-crank-bolt-solid', 'torque-crank-bolt-drilled'], sources: ['vw-chain', 'vw-crank-bolt'],
  },
  {
    ids: ['exhaust-sprocket'], name: 'Exhaust camshaft sprocket', group: 'timing', basis: 'general',
    what: 'Turns the exhaust camshaft.',
    how: 'It has twice as many teeth as the crank sprocket, so the camshaft turns at half speed.',
    links: ['timing-chain', 'exhaust-camshaft', 'exhaust-sprocket-bolt'], facts: ['cam-teeth'], work: ['torque-exhaust-sprocket'], sources: ['vw-chain'],
  },
  {
    ids: ['exhaust-sprocket-bolt'], name: 'Exhaust sprocket bolt', group: 'timing', basis: 'manual',
    what: 'Clamps the sprocket to the exhaust camshaft.',
    how: 'The clamping force alone holds the timing. VW asks for a new bolt.',
    links: ['exhaust-sprocket', 'exhaust-camshaft'], work: ['torque-exhaust-sprocket'], sources: ['vw-chain', 'sealey'],
  },
  {
    ids: ['cam-adjuster-housing'], name: 'Cam adjuster, housing', group: 'timing', basis: 'training',
    what: 'Outer part of the cam adjuster. The chain drives it.',
    how: 'The housing carries the chain teeth. Inside are chambers, and the vanes of the rotor divide each one in two. Oil pressure on one side of the vanes turns the camshaft ahead of its sprocket, oil on the other side turns it back.',
    links: ['cam-adjuster-rotor', 'timing-chain', 'cam-adjuster-valve', 'cam-adjuster-cover'], facts: ['adjuster-range-cam', 'adjuster-range-crank'], faults: ['adjuster'], work: ['torque-cam-adjuster'], sources: ['ssp296', 'vw-chain'],
  },
  {
    ids: ['cam-adjuster-cover'], name: 'Cam adjuster, cover', group: 'timing', basis: 'general',
    what: 'Closes the oil chambers of the cam adjuster.',
    how: 'The vanes run with a very small gap against the cover. This keeps the oil pressure on each side of the vanes apart.',
    links: ['cam-adjuster-housing', 'cam-adjuster-rotor'], faults: ['adjuster'], sources: ['vw-chain'],
  },
  {
    ids: ['cam-adjuster-rotor'], name: 'Cam adjuster, rotor', group: 'timing', basis: 'training',
    what: 'Inner part of the cam adjuster. It is bolted to the inlet camshaft.',
    how: 'Oil pushes on its vanes and turns it inside the housing, and the camshaft turns with it. From the basic position it can only move forwards, which opens and closes the inlet valves earlier. This improves torque and keeps some exhaust gas in the cylinder.',
    links: ['inlet-camshaft', 'cam-adjuster-housing', 'cam-adjuster-bolt'], facts: ['adjuster-range-cam', 'adjuster-range-crank'], faults: ['adjuster'], work: ['torque-cam-adjuster'], sources: ['ssp296', 'vw-chain'],
  },
  {
    ids: ['cam-adjuster-bolt'], name: 'Cam adjuster bolt', group: 'timing', basis: 'manual',
    what: 'Clamps the cam adjuster to the inlet camshaft.',
    how: 'The bolt has a left-hand thread. It opens clockwise. Turning it the usual way tightens it and can break it.',
    links: ['cam-adjuster-rotor', 'inlet-camshaft'], work: ['torque-cam-adjuster'], sources: ['vw-chain', 'ssp296', 'sealey'],
  },
  {
    ids: ['cam-adjuster-valve'], name: 'Camshaft control valve', code: 'N205', group: 'timing', basis: 'training',
    what: 'Sends oil to one side of the cam adjuster or the other.',
    how: 'A slide inside the valve opens one of two oil channels. One moves the camshaft forwards, the other back. In the middle position the camshaft is held where it is. If the valve fails, the timing stays fixed.',
    links: ['cam-adjuster-valve-coil', 'cam-adjuster-housing', 'camshaft-housing'], faults: ['adjuster'], sources: ['ssp296', 'vw-head-overview'],
  },
  {
    ids: ['cam-adjuster-valve-coil'], name: 'Coil of the camshaft control valve', code: 'N205', group: 'timing', basis: 'general',
    what: 'Moves the slide of the control valve.',
    how: 'Current from the engine control unit makes a magnetic field that pulls the slide against a spring. The control unit switches the current fast, so the slide can stop anywhere.',
    links: ['cam-adjuster-valve'], sources: ['ssp296'],
  },
  {
    ids: ['chain-tensioner'], name: 'Chain tensioner', group: 'timing', basis: 'general',
    what: 'Keeps the slack side of the timing chain tight.',
    how: 'A piston in the body pushes against the tensioning rail. Oil pressure and a spring move it out as the chain gets longer.',
    links: ['chain-tensioner-piston', 'tensioning-rail', 'timing-chain'], faults: ['chain'], work: [], sources: ['vw-chain', 'vw-block'],
  },
  {
    ids: ['chain-tensioner-piston'], name: 'Chain tensioner piston', group: 'timing', basis: 'general',
    what: 'Presses on the tensioning rail.',
    how: 'The piston slides out of the tensioner body. Oil behind it damps the swinging of the chain.',
    links: ['chain-tensioner', 'tensioning-rail'], sources: ['vw-chain'],
  },
  {
    ids: ['chain-tensioner-bolts'], name: 'Chain tensioner bolts', group: 'timing', basis: 'general',
    what: 'Hold the chain tensioner on the block.', how: 'Two bolts pass through the tensioner body into the front of the block.',
    links: ['chain-tensioner', 'cylinder-block'], sources: ['vw-block'],
  },
  {
    ids: ['tensioning-rail'], name: 'Tensioning rail', group: 'timing', basis: 'general',
    what: 'A curved plastic rail that presses on the chain.',
    how: 'It pivots on a pin at one end. The tensioner pushes the other end, so the whole curve lies against the chain.',
    links: ['chain-tensioner', 'timing-chain', 'rail-pins'], sources: ['vw-block'],
  },
  {
    ids: ['guide-rail'], name: 'Guide rail', group: 'timing', basis: 'general',
    what: 'Guides the pulling side of the chain.', how: 'The rail is fixed. It stops the chain from swinging where it is under load.',
    links: ['timing-chain', 'rail-pins'], sources: ['vw-block'],
  },
  {
    ids: ['rail-pins'], name: 'Rail pins', group: 'timing', basis: 'general',
    what: 'Hold the two chain rails.', how: 'The guide rail sits on two pins. The tensioning rail swings on the third.',
    links: ['guide-rail', 'tensioning-rail'], sources: ['vw-block'],
  },
  {
    ids: ['timing-cover'], name: 'Timing cover with oil filter housing', group: 'timing', basis: 'training',
    what: 'Covers the chain drive. The housing for the oil filter is part of it.',
    how: 'Oil comes from the block into this cover under pressure, runs through the filter and goes back to the engine. A bonded rubber gasket seals it against block and head. Towards the sump it is sealed with sealant.',
    links: ['oil-filter', 'timing-cover-gasket', 'timing-chain', 'crank-seal', 'cylinder-block'], facts: ['oil-pressure'], sources: ['ssp296', 'vw-block'],
  },
  {
    ids: ['timing-cover-gasket'], name: 'Timing cover gasket', group: 'timing', basis: 'training',
    what: 'Seals the timing cover against block and head.',
    how: 'The rubber is bonded to a carrier. It must hold back oil under pressure where the oil passes from the block into the cover.',
    links: ['timing-cover', 'cylinder-block', 'cylinder-head'], facts: ['oil-pressure'], sources: ['ssp296'],
  },
  {
    ids: ['timing-cover-bolts'], name: 'Timing cover bolts', group: 'timing', basis: 'general',
    what: 'Hold the timing cover on block, head and camshaft housing.', how: 'They sit around the edge and press the gasket evenly.',
    links: ['timing-cover', 'timing-cover-gasket'], sources: ['vw-block'],
  },
  {
    ids: ['crank-pulley'], name: 'Crankshaft pulley', group: 'timing', basis: 'manual',
    what: 'Drives the belt for alternator and coolant pump.',
    how: 'It is clamped to the crankshaft by one central bolt. Pulley, bush and sprocket hold each other by friction, so their faces must be clean and free of oil.',
    links: ['belt', 'crank-pulley-bolt', 'crank-pulley-bush'], work: ['torque-crank-bolt-solid', 'torque-crank-bolt-drilled'], sources: ['vw-crank-bolt', 'vw-oil-parts'],
  },
  {
    ids: ['crank-pulley-bolt'], name: 'Crankshaft pulley bolt', group: 'timing', basis: 'manual',
    what: 'Clamps pulley, bush and sprocket to the crankshaft.',
    how: 'There are two types with very different tightening values. Look at the bolt head: one is solid, the other has a drilling in it. Use the value for the bolt you have. The timing depends on this bolt alone, so VW asks for a new one each time.',
    links: ['crank-pulley', 'crank-pulley-bush', 'crank-sprocket'], work: ['torque-crank-bolt-solid', 'torque-crank-bolt-drilled'], sources: ['vw-crank-bolt', 'sealey'],
  },
  {
    ids: ['crank-pulley-bush'], name: 'Bearing bush behind the pulley', group: 'timing', basis: 'manual',
    what: 'A steel sleeve between pulley and sprocket.',
    how: 'The seal of the timing cover runs on its smooth outside. Its end faces pass the clamping force on and must be free of oil and grease.',
    links: ['crank-seal', 'crank-pulley', 'crank-sprocket'], sources: overview.oil,
  },
  {
    ids: ['crank-seal'], name: 'Crankshaft seal, pulley end', group: 'timing', basis: 'general',
    what: 'Keeps the oil inside where the shaft leaves the timing cover.',
    how: 'A rubber lip with a small spring lies on the turning bush. A thin film of oil stays under the lip and stops it from running dry.',
    links: ['timing-cover', 'crank-pulley-bush'], sources: overview.oil,
  },

  // ------------------------------------------------------------ lubrication
  {
    ids: ['oil-pump-housing'], name: 'Oil pump housing', group: 'oil', basis: 'training',
    what: 'Holds the pump that sends oil through the engine.',
    how: 'The pump hangs under the block and is driven by its own chain. It controls its output by itself: it delivers only as much oil as the engine needs to keep {oil-pressure}. This takes up to {oil-pump-saving} less power than a pump that always runs at full output.',
    links: ['oil-pump-inner-rotor', 'oil-pump-outer-rotor', 'oil-pump-control-ring', 'oil-pump-chain', 'oil-pump-pickup'], facts: ['oil-pressure', 'oil-pump-saving'], work: ['oil-pressure-min'], sources: ['ssp296', 'vw-oil-parts'],
  },
  {
    ids: ['oil-pump-cover'], name: 'Oil pump cover', group: 'oil', basis: 'general',
    what: 'Closes the pump on one side.', how: 'The rotors run with a very small gap against the cover, so little oil leaks back.',
    links: ['oil-pump-housing', 'oil-pump-inner-rotor'], sources: ['ssp296'],
  },
  {
    ids: ['oil-pump-bolts'], name: 'Oil pump bolts', group: 'oil', basis: 'general',
    what: 'Hold the pump under the block and the cover on the pump.', how: 'The long ones carry the pump, the short ones close it.',
    links: ['oil-pump-housing', 'oil-pump-cover'], sources: overview.oil,
  },
  {
    ids: ['oil-pump-pickup'], name: 'Oil pickup', group: 'oil', basis: 'general',
    what: 'Draws oil from the bottom of the sump.', how: 'A screen at its mouth keeps large particles away from the pump. The mouth sits close to the floor, so it stays in oil when the car corners or brakes.',
    links: ['sump', 'oil-pump-housing'], sources: ['ssp296'],
  },
  {
    ids: ['oil-pump-inner-rotor'], name: 'Oil pump, inner rotor', group: 'oil', basis: 'training',
    what: 'The driven rotor of the oil pump.',
    how: 'It sits on the drive shaft and turns the outer rotor with its lobes. The two turn around different centres. On one side the space between them grows and draws oil in. On the other side it shrinks and pushes the oil out.',
    links: ['oil-pump-outer-rotor', 'oil-pump-sprocket', 'oil-pump-housing'], sources: ['ssp296'],
  },
  {
    ids: ['oil-pump-outer-rotor'], name: 'Oil pump, outer rotor', group: 'oil', basis: 'training',
    what: 'The outer ring of lobes around the inner rotor.',
    how: 'It has one lobe more than the inner rotor, so it turns a little slower. The control ring around it can shift its centre. That changes how much the spaces grow and shrink, and with it the amount of oil.',
    links: ['oil-pump-inner-rotor', 'oil-pump-control-ring'], sources: ['ssp296'],
  },
  {
    ids: ['oil-pump-control-ring'], name: 'Oil pump, control ring', group: 'oil', basis: 'training',
    what: 'Sets how much oil the pump delivers.',
    how: 'Below {oil-pressure} the spring holds the ring where the pump delivers most. When the pressure rises above that, the oil pushes the ring against the spring. The outer rotor moves with it, the spaces between the rotors get smaller, and less oil flows.',
    links: ['oil-pump-control-spring', 'oil-pump-outer-rotor'], facts: ['oil-pressure'], sources: ['ssp296'],
  },
  {
    ids: ['oil-pump-control-spring'], name: 'Oil pump, control spring', group: 'oil', basis: 'training',
    what: 'Pushes the control ring against the oil pressure.', how: 'The strength of this spring decides the pressure at which the pump begins to deliver less.',
    links: ['oil-pump-control-ring'], facts: ['oil-pressure'], sources: ['ssp296'],
  },
  {
    ids: ['oil-pump-sprocket'], name: 'Oil pump sprocket', group: 'oil', basis: 'manual',
    what: 'Turns the shaft of the oil pump.', how: 'The chain from the crankshaft drives it. One bolt holds it on the shaft.',
    links: ['oil-pump-chain', 'oil-pump-sprocket-bolt', 'oil-pump-inner-rotor'], facts: ['pump-teeth'], work: ['torque-oil-pump-sprocket'], sources: ['vw-chain'],
  },
  {
    ids: ['oil-pump-sprocket-bolt'], name: 'Oil pump sprocket bolt', group: 'oil', basis: 'manual',
    what: 'Clamps the sprocket to the pump shaft.', how: 'VW asks for a new bolt and for a holding tool on the sprocket.',
    links: ['oil-pump-sprocket'], work: ['torque-oil-pump-sprocket'], sources: ['vw-chain'],
  },
  {
    ids: ['oil-pump-chain'], name: 'Oil pump chain', group: 'oil', basis: 'training',
    what: 'Drives the oil pump from the crankshaft.', how: 'It is a second, short chain behind the timing chain. It needs no maintenance.',
    links: ['crank-sprocket', 'oil-pump-sprocket', 'oil-pump-chain-tensioner'], facts: ['pump-chain-links'], sources: ['ssp296', 'vw-chain'],
  },
  {
    ids: ['oil-pump-chain-tensioner'], name: 'Oil pump chain tensioner', group: 'oil', basis: 'training',
    what: 'Keeps the oil pump chain tight.', how: 'A steel spring turns the arm against the chain. It uses no oil pressure.',
    links: ['oil-pump-tensioner-spring', 'oil-pump-chain'], sources: ['ssp296'],
  },
  {
    ids: ['oil-pump-tensioner-spring'], name: 'Spring of the oil pump tensioner', group: 'oil', basis: 'training',
    what: 'Presses the tensioner arm against the chain.', how: 'One end rests on the block, the other on the arm.',
    links: ['oil-pump-chain-tensioner'], sources: ['ssp296'],
  },
  {
    ids: ['oil-filter'], name: 'Oil filter', group: 'oil', basis: 'manual',
    what: 'Catches dirt before the oil reaches the bearings.',
    how: 'Oil flows from the outside through folded paper to the middle. If the paper is blocked, a valve in the cap opens at {filter-bypass-pressure}, so the engine still gets oil.',
    links: ['oil-filter-cap', 'timing-cover'], facts: ['filter-bypass-pressure'], work: ['oil-capacity', 'oil-grade', 'torque-filter-cap'], sources: overview.oil,
  },
  {
    ids: ['oil-filter-cap'], name: 'Oil filter cap', group: 'oil', basis: 'manual',
    what: 'Closes the filter housing. The filter can be changed from above.', how: 'The cap holds the bypass valve and a non-return valve. The non-return valve keeps the filter full when the engine stands.',
    links: ['oil-filter', 'timing-cover'], facts: ['filter-bypass-pressure'], work: ['torque-filter-cap'], sources: overview.oil,
  },
  {
    ids: ['oil-filler-cap'], name: 'Oil filler cap', group: 'oil', basis: 'manual',
    what: 'Closes the opening where new oil is poured in.', how: 'A seal under the cap keeps oil and air apart. VW asks for a new seal if it is damaged.',
    links: ['timing-cover'], work: ['oil-capacity', 'oil-grade'], sources: overview.oil,
  },
  {
    ids: ['oil-cooler'], name: 'Oil cooler', group: 'oil', basis: 'training',
    what: 'Passes heat from the oil to the coolant.',
    how: 'Oil and coolant flow past each other between thin plates. This engine runs faster than the smaller version, so its oil gets hotter. The cam adjuster needs oil that does not get too thin, so VW fitted the cooler to the larger engine only.',
    links: ['oil-cooler-pipes', 'cylinder-block', 'cam-adjuster-housing'], sources: ['ssp296', 'vw-oil-parts'],
  },
  {
    ids: ['oil-cooler-pipes'], name: 'Oil cooler coolant pipes', group: 'oil', basis: 'manual',
    what: 'Bring coolant to the oil cooler and back.', how: 'Two metal pipes run from the coolant hoses at the flywheel end to the cooler on the side of the block.',
    links: ['oil-cooler', 'coolant-hoses'], sources: overview.oil,
  },

  // ------------------------------------------------------------ cooling
  {
    ids: ['coolant-pump'], name: 'Coolant pump', group: 'cooling', basis: 'manual',
    what: 'Moves the coolant through the engine.',
    how: 'The belt turns the pump. Its impeller throws the coolant outwards and into the block. The housing sits in the block itself, so a leaking pump is changed as one piece.',
    links: ['coolant-pump-impeller', 'coolant-pump-pulley', 'coolant-pipe', 'cylinder-block'], work: ['torque-coolant-pump', 'coolant-capacity'], sources: ['vw-coolant-pump', 'vw-cooling-parts'],
  },
  {
    ids: ['coolant-pump-impeller'], name: 'Coolant pump impeller', group: 'cooling', basis: 'general',
    what: 'The wheel that moves the coolant.', how: 'Coolant enters at the middle. The turning vanes throw it outwards, which builds up pressure.',
    links: ['coolant-pump', 'coolant-pump-pulley'], sources: ['vw-coolant-pump'],
  },
  {
    ids: ['coolant-pump-pulley'], name: 'Coolant pump pulley', group: 'cooling', basis: 'manual',
    what: 'Takes the drive from the belt.', how: 'Three bolts hold it on the pump shaft.',
    links: ['belt', 'coolant-pump', 'coolant-pump-pulley-bolts'], work: ['torque-coolant-pulley'], sources: ['vw-coolant-pump'],
  },
  {
    ids: ['coolant-pump-pulley-bolts'], name: 'Coolant pump pulley bolts', group: 'cooling', basis: 'manual',
    what: 'Hold the pulley on the pump.', how: 'VW loosens them with a holding tool while the pulley is kept from turning.',
    links: ['coolant-pump-pulley'], work: ['torque-coolant-pulley'], sources: ['vw-coolant-pump'],
  },
  {
    ids: ['coolant-pump-bolts'], name: 'Coolant pump bolts', group: 'cooling', basis: 'manual',
    what: 'Hold the pump in the block.', how: 'They press the seal of the pump against the block.',
    links: ['coolant-pump', 'cylinder-block'], work: ['torque-coolant-pump'], sources: ['vw-coolant-pump'],
  },
  {
    ids: ['coolant-distribution-housing'], name: 'Coolant distribution housing', group: 'cooling', basis: 'training',
    what: 'Collects the coolant from block and head and sends it to the radiator, the heater or back to the pump.',
    how: 'The engine has two cooling circuits. About a third of the coolant goes around the cylinders and two thirds through the head. Each circuit has its own thermostat in this housing. So the block can run hotter, which saves friction, while the head stays cooler, which helps against knocking.',
    links: ['thermostat-1', 'thermostat-2', 'sensor-g62', 'coolant-pipe', 'cylinder-head'], facts: ['thermostat-1-opens', 'thermostat-2-opens'], faults: ['thermostat'], sources: ['ssp296', 'vw-cooling-parts'],
  },
  {
    ids: ['coolant-distribution-bolts'], name: 'Distribution housing bolts', group: 'cooling', basis: 'general',
    what: 'Hold the distribution housing on the head.', how: 'They press its seal against the end of head and block.',
    links: ['coolant-distribution-housing', 'cylinder-head'], sources: overview.cooling,
  },
  {
    ids: ['thermostat-covers'], name: 'Thermostat covers', group: 'cooling', basis: 'manual',
    what: 'Close the distribution housing and hold the thermostats.', how: 'The hoses to the radiator and the heater are pushed onto their necks.',
    links: ['thermostat-1', 'thermostat-2', 'coolant-hoses'], sources: overview.cooling,
  },
  {
    ids: ['thermostat-1'], name: 'Thermostat one, cylinder head', group: 'cooling', basis: 'training',
    what: 'Opens the way from the head to the radiator when the coolant is warm.',
    how: 'Wax inside melts and grows when it gets warm, and pushes the valve open at {thermostat-1-opens}. Before that, the coolant goes round inside the engine and the heater, so the engine warms up fast.',
    links: ['coolant-distribution-housing', 'thermostat-1-spring', 'thermostat-2'], facts: ['thermostat-1-opens', 'thermostat-1'], faults: ['thermostat'], work: ['thermostat-1'], sources: ['ssp296', 'vw-cooling-parts'],
  },
  {
    ids: ['thermostat-2'], name: 'Thermostat two, cylinder block', group: 'cooling', basis: 'training',
    what: 'Opens the way out of the block when the coolant there is hot.',
    how: 'It opens later than the other one, at {thermostat-2-opens}. Until then the coolant stands still around the cylinders, so they get warm quickly and the oil on their walls gets thin.',
    links: ['coolant-distribution-housing', 'thermostat-2-spring', 'thermostat-1'], facts: ['thermostat-2-opens', 'thermostat-2'], faults: ['thermostat'], work: ['thermostat-2'], sources: ['ssp296', 'vw-cooling-parts'],
  },
  {
    ids: ['thermostat-1-spring', 'thermostat-2-spring'], name: 'Thermostat spring, @', group: 'cooling', basis: 'general',
    what: 'Closes the thermostat again when it cools down.', how: 'The wax pushes the valve open against this spring.',
    links: ['@', 'coolant-distribution-housing'], sources: overview.cooling,
  },
  {
    ids: ['coolant-pipe'], name: 'Coolant pipe', group: 'cooling', basis: 'manual',
    what: 'Brings coolant back to the pump along the side of the block.', how: 'It connects the distribution housing at the flywheel end with the pump at the pulley end.',
    links: ['coolant-pump', 'coolant-distribution-housing'], sources: overview.cooling,
  },
  {
    ids: ['coolant-hoses'], name: 'Coolant hoses', group: 'cooling', basis: 'manual',
    what: 'Connect the coolant parts at the flywheel end.',
    how: 'They feed the recirculation valve, which must be cooled because exhaust gas runs through it, and the oil cooler. The hoses to the radiator, the heater and the expansion tank belong to the car and are not in this model.',
    links: ['egr-valve-n18', 'oil-cooler-pipes', 'coolant-distribution-housing'], work: ['coolant-capacity'], sources: ['vw-hoses', 'ssp296'],
  },

  // ------------------------------------------------------------ intake
  {
    ids: ['engine-cover'], name: 'Engine cover with air filter', group: 'intake', basis: 'training',
    what: 'The large black cover is also the air filter housing.',
    how: 'Air enters the cover, passes the filter and goes to the throttle. The cover damps the intake noise and holds a sensor for the air temperature. This is the top part. On this model it carries no badge.',
    links: ['engine-cover-base', 'air-filter', 'hot-air-regulator', 'sensor-g299', 'throttle-unit-j338'], sources: ['ssp296', 'vw-air-filter'],
  },
  {
    ids: ['engine-cover-base'], name: 'Air filter housing, lower part', group: 'intake', basis: 'manual',
    what: 'The lower half of the engine cover. It leads the clean air to the throttle.', how: 'It sits on rubber mounts on the camshaft housing. The gas from the crankcase joins the intake air here.',
    links: ['engine-cover', 'throttle-unit-j338', 'engine-cover-mounts'], sources: ['vw-air-filter', 'ssp296'],
  },
  {
    ids: ['engine-cover-mounts'], name: 'Rubber mounts of the cover', group: 'intake', basis: 'manual',
    what: 'Carry the engine cover and keep vibration away from it.', how: 'The cover is pushed onto them. There is nothing to unscrew here.',
    links: ['engine-cover-base', 'camshaft-housing'], sources: ['vw-air-filter'],
  },
  {
    ids: ['air-filter'], name: 'Air filter', group: 'intake', basis: 'general',
    what: 'Keeps dust out of the engine.', how: 'Folded paper gives a large surface in a small space. Dust stays on the outside, clean air goes on to the throttle.',
    links: ['engine-cover', 'engine-cover-base'], sources: ['vw-air-filter'],
  },
  {
    ids: ['hot-air-regulator'], name: 'Hot air regulator', group: 'intake', basis: 'training',
    what: 'Mixes warm air into the cold intake air.', how: 'A thermostat moves a flap between two openings. One takes cold air from the front, the other takes air that was warmed at the exhaust manifold.',
    links: ['engine-cover', 'exhaust-manifold'], sources: ['ssp296', 'vw-preheat'],
  },
  {
    ids: ['throttle-unit-j338'], name: 'Throttle unit', code: 'J338', group: 'intake', basis: 'training',
    what: 'Controls how much air the engine gets.',
    how: 'There is no cable to the pedal. A motor in the unit turns the plate, and two sensors report its position. The engine control unit decides how far it opens.',
    links: ['throttle-plate', 'intake-manifold-upper', 'engine-cover-base'], faults: ['throttle'], work: [], notes: [{ text: 'After a new unit is fitted, the learned values must be erased and the control unit adapted with the diagnostic tester.', sources: ['vw-intake-blf'] }], sources: ['ssp296', 'vw-intake-blf'],
  },
  {
    ids: ['throttle-plate'], name: 'Throttle plate', group: 'intake', basis: 'general',
    what: 'The round plate that opens and closes the air passage.', how: 'It turns on a shaft through its middle, so the air pushes equally on both halves.',
    links: ['throttle-unit-j338'], faults: ['throttle'], sources: ['vw-intake-blf'],
  },
  {
    ids: ['throttle-bolts'], name: 'Throttle unit bolts', group: 'intake', basis: 'general',
    what: 'Hold the throttle unit on the manifold.', how: 'Four bolts press it against a seal in the manifold.',
    links: ['throttle-unit-j338', 'intake-manifold-upper'], sources: overview.intake,
  },
  {
    ids: ['intake-manifold-upper'], name: 'Intake manifold, upper part', group: 'intake', basis: 'training',
    what: 'Shares the air among the four cylinders.',
    how: 'It is made of plastic. This saves weight, and the smooth walls slow the air less. It also holds a vacuum store, so the intake flaps can move when the engine makes little vacuum.',
    links: ['throttle-unit-j338', 'intake-manifold-lower', 'sensor-g71-g42', 'flap-valve-n316', 'egr-pipe'], sources: ['ssp296', 'vw-intake-blf'],
  },
  {
    ids: ['intake-manifold-screws'], name: 'Screws of the upper manifold', group: 'intake', basis: 'general',
    what: 'Join the plastic and the metal part of the manifold.', how: 'They press a seal between the two parts.',
    links: ['intake-manifold-upper', 'intake-manifold-lower'], sources: overview.intake,
  },
  {
    ids: ['intake-manifold-lower'], name: 'Intake manifold, lower part', group: 'intake', basis: 'manual',
    what: 'Leads the air into the head. It holds the flaps and the fuel rail.',
    how: 'Each channel is split into an upper and a lower half. The flaps can close one half. VW warns that the flaps are easily damaged when this part is fitted.',
    links: ['intake-flaps', 'fuel-rail', 'injector-1', 'cylinder-head', 'intake-manifold-upper'], faults: ['carbon'], sources: ['vw-intake-blf', 'vw-fuel-rail'],
  },
  {
    ids: ['intake-manifold-bolts'], name: 'Intake manifold bolts', group: 'intake', basis: 'general',
    what: 'Hold the lower manifold on the head.', how: 'They press the manifold seal against the inlet ports.',
    links: ['intake-manifold-lower', 'cylinder-head'], sources: overview.intake,
  },
  {
    ids: ['intake-flaps'], name: 'Intake manifold flaps', group: 'intake', basis: 'training',
    what: 'Close part of each intake channel to make the air tumble.',
    how: 'With the flaps closed, all the air goes through the upper half of the channel. It moves faster and rolls in the cylinder. With the flaps open, more air gets in. All four sit on one shaft.',
    links: ['flap-vacuum-unit', 'sensor-g336', 'intake-manifold-lower'], sources: ['ssp296', 'vw-intake-blf'],
  },
  {
    ids: ['flap-vacuum-unit'], name: 'Vacuum unit of the flaps', group: 'intake', basis: 'training',
    what: 'Turns the shaft of the intake flaps.', how: 'Vacuum pulls on a rubber membrane, and the membrane pulls a rod. Without vacuum a spring moves it back.',
    links: ['intake-flaps', 'flap-valve-n316'], sources: ['ssp296', 'vw-intake-blf'],
  },
  {
    ids: ['flap-valve-n316'], name: 'Intake flap valve', code: 'N316', group: 'intake', basis: 'training',
    what: 'Switches the vacuum for the intake flaps on and off.', how: 'The engine control unit opens this electric valve. Then the vacuum reaches the vacuum unit.',
    links: ['flap-vacuum-unit', 'intake-manifold-upper'], sources: ['ssp296', 'vw-intake-blf'],
  },

  // ------------------------------------------------------------ fuel
  {
    ids: ['fuel-pump'], name: 'High-pressure fuel pump', group: 'fuel', basis: 'training',
    what: 'Raises the fuel pressure so that fuel can be sprayed straight into the cylinders.',
    how: 'The double cam on the inlet camshaft pushes a plunger up twice in every turn. On the way down, fuel flows in from the tank side. On the way up it is pressed into the fuel rail. The pump delivers only what the engine needs.',
    links: ['fuel-pump-plunger', 'fuel-pump-valve-n276', 'inlet-camshaft', 'fuel-line', 'fuel-rail'], facts: ['fuel-pressure-high', 'fuel-pressure-low', 'fuel-pressure-low-start'], work: ['torque-fuel-pump'], sources: ['ssp296', 'vw-pump-blf'],
  },
  {
    ids: ['fuel-pump-plunger'], name: 'Pump plunger', group: 'fuel', basis: 'training',
    what: 'Presses the fuel together.', how: 'It moves up and down in a close-fitting bore. A little fuel passes it, lubricates it and flows back to the tank.',
    links: ['fuel-pump', 'fuel-pump-spring', 'fuel-pump-tappet'], sources: ['ssp296'],
  },
  {
    ids: ['fuel-pump-spring'], name: 'Plunger spring', group: 'fuel', basis: 'training',
    what: 'Moves the plunger down again.', how: 'While the spring pushes the plunger down, the space above it grows and new fuel flows in.',
    links: ['fuel-pump-plunger', 'fuel-pump-tappet'], sources: ['ssp296'],
  },
  {
    ids: ['fuel-pump-tappet'], name: 'Pump tappet', group: 'fuel', basis: 'manual',
    what: 'Sits between the cam and the plunger.', how: 'The bucket slides in the camshaft housing. It takes the side force of the cam, so the plunger is only pushed straight up.',
    links: ['inlet-camshaft', 'fuel-pump-plunger'], facts: ['pump-follower'], sources: ['vw-pump-blf'],
  },
  {
    ids: ['fuel-pump-inlet-valve'], name: 'Pump inlet valve', group: 'fuel', basis: 'training',
    what: 'Lets fuel into the pump chamber and not back out.', how: 'It opens when the pressure in the chamber falls below the pressure of the supply. It closes as soon as the plunger begins to rise.',
    links: ['fuel-pump', 'fuel-pump-outlet-valve'], facts: ['fuel-pressure-low'], sources: ['ssp296'],
  },
  {
    ids: ['fuel-pump-outlet-valve'], name: 'Pump outlet valve', group: 'fuel', basis: 'training',
    what: 'Lets fuel out to the rail and not back in.', how: 'It opens when the pressure in the chamber is higher than in the rail.',
    links: ['fuel-pump', 'fuel-line'], facts: ['fuel-pressure-high'], sources: ['ssp296'],
  },
  {
    ids: ['fuel-pump-valve-n276'], name: 'Fuel pressure control valve', code: 'N276', group: 'fuel', basis: 'training',
    what: 'Decides how much fuel each stroke delivers.', how: 'When the right pressure is reached, the control unit opens this valve. The fuel in the chamber then flows back to the supply side, and the outlet valve closes.',
    links: ['fuel-pump', 'sensor-g247'], facts: ['fuel-pressure-high'], sources: ['ssp296'],
  },
  {
    ids: ['fuel-pump-screws'], name: 'Fuel pump bolts', group: 'fuel', basis: 'manual',
    what: 'Hold the pump on the camshaft housing.', how: 'The pump is pressed down against its spring. The three bolts must be tightened evenly, so that it does not tilt.',
    links: ['fuel-pump', 'camshaft-housing'], work: ['torque-fuel-pump'], sources: ['vw-pump-blf'],
  },
  {
    ids: ['fuel-line'], name: 'High-pressure fuel line', group: 'fuel', basis: 'manual',
    what: 'A steel pipe from the pump to the rail.', how: 'It carries the full fuel pressure. Release the pressure the way VW describes before you open it. The thread on the other side must be held with a second spanner.',
    links: ['fuel-pump', 'fuel-rail'], facts: ['fuel-pressure-high'], work: ['torque-fuel-line'], sources: ['vw-pump-blf', 'vw-intake-blf'],
  },
  {
    ids: ['fuel-rail'], name: 'Fuel rail', group: 'fuel', basis: 'training',
    what: 'Stores fuel under pressure and feeds the four injectors.', how: 'The rail holds enough fuel to keep the pressure steady while the pump delivers in pulses and the injectors take it out.',
    links: ['injector-1', 'fuel-line', 'sensor-g247', 'fuel-relief-valve', 'intake-manifold-lower'], facts: ['fuel-pressure-high'], sources: ['ssp296', 'vw-fuel-rail'],
  },
  {
    ids: ['fuel-relief-valve'], name: 'Pressure limiting valve', group: 'fuel', basis: 'training',
    what: 'Protects the high-pressure side.', how: 'It opens at {fuel-relief-pressure} and lets fuel flow back. In normal running it stays closed.',
    links: ['fuel-rail'], facts: ['fuel-relief-pressure'], notes: [{ text: 'A valve that was taken out must be replaced with a new one.', sources: ['vw-fuel-rail'] }], sources: ['ssp296', 'vw-fuel-rail'],
  },
  {
    ids: ['injector-#'], name: 'Injector #', code: 'N30 to N33', group: 'fuel', basis: 'training',
    what: 'Sprays fuel straight into the cylinder.',
    how: 'A magnet lifts the needle and the pressure in the rail drives the fuel out as a fine mist. The longer the needle is open, the more fuel gets in. At full throttle and low speed the fuel can be split into two parts. The seal at the tip is exposed to combustion and is renewed when the injector is taken out.',
    links: ['fuel-rail', 'cylinder-head', 'piston-#', 'spark-plug-#'], facts: ['fuel-pressure-high', 'combustion-blf'], faults: ['cold'], sources: ['ssp296', 'vw-fuel-rail'],
  },

  // ------------------------------------------------------------ exhaust
  {
    ids: ['exhaust-manifold'], name: 'Exhaust manifold', group: 'exhaust', basis: 'general',
    what: 'Collects the exhaust gas of the four cylinders.', how: 'Four pipes join into one. The manifold gets very hot, and a plate around it warms the intake air in cold weather.',
    links: ['cylinder-head', 'catalyst', 'exhaust-manifold-nuts', 'hot-air-regulator'], sources: overview.exhaust,
  },
  {
    ids: ['exhaust-manifold-nuts'], name: 'Exhaust manifold nuts', group: 'exhaust', basis: 'manual',
    what: 'Hold the exhaust manifold on the head.', how: 'The manifold grows and shrinks with the heat, and the nuts must keep it tight. VW asks for new nuts.',
    links: ['exhaust-manifold', 'cylinder-head'], sources: overview.exhaust,
  },
  {
    ids: ['catalyst'], name: 'Starter catalyst', group: 'exhaust', basis: 'manual',
    what: 'Cleans the exhaust gas close to the engine, where it gets hot quickly.',
    how: 'The gas flows through thousands of fine channels. Their coating turns carbon monoxide, unburned fuel and nitrogen oxides into less harmful gases. The car has a second catalyst under the floor, which is not in this model.',
    links: ['catalyst-core', 'lambda-probe-g39', 'exhaust-manifold'], facts: ['emissions', 'exhaust-temp-sender-blf', 'nox-sender-blf'], sources: overview.exhaust,
  },
  {
    ids: ['catalyst-core'], name: 'Catalyst core', group: 'exhaust', basis: 'general',
    what: 'The body with the fine channels inside the catalyst.', how: 'The many thin walls give a very large surface in a small space. The precious metals on them start the reactions but are not used up.',
    links: ['catalyst'], sources: overview.exhaust,
  },
  {
    ids: ['catalyst-bolts'], name: 'Catalyst bolts', group: 'exhaust', basis: 'manual',
    what: 'Join the catalyst to the exhaust manifold.', how: 'They press a gasket between the two flanges. VW asks for new ones.',
    links: ['catalyst', 'exhaust-manifold'], sources: overview.exhaust,
  },
  {
    ids: ['egr-valve-n18'], name: 'Exhaust gas recirculation valve', code: 'N18', group: 'exhaust', basis: 'training',
    what: 'Leads some exhaust gas back into the intake.',
    how: 'The gas comes from the fourth cylinder through the head. Mixed into the fresh air, it makes the combustion cooler, and less nitrogen oxide forms. The valve sits close to the hot gas, so coolant flows through its housing.',
    links: ['egr-valve-plunger', 'egr-sensor-g212', 'egr-pipe', 'coolant-hoses', 'cylinder-head'], faults: ['egr'], notes: [{ text: 'After a new valve is fitted, the learned values must be erased and the control unit adapted with the diagnostic tester.', sources: ['vw-egr'] }], sources: ['ssp296', 'vw-egr'],
  },
  {
    ids: ['egr-valve-plunger'], name: 'Recirculation valve, plunger', group: 'exhaust', basis: 'general',
    what: 'Opens and closes the way for the exhaust gas.', how: 'An electric motor or magnet lifts the plate from its seat. Carbon on the plate stops it from closing fully.',
    links: ['egr-valve-n18', 'egr-sensor-g212'], faults: ['egr'], sources: overview.egr,
  },
  {
    ids: ['egr-sensor-g212'], name: 'Recirculation valve position sensor', code: 'G212', group: 'exhaust', basis: 'training',
    what: 'Reports how far the recirculation valve is open.', how: 'It is built onto the valve. The control unit compares the real position with the wanted one.',
    links: ['egr-valve-n18'], sources: ['ssp296', 'vw-egr'],
  },
  {
    ids: ['egr-pipe'], name: 'Recirculation pipe', group: 'exhaust', basis: 'manual',
    what: 'Carries the exhaust gas from the valve to the intake manifold.', how: 'The pipe must be fitted without tension. VW tightens the bolts by hand first and with the wrench only when everything sits right.',
    links: ['egr-valve-n18', 'intake-manifold-upper'], faults: ['egr'], sources: overview.egr,
  },

  // ------------------------------------------------------------ ignition
  {
    ids: ['spark-plug-#'], name: 'Spark plug #', group: 'ignition', basis: 'general',
    what: 'Lights the mixture of air and fuel.', how: 'High voltage from the coil jumps across the gap at the tip. The spark starts a flame that spreads through the chamber. The thread and the seat carry the heat away into the head.',
    links: ['ignition-coil-#', 'spark-plug-insulator-#', 'cylinder-head', 'piston-#'], faults: ['cold'], work: ['torque-spark-plug', 'plug-gap', 'plug-part-number', 'plug-interval'], sources: ['vw-spark', 'vw-ignition'],
  },
  {
    ids: ['spark-plug-insulator-#'], name: 'Spark plug insulator #', group: 'ignition', basis: 'general',
    what: 'Keeps the high voltage inside the plug.', how: 'The white ceramic stands between the middle electrode and the steel body. A crack in it lets the spark jump to the wrong place.',
    links: ['spark-plug-#', 'ignition-coil-#'], work: ['plug-gap'], sources: ['vw-spark'],
  },
  {
    ids: ['ignition-coil-#'], name: 'Ignition coil #', code: 'N70, N127, N291, N292', group: 'ignition', basis: 'manual',
    what: 'Makes the high voltage for one spark plug.',
    how: 'Each cylinder has its own coil with its own power stage, right on top of the plug, so there are no ignition cables. The control unit switches a small current through the coil. When it is cut off, a very high voltage appears at the plug.',
    links: ['spark-plug-#', 'camshaft-housing'], faults: ['coils'], notes: [{ text: 'With new plugs, the rubber sleeve of the coil must be greased with VW’s paste, or it sticks to the plug.', sources: ['vw-ignition'] }], sources: ['vw-ignition', 'ssp296'],
  },

  // ------------------------------------------------------------ sensors
  {
    ids: ['sensor-g28'], name: 'Engine speed sender', code: 'G28', group: 'sensors', basis: 'manual',
    what: 'Measures how fast the crankshaft turns and where it stands.', how: 'It reads a wheel on the crankshaft beside the sealing flange. A gap in the pattern marks one exact position.',
    links: ['crank-seal-flange', 'crankshaft', 'sensor-g40'], work: ['torque-g28'], sources: ['vw-g28', 'vw-flywheel-end'],
  },
  {
    ids: ['sensor-g40'], name: 'Hall sender', code: 'G40', group: 'sensors', basis: 'training',
    what: 'Reports the position of the inlet camshaft.', how: 'The control unit needs it to know which cylinder is next, and to see how far the cam adjuster has turned the shaft.',
    links: ['inlet-camshaft', 'cam-adjuster-rotor', 'camshaft-housing'], sources: ['ssp296', 'vw-ignition'],
  },
  {
    ids: ['sensor-g61'], name: 'Knock sensor', code: 'G61', group: 'sensors', basis: 'manual',
    what: 'Listens for knocking in the cylinders.', how: 'It is bolted to the block and turns vibration into a voltage. When the engine knocks, the control unit moves the spark later. VW says the tightening value changes how well the sensor works.',
    links: ['cylinder-block'], work: ['torque-g61'], sources: ['vw-ignition'],
  },
  {
    ids: ['sensor-g62'], name: 'Coolant temperature sender', code: 'G62', group: 'sensors', basis: 'manual',
    what: 'Measures how warm the coolant is.', how: 'Its electrical resistance falls when it gets warm. The control unit uses it for the amount of fuel and for the cold start.',
    links: ['coolant-distribution-housing'], faults: ['cold'], sources: overview.cooling,
  },
  {
    ids: ['sensor-g71-g42'], name: 'Intake pressure and temperature sender', code: 'G71 with G42', group: 'sensors', basis: 'training',
    what: 'Measures pressure and temperature in the intake manifold.', how: 'From both values the control unit works out how much gas is in the manifold. It subtracts the fresh air, and what is left is recirculated exhaust gas.',
    links: ['intake-manifold-upper', 'egr-valve-n18'], sources: ['ssp296', 'vw-intake-blf'],
  },
  {
    ids: ['sensor-g247'], name: 'High fuel pressure sender', code: 'G247', group: 'sensors', basis: 'training',
    what: 'Measures the pressure in the fuel rail.', how: 'The control unit compares the signal with the wanted pressure and corrects it with the control valve on the pump. If the sender fails, the valve is driven with a fixed value.',
    links: ['fuel-rail', 'fuel-pump-valve-n276'], facts: ['fuel-pressure-high'], work: ['torque-g247'], sources: ['ssp296', 'vw-intake-blf'],
  },
  {
    ids: ['sensor-g299'], name: 'Intake air temperature sender two', code: 'G299', group: 'sensors', basis: 'training',
    what: 'Measures the temperature of the fresh air in the engine cover.', how: 'With the air temperature and the outside pressure, the control unit works out how dense the air is. This engine therefore needs no air mass meter.',
    links: ['engine-cover', 'throttle-unit-j338'], sources: ['ssp296', 'vw-air-filter'],
  },
  {
    ids: ['sensor-g410'], name: 'Low fuel pressure sender', code: 'G410', group: 'sensors', basis: 'training',
    what: 'Measures the fuel pressure before the high-pressure pump.', how: 'The control unit uses it to keep the supply at {fuel-pressure-low}, and at {fuel-pressure-low-start} for hot and cold starts. VW left it out on later cars, so yours may not have it.',
    links: ['fuel-pump'], facts: ['fuel-sender-low', 'fuel-pressure-low', 'fuel-pressure-low-start'], sources: ['ssp296', 'vw-intake-blf'],
  },
  {
    ids: ['sensor-g336'], name: 'Intake flap position sensor', code: 'G336', group: 'sensors', basis: 'training',
    what: 'Reports the position of the intake flaps.', how: 'It sits on the end of the flap shaft and turns with it.',
    links: ['intake-flaps', 'intake-manifold-lower'], notes: [{ text: 'After work on the lower manifold, the learned values must be erased and the sensor adapted with the diagnostic tester.', sources: ['vw-intake-blf'] }], sources: ['ssp296', 'vw-intake-blf'],
  },
  {
    ids: ['lambda-probe-g39'], name: 'Lambda probe', code: 'G39', group: 'sensors', basis: 'manual',
    what: 'Measures how much oxygen is left in the exhaust gas.', how: 'The control unit sees from it whether there was too much or too little fuel, and corrects the next injections. A heater brings the probe to its working temperature.',
    links: ['catalyst', 'exhaust-manifold'], work: ['torque-g39'], sources: overview.exhaust,
  },

  // ------------------------------------------------------------ ancillaries
  {
    ids: ['alternator'], name: 'Alternator', group: 'ancillaries', basis: 'general',
    what: 'Makes the electric power for the car.', how: 'A magnet turns inside fixed copper windings and makes an alternating current. A rectifier turns it into the direct current that the battery needs.',
    links: ['alternator-rotor', 'belt', 'alternator-bracket'], sources: overview.belt,
  },
  {
    ids: ['alternator-rotor'], name: 'Alternator rotor and pulley', group: 'ancillaries', basis: 'general',
    what: 'The turning part of the alternator.', how: 'The belt drives it. A small current makes it a magnet, and by changing this current the alternator controls its output.',
    links: ['alternator', 'belt'], sources: overview.belt,
  },
  {
    ids: ['alternator-bracket'], name: 'Alternator bracket', group: 'ancillaries', basis: 'general',
    what: 'Carries the alternator on the block.', how: 'The casting holds the alternator in line with the belt.',
    links: ['alternator', 'cylinder-block'], sources: overview.belt,
  },
  {
    ids: ['alternator-bolts'], name: 'Alternator and bracket bolts', group: 'ancillaries', basis: 'general',
    what: 'Hold the alternator and its bracket.', how: 'The long ones pass through the alternator, the others fix the bracket to the block.',
    links: ['alternator', 'alternator-bracket'], sources: overview.belt,
  },
  {
    ids: ['belt'], name: 'Ribbed belt', group: 'ancillaries', basis: 'manual',
    what: 'Drives the alternator and the coolant pump from the crankshaft.', how: 'Ribs on the inside grip the grooves of the pulleys. VW shows several ways to lay the belt. This model shows a car without air conditioning. If you use the belt again, mark its running direction first.',
    links: ['crank-pulley', 'alternator-rotor', 'coolant-pump-pulley', 'belt-tensioner'], sources: ['vw-belt-routing', 'vw-belt'],
  },
  {
    ids: ['belt-tensioner'], name: 'Belt tensioner', group: 'ancillaries', basis: 'general',
    what: 'Keeps the belt tight.', how: 'A spring inside turns the arm, and the roller at its end presses on the back of the belt.',
    links: ['belt-tensioner-roller', 'belt', 'belt-tensioner-bolt'], sources: overview.belt,
  },
  {
    ids: ['belt-tensioner-roller'], name: 'Tensioner roller', group: 'ancillaries', basis: 'general',
    what: 'Runs on the back of the belt.', how: 'It turns on a ball bearing. Because it touches the back of the belt, it turns the other way from the pulleys.',
    links: ['belt-tensioner', 'belt'], sources: overview.belt,
  },
  {
    ids: ['belt-tensioner-bolt'], name: 'Belt tensioner bolt', group: 'ancillaries', basis: 'general',
    what: 'Holds the belt tensioner.', how: 'The arm swings around it.',
    links: ['belt-tensioner'], sources: overview.belt,
  },
  // ------------------------------------------------------------ cables and dipstick
  { ids: ['wiring-front'], name: 'Cables along the front', group: 'ancillaries', sources: ['ssp296'], basis: 'general', what: 'Join the alternator to the car.', how: 'They lie in a ribbed tube that protects them from heat and rubbing. Their way in the model is estimated.', links: ['alternator'] },
  { ids: ['dipstick'], name: 'Dipstick', group: 'oil', sources: ['ssp296'], basis: 'general', what: 'Shows how much oil is in the engine.', how: 'Pull it out, wipe it, put it back and pull it out again. The oil must end between the two marks. Check it with the engine warm and off, and the car level.', links: ['dipstick-tube'] },
  { ids: ['dipstick-tube'], name: 'Tube of the dipstick', group: 'oil', sources: ['ssp296'], basis: 'general', what: 'Leads the dipstick into the engine.', how: 'It sits in the block and ends where the ring is easy to reach. Its way in the model is estimated.', links: ['dipstick', 'cylinder-block'] },
]
