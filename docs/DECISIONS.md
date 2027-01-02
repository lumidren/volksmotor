# Decisions

| Date | Decision | Reason | Source |
|---|---|---|---|
| 2027-01-01 | TypeScript 6.0.3, not 7.1.2 | `typescript-eslint` 8.79.0 supports TypeScript below 6.1 only | npm registry |
| 2027-01-01 | `three-bvh-csg` 0.0.19 with `three-mesh-bvh` 0.10.1 (MIT) | Castings need real bores and passages cut out of solid walls | https://github.com/gkjohnson/three-bvh-csg |
| 2027-01-01 | Relative asset paths (`base: './'`) | The built site works under any sub-path | https://vite.dev/config/shared-options.html#base |
| 2027-01-01 | Chain positions are calculated from the crank angle, never added up frame by frame | Nothing can drift | |
| 2027-01-01 | Work is pushed to the branch `build` only | Owner's instruction. `main` and GitHub Pages wait for approval | |
| 2027-01-01 | **The intake is at −Z and the exhaust at +Z.** The brief had the intake at +Z | Seen from the pulley end, VW's drawings show intake, coolant pump and cam adjuster on the left and exhaust, alternator and oil filter on the right. With +X to the flywheel and +Y up, left is −Z. Intake at +Z would be a mirror image of the real engine | SSP 296 drawings 011, 051, 055, 068; workshop manual drawings N13-0889, N17-0228 |
| 2027-01-01 | VW's workshop manual (edition 10.2010) is the main source for the BLF, trust A | It is VW's own text and lists the BLF by code. It was read from a third-party copy, and the site says so | `vw-*` entries in `sources.ts` |
| 2027-01-01 | Maximum power at 6000 rpm is trust A for BAG, BLP and BLF | The workshop manual says 6000 for all three. SSP 296 says 5800 for the BAG in 2003. Both are shown | `vw-engine-data`, `ssp296` |
| 2027-01-01 | Block material is aluminium, trust A | VW lists an "aluminium cylinder block". Wikipedia says grey cast iron | `vw-flywheel-end` |
| 2027-01-01 | Both crank bolt torques are trust A | VW's manual and Sealey agree | `vw-crank-bolt`, `sealey` |
| 2027-01-01 | No main bearing torque is shown. The site warns never to loosen the caps | VW: if they are loosened, block and crankshaft must be replaced together | `vw-flywheel-end` |
| 2027-01-01 | The NOx sender and exhaust temperature sender are left off the BLF | VW says the BLF has neither. It has a second lambda probe, G130 | `vw-exhaust-blf` |
| 2027-01-01 | Spark plug torque is 25 Nm | Two VW ignition pages say 25 Nm, its compression test page says 30 Nm. The difference is shown | `vw-spark`, `vw-ignition`, `vw-compression` |
| 2027-01-01 | Conrod bolts have two torques, one per thread size | VW lists M7 and M8 bolts and does not say which engine has which | `vw-pistons` |
| 2027-01-01 | Numbers seen only in search results stay estimates | The shops refused to open: piston pin height 29.3 mm, pin 17 mm, rod 144 mm for part 03C 198 401 A (not shown to fit the BLF), timing chain 130 links, sprockets 18 and 36 teeth, oil pump chain 54 links | |
| 2027-01-01 | Still not confirmed: redline, service intervals, valve angle, valve lift and timing, main journal size, rod length | No source that opened gives them | |
| 2027-01-01 | Links that could not be opened | https://www.autodoc.co.uk/spares/vw/eos/eos-1f7-1f8/18971-1-6-fsi answers 403. http://replace-timing-belt.com/how-to-replace-timing-chains-on-vw-golf-5-1-6-fsi/ does not connect | |
| 2027-01-01 | Castings are traced from 2D outlines with fillets, extruded as shells, then cross-drilled | Gives real wall thickness, open bores and coolant spaces that can be cut anywhere | SSP 296 pages 12, 14, 25 |
| 2027-01-01 | Cut faces are filled with the stencil buffer, one colour and hatch per group of parts | Works at any plane while the engine runs | https://threejs.org/examples/#webgl_clipping_stencil |
| 2027-01-01 | The coolant jacket is open at the deck | SSP 296 drawing 055 shows the jacket around the bores at the top face | SSP 296 page 12 |
| 2027-01-01 | Shapes that are estimated in phase 1: crank counterweights (number and outline), crank ends, rod beam, piston crown hollows, main bearing caps and bolts, positions of ribs, bosses and bolt holes, oil drains, oil cooler pad, gearbox flange outline | The drawings show these from one side, in outline only, or not at all. There are no photos of the owner's engine yet | SSP 296 pages 4, 12, 14, 25; workshop manual drawings N13-0698, N13-0839, N13-0889 |
| 2027-01-01 | No separate cylinder liners are modelled | A parts listing mentions a metal liner for this engine, but the page could not be opened | |
| 2027-01-01 | The engine stands on two plain studio blocks | The sump is not modelled until phase 3 and the crank reaches below the block | |
| 2027-01-01 | The model is generated in the build step and shipped as one compressed file | Building it in the browser took about 3 s for the block alone. Changing a fact still changes the model; `npm run dev` and `npm run build` notice it | |
| 2027-01-01 | `meshoptimizer` 1.3.0 (MIT), build step only | Removes triangles that change a surface by less than 0.03 mm | https://github.com/zeux/meshoptimizer |
| 2027-01-01 | Valve sizes are trust A | VW's table: 29.5 and 26.0 mm heads, 100.9 and 100.5 mm long | `vw-valve-sizes` |
| 2027-01-01 | The stem ends sit 8 mm below the top of the head | VW's example for reworking valve seats measures 8.0 mm there | `vw-valve-seats` |
| 2027-01-01 | Camshaft spacing 99 mm, height 22 mm above the head and head bolt spacing are measured from drawings without a scale, and marked estimated | Scale taken from the documented head height of 108.25 mm | SSP 296 drawing 067 |
| 2027-01-01 | Timing chain: toothed chain, 8 mm pitch, 130 links, sprockets 18 and 36. Estimated | The counts come from a parts listing that did not open. With 8 mm pitch they fit the sprocket size and chain run in VW's front view | Workshop manual drawing N15-10306 |
| 2027-01-01 | The tensioning rail is on the intake side, the guide rail on the exhaust side | VW's front view. It also fits clockwise rotation: the slack run is on the tensioner side | N15-10306, N13-0889 |
| 2027-01-01 | The piston crown has a raised ridge with two hollows. Its height is calculated so that the chamber holds 36.3 cc | VW's sketch shows the ridge; the volume follows from 12:1 | SSP 296 drawing 029 |
| 2027-01-01 | Valve lift, opening time, valve angle and cam size are estimates | No source found. The valve angle was checked against the sketch and the spark plug, and the cams fit through their bearings | SSP 296 pages 17, 25 |
| 2027-01-01 | Shapes that are estimated in phase 2: head coolant passages, port curves, bolt positions, camshaft housing ribs and ears, rails, tensioner body, adjuster inside, finger and lifter details | The drawings show them from one side or in outline only | SSP 296 pages 8, 16, 17, 25; workshop manual drawings N15-0650, N15-0685 |
| 2027-01-01 | Coolant parts, EGR, intake, exhaust and belt drive follow VW's workshop drawings, which name the BLF | They show this engine and not only the BAG | N19-0415, N19-0457, N26-0533, N26-10090, N24-10363, N24-1579, N13-0827 |
| 2027-01-01 | The belt is routed for a car without air conditioning | The list of parts has no air conditioning compressor, and VW has a drawing of this routing | N13-0827 |
| 2027-01-01 | Only the starter catalyst is modelled, as "catalyst". The second one sits under the floor of the car | VW shows two in a row | `vw-exhaust-blf` |
| 2027-01-01 | Sender G410 is modelled, although VW dropped it from model year 2006 | The list of parts asks for it. Its page will say so | `vw-intake-blf` |
| 2027-01-01 | The engine cover has a plain panel without the VW badge | Brand rule | |
| 2027-01-01 | Hoses are modelled only between parts of the engine. Connections to radiator, heater and tank end as open spigots | Those parts belong to the car | N19-0457 |
| 2027-01-01 | Oil pump: six lobes inside seven, chain 54 links, sprockets 18 and 27. Speed ratio estimated | The lobes are counted in VW's drawing; the sprockets are measured from it | SSP 296 drawings 013 to 015 |
| 2027-01-01 | Shapes that are estimated in phase 3: all sizes of the outside parts, the sender G28, alternator bracket, oil cooler inside, EGR inside, hot air regulator, pipe routes | The drawings have no scale and show one side | SSP 296 pages 4 to 17, 25, 29 to 33 |
| 2027-01-01 | The collision test uses the exact model, the other tests use the shipped one | Simplifying may move a surface by 0.05 mm, bearing gaps are 0.03 mm | |
| 2027-01-01 | Owner's message: smoke, fire, sound, a start button, the engine bay as first view, every single pin in the take-apart view, stable 60 fps as the first goal | These replace the rules on particles, the studio as first view and sound. Sound still starts only after a click | Owner |
| 2027-01-01 | Cutting and joining now use the library manifold-3d (Apache-2.0), in the build only | It keeps every solid closed, and the model has about 40% fewer triangles with the same shape | https://github.com/elalish/manifold |
| 2027-01-01 | Conrod big end 72.4 mm wide with M7 bolts | VW documents both M7 and M8. With M8 the big end of the model did not fit through the bore | `vw-pistons` |
| 2027-01-01 | Taking a part off also takes what it carries. Order and directions are for viewing | A test pushes every part along its way off and finds what is in the way | |
| 2027-01-01 | The site starts with a light model and exchanges it for the full one. Detail goes down by itself when frames are late | 60 frames per second come before detail | Owner |
| 2027-01-01 | Flows run along the same lines the ducts are cut along. A test checks that they stay out of the metal | It found four mistakes in the metal: open ports, a blocked recirculation hole, blocked oil drains, a narrow timing cover. All were repaired | |
| 2027-01-01 | Most oil drillings are shown as dotted lines without a passage | No drawing shows their way, and made-up drillings would look like facts. The rule that every flow stays in a modelled passage is not met for them | |
| 2027-01-01 | The coolant first takes its way to the radiator when thermostat one opens, and around the cylinders when thermostat two opens | SSP 296 pages 12 and 13 | `ssp296` |
| 2027-01-01 | The engine bay is a plain one without measurements. Exhaust side to the front, pulley end on the right side of the car | The owner wants to see the engine as it sits in the car. The page says that the bay is not measured | Owner |
| 2027-01-01 | High-pressure line 18 Nm, with a note that another VW page gives 30 and 25 Nm | The page about the pump names both nuts clearly. The overview is a list of numbers on a drawing | `vw-pump-blf`, `vw-intake-blf` |
| 2027-01-01 | Torques that VW shows only as numbers on a drawing without a name are left out | It is not clear which bolt they belong to | |
| 2027-01-01 | Power and torque are two charts, not one with two scales | Two scales in one chart make lines cross where nothing crosses | |
| 2027-01-01 | Idle speed of the animation is the middle of VW's range. Starting, flare and fading speed are made up | They only shape the animation and the sound | `vw-injection-data` |
| 2027-01-01 | The owner said yes to copying `build` to `main` and publishing with GitHub Pages, and switched Pages on | Testing on a phone and a laptop | Owner |
| 2027-01-01 | X-ray, a cut, the take-apart slider and removing a part take the engine out of the car. "In the car" closes it again | Around an open engine the bay only hides things, and the camera stood too far away | |
| 2027-01-01 | Steps of detail that change nothing on a screen are left out, and three steps without effect are needed before detail comes back | On screens with normal pixels the first steps did nothing, so the control gave up too early | |
| 2027-01-02 | The second engine is the 1.6 MPI with codes BSE and BSF | The owner asked for the 1.6 MPI of the Jetta and chose these codes | Owner |
| 2027-01-02 | VW’s workshop manual for the 1.6 with roller rocker fingers is the main source for the BSE and BSF, trust A | It lists both codes. It was read from a third-party copy, and the site says so | `vw-*` entries in `bse/sources.ts` |
| 2027-01-02 | Compression is 10.5:1 for both codes | VW gives 10.5 for every code. A database gives 10.3 for the BSF. The difference is shown | `vw-engine-data`, `mymotorlist-bsf` |
| 2027-01-02 | The intake of the BSE is at +Z, its exhaust at −Z | In the car the intake side of this engine points to the front. That is the other way round than on the BLF | `vw-intake`, `vw-exhaust` |
| 2027-01-02 | The model has the secondary air system, and its texts say that only the BSE has it | VW lists it for the BSE and not for the BSF. The two codes look the same otherwise | `vw-engine-data`, `vw-secondary-air` |
| 2027-01-02 | The BSE is drawn with an air conditioning compressor | VW’s drawing of the ribbed belt shows it. The text says that cars without air conditioning do not have it | `vw-ribbed-belt` |
| 2027-01-02 | No curves of power and torque for the BSE | No document with them was found, and drawn curves would look like facts |  |
| 2027-01-02 | The hollow in the piston is calculated so that the compression ratio is right | No drawing of the crown was found | `vw-engine-data` |
| 2027-01-02 | The flaps of the BSE intake open above a middle speed or load. Estimated | No document gives the point. The text says so |  |
| 2027-01-02 | The 1.6 MPI gets the car around it: running gear, fuel circuit from tank to injectors, and a body | The owner asked for it | Owner |
| 2027-01-02 | The body is a ready-made model and stays in `local/`, which git leaves out. Only the development server loads it | The owner chose it. It is tagged CC BY 4.0, but the names of its pieces look like those of a game modification, so it is not clear that the uploader may give it away. Before it is published, the maker has to agree, or another model with a clear licence has to take its place | https://sketchfab.com/3d-models/volkswagen-jetta-mk5-2005-2011-35addf24077e46b9a254c2b5b72add87 |
| 2027-01-02 | The suspension is built in code and not taken from the body model | VW’s training document names the kind of every link, bearing and joint. Positions and shapes are estimated from its pictures | `ssp321` |
| 2027-01-02 | A small solver places each wheel so that every link keeps its length. The soft bush of the trailing arm gives way | The wheels then move as the links let them. A test checks the lengths | `tests/jetta5/linkage.test.ts` |
| 2027-01-02 | Rims are 17 inches, tyres 225/45 R17. Estimated | Measured from the owner’s photo: the rim is about 78 % of the height of the tyre | Owner |
| 2027-01-02 | One fuel line runs to the engine. Filter and pressure regulator sit at the tank, and the return ends there | VW’s drawing of the fuel filter for these engine codes | `vw-fuel-filter` |
| 2027-01-02 | The route of the lines under the floor, the silencers and the gearbox shape are estimated | No drawing with sizes was found | |
| 2027-01-02 | The filler neck ends behind the fuel flap of the body, and a test keeps it there | It stuck out through the sheet. The tests had compared the parts only with each other, not with the body, which is not in the repository. The test holds the place of the flap as numbers | |
| 2027-01-01 | The owner asked for more engines: R32, R36, BWA and CCZ. This replaces the rule of one engine | Each engine has its own folder with facts, sources, parts, model and flows. The menu lists an engine only when it is finished | Owner |
| 2027-01-01 | R32 means the Golf 5 version with code BUB, R36 the Passat version with code BWS | The owner named the cars, not the codes. The Golf 4 R32 has another engine code | |
| 2027-01-01 | One row of buttons for the ways of looking: in the car, engine, x-ray, cut, take apart, flows. Only the controls of the chosen one are shown | Before, five tabs hid what was switched on, and several could be on at once | Owner |
| 2027-01-01 | Strokes, crank angle, cam advance and volume are behind one button | Most visitors start the engine and look. They do not need eight controls at once | |
| 2027-01-02 | BWA: most figures come from the Škoda Octavia workshop manual, whose pages name the BWA. What only VW's training document 821503 says is labelled AXX, because its drawing of the block carries that code | The two engines have the same size and output, but a fact must name the engine it was written for | `sk-data`, `ssp821503` |
| 2027-01-02 | BWA: the idle speed of the animation, 750 rpm, is made up. The data page says "Not confirmed" | No opened source gives it |  |
| 2027-01-02 | BWA: the cam of the fuel pump has three lobes | Page 6 of the document says triple, page 20 says double. The text of the part says so | `ssp821503` |
| 2027-01-02 | BWA: below 5100 rpm the power curve is calculated from the torque curve | The two lines of VW's graph do not fit each other exactly there | `ssp821503` |
| 2027-01-02 | BWA: bolts whose value stands only beside a drawing without a clear name have no torque | It is not clear which bolt is meant: crankshaft bolt, cam adjuster bolt, bolts of the balance shaft unit | `sk-drive-plate`, `sk-valve-gear`, `sk-unit` |
| 2027-01-02 | BWA: the gears between the drive shaft and the balance shafts, and the place of the N205, are estimated | The documents give the speed of the shafts, but no numbers of teeth | `ssp821503` |
| 2027-01-02 | BWA: no intercooler, no second catalyst, no air conditioning compressor | They belong to the car |  |
| 2027-01-02 | Codes of components, such as N276, are not counted as numbers in the test for texts | They are names |  |
| 2027-01-02 | CCZ: what VW's training document 824803 says is labelled CCTA and CBFA, and the workshop manual for the Golf 6 is labelled CCZA and CCZB | The document names only these two codes. They have the same size and the output of the CCZA | `ssp824803`, `vw-pistons-ccz` |
| 2027-01-02 | CCZ: one exhaust lift, although a database names a two-stage valve lift for these codes | No VW page that could be opened confirms it, and no drawing shows it. The part page says so | `motorreviewer-ea888` |
| 2027-01-02 | CCZ: the valve N428 of the oil pump is not in the model | VW's manual names it, but no drawing of its place was found. The page of the pump says so | `vw-sump` |
| 2027-01-02 | CCZ: chains, rails and tensioners are placed after VW's drawing of the chain drive. The scale comes from the distance between the camshafts of the BWA model | The drawing has no scale. The height of the camshafts then agrees within 2 %, so both engines share the shape of their head | `ssp824803`, page 16 |
| 2027-01-02 | CCZ: all three chains have a pitch of 6.35 mm | VW calls them quarter-inch gear chains. The numbers of teeth and links are estimated from the drawing | `ssp824803`, page 13 |
| 2027-01-02 | CCZ: manifold, turbocharger and catalyst have the shapes of the BWA | VW's drawing shows them from one side only. Their texts say that the shape is estimated |  |
| 2027-01-02 | CCZ: no air filter, intercooler or air conditioning compressor | They belong to the car. The intake hose ends in the open |  |
| 2027-01-02 | Texts that only explain how a part works may be used for several engines. A text that rests on a document may not | So nothing that VW wrote about one engine is shown for another |  |
| 2027-01-02 | The 1.6 MPI and its car use the same `EngineKit` as every engine. The car is an optional part of a kit | One way to add an engine. An engine without a car needs nothing more | Owner |
| 2027-01-02 | The whole car belongs to the button "In the car", with its own row of controls. It starts with the whole car where the body is there, and with the plain engine bay where it is not | Only the controls of the chosen way of looking are shown. The running gear alone hides less than it shows | |
| 2027-01-02 | The facts about the Golf 5 that the Jetta texts rest on count as a training document, and the kit says so in words | VW's document about the running gear is one, and no fourth kind of basis is needed | `ssp321` |
| 2027-01-02 | The heights of the pump tappet and the cam angles of the 2.0 litre engines moved from `fours/valvetrain.ts` to `fours/layout.ts` | The page loaded the 600 KB library that cuts the shapes, only for these two formulas. The check now fails when that happens | |
