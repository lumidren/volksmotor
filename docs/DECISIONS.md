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
