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
| 2027-01-02 | The size limit of 350 KB now counts what one visitor downloads: the shared code and the largest engine. All four engines together are 363 KB | Each engine has its own files, loaded only when it is chosen. The check prints both numbers |  |
| 2027-01-02 | R32: only the page with the engine data of VW's Golf 5 manual names the BUB. Values from other pages of the same chapter are labelled BUB too | The chapter covers one engine, the 6-cylinder of this Golf | `vw-data-bub` |
| 2027-01-02 | R32: the chains are at the gearbox end | VW's document about the later VR6 says so in words. No page that could be opened says it as clearly for the 3.2 with manifold injection | `ssp823603` |
| 2027-01-02 | R32: the oil pump stands in the sump and is driven by an upright shaft from the intermediate shaft | VW's manual lists these parts. Their places, and straight teeth instead of slanted ones, are estimates | `vw-sump-bub`, `vw-oil-pump-bub` |
| 2027-01-02 | R32: the speeds at which the intake barrel turns come from the document about the later VR6 and are labelled "V6 FSI" | That document describes the same kind of barrel, and names no engine codes | `ssp823603` |
| 2027-01-02 | R32: the animation moves only the inlet adjuster | The text of the part says so |  |
| 2027-01-02 | R32: no secondary air system, no crankcase ventilation hose, no second water pump, no air conditioning compressor | No drawing of their places was found, or they belong to the car. The engine data names the secondary air system, and the reported faults name the second pump |  |
| 2027-01-02 | R32: no power curve | No source shows one for the BUB |  |
| 2027-01-02 | R36: 350 Nm and 11.4 to 1 | A magazine test and a data page about the car agree on 350 Nm, a data page and a database on 11.4. One database says 400 Nm, and VW's document gives 12 to 1 for the version with less power | `goauto-r36`, `km77-r36`, `mymotorlist-bws` |
| 2027-01-02 | R36: what VW's document 823603 says is labelled "V6 FSI", not BWS | It describes the 3.6 with 206 kW and names no engine codes | `ssp823603` |
| 2027-01-02 | R36: journals, valve lengths and height of the head are taken over from the R32 and labelled BUB | No page about the 3.6 that could be opened gives them | `vw-crank-bub`, `vw-valves-bub`, `vw-valve-gear-bub` |
| 2027-01-02 | R36: the cam chain has 98 links, two more than on the R32 | It also runs past the wheel of the fuel pump. Numbers of teeth and places are measured from VW's drawing, which has no scale | `ssp823603`, page 26 |
| 2027-01-02 | R36: the lower injectors stand at 12 degrees and the upper ones at 24 degrees | VW says which cylinders are fed from below and above the intake flange. The angles are chosen so that they reach the chambers and pass the ports | `ssp823603`, page 18 |
| 2027-01-02 | R36: three oil drains instead of one central duct, a smaller oil tank, no oil separator in the cover | Simplifications. The texts of the parts say so | `ssp823603` |
| 2027-01-02 | R36: no power curve | VW's graph is for the version with 206 kW | `ssp823603`, page 3 |
| 2027-01-02 | The flange of the crankshaft on both VR6 engines fits through its seal, and the head has water under the long ports | Found by the tests for taking apart and for the flows, and changed in the model |  |
| 2027-01-02 | Texts that only explain how a part works may be used for several engines. A text that rests on a document may not | So nothing that VW wrote about one engine is shown for another |  |
| 2027-01-02 | Equal parts are drawn together, see-through parts use their light shapes, and the surface reads its texture 6 times instead of 12 | Measured on the R36 in x-ray: 212 drawing commands instead of 406, and 992,000 triangles instead of 1,244,000 | Owner: 60 frames per second |
| 2027-01-02 | The detail follows the time that the graphics chip really needs, where the browser can measure it. Otherwise it follows the time between pictures, as before. A picture that stands still gets every pixel | The time between pictures cannot say whether there is time to spare |  |
| 2027-01-02 | Soft shading is worked out when the site is built and stored as a small 3D map, 0.3 to 0.4 MB for each engine | It costs one look at a texture, and large flat castings have too few corners to store shading there |  |
| 2027-01-02 | The car around the engine is drawn new, in another colour for each engine. It is still no certain model and carries no badge | Owner: better looks |  |
| 2027-01-02 | The rev counter ends at 6000 rpm because the speed control does. It has no red area | No source for a redline |  |
| 2027-01-02 | A fact shows its value and how far it can be trusted. Code, note and source open with a click | The data page was too long to read |  |
| 2027-01-02 | R36: power and torque, on which two car magazines agree, have trust A. Values from one magazine and a general database stay at B | The label of trust A is "VW document or two sources" | `goauto-r36`, `km77-r36` |
| 2027-01-02 | The outside of all engines follows the pictures in VW's training documents more closely: silver intake manifold over the whole VR6, wide curved covers on the four-cylinder engines | Owner: the engines did not look like real ones. The pictures were only looked at, nothing was copied | `ssp823603`, `ssp296`, `ssp821503`, `ssp824803` |
| 2027-01-02 | Both VR6 engines now have a compressor for the air conditioning, and the ribbed belt runs around it. This replaces the earlier row about the R32. Shape and place are estimates | VW's picture of the V6 FSI shows it low on the front side | `ssp823603` |
| 2027-01-02 | Cables, connectors and a dipstick on every engine. Their ways are estimates, and the texts say so | Without them an engine looks bare |  |
| 2027-01-02 | Covers carry plain letters such as "2.0 TSI" and "V6", in strokes made for this project. No logo and no badge | Real covers carry a name | |
| 2027-01-02 | Metal shows dirt in its corners, and exhaust parts show rust and heat marks. It uses the map for soft shading that was there already | No extra work for the graphics chip |  |
| 2027-01-02 | The views "Intake side" and "Exhaust side" were the wrong way round for BWA, CCZ, R32 and R36. Corrected, and a test compares them with the model | Mistake in the site |  |
