# Progress

All phases are finished. On 2027-01-01 the owner said yes to copying `build` to `main` and publishing with GitHub Pages.
The site is live: https://lumidren.github.io/volksmotor/. Every push to `main` runs all checks and then publishes
(`.github/workflows/pages.yml`). Work continues on `build`.

## Commands

| Command | What it does |
|---|---|
| `npm ci` | Install the pinned packages |
| `npm run dev` | Start the site for development |
| `npm run check` | Types, lint, tests, build, size limits, private-file and outside-request checks |

In development, `window.volksmotor` helps with repeatable checks: `view` (see `src/core/engineView.ts`), `model`,
`angle(40)`, `cut('z', 0, -1)`, `cut(null)`, `draw()`, `info()`.

## Done

- Phase 0: project setup, research, every fact sourced, estimated or marked not confirmed
- Phase 1: studio, materials, block, crankshaft, main caps and shells, rods, pistons, pins, clips and rings
- Phase 2: head, gasket, bolts, valves, springs, retainers, lifters, roller fingers, camshafts, camshaft housing, cam adjuster with its valve, chain, sprockets, rails, tensioner
- Phase 3: flywheel, sump, oil pump, timing cover with filter, pulleys, belt, alternator, coolant pump and distribution housing with both thermostats, oil cooler, hoses, intake, throttle, engine cover, fuel pump, rail, injectors, exhaust, EGR, ignition, sensors
- Phase 4: part list, search, links, hover, selection, keyboard, take-apart slider, remove with blockers, put back, reset
- Phase 5: start and stop, strokes, x-ray, cut while running, five flows, coolant temperature, oil control ring
- Phase 6: a page for every part, engine data with curves, cars, comparison and workshop data
- Phase 7: phone layout, light model, automatic detail, work without WebGL, final measurements
- Asked for by the owner on 2027-01-01: engine bay as first view, start button, sound, fire, spark, fuel spray, smoke,
  take-apart down to every loose piece, 60 frames per second as the first goal

## Where things are

| Path | What |
|---|---|
| `src/core/` | Knows nothing about a certain engine: stage, motion, cut, take-apart, fire, smoke, flows, sound |
| `src/engines/blf/` | This engine: facts, sources, part texts, removal order, flows, engine bay |
| `src/engines/blf/build/` | The shapes. `routes.ts` holds the middle line of every duct; metal and flows share it |
| `src/ui/` | Panels and controls. All text is in `src/strings.en.ts` |
| `scripts/` | Builds the model in several sizes, and the check command |

## Compared with the drawings

Matches: coolant gallery and pump housing on the intake side at the pulley end, jacket open at the deck,
bell-shaped crankcase with a sump flange, gearbox flange with lugs, gaps and braces, split rods, two-hollow piston
crown, slipper piston skirts, tilted valves with roller fingers, chain run and rails, wide fourth vane in the adjuster.

Does not match yet, or cannot be confirmed:

- The gallery on the intake side steps down in two levels. In drawing 055 it slopes.
- Ribs and bosses are in plausible places, not in the real ones.
- The pump inlet passage below the pump housing in drawing 055 is missing.
- The flywheel-end outline follows drawing N13-0839 only roughly.

## Measured

On the build machine: cloud Linux, 4 cores, no graphics card, software rendering. **Not measured on the target laptop.
Not tested on a real phone. The sound was checked by its frequencies, not by ear.**

| Measure | Limit | Measured |
|---|---|---|
| Triangles, full model, in the car / alone / x-ray | 1,200,000 | 579,574 / 579,640 / 1,108,252 |
| Triangles sent to the card with a cut | none set | 2,074,636, because cut solids are counted twice more without shading |
| Triangles, phone, in the car / alone | 350,000 | 318,481 / 353,659 |
| Triangles, phone, x-ray or apart | 350,000 | about 560,000. **Not met** |
| Draw calls, whole engine / x-ray | 400 | 97 / 303 |
| Draw calls with a cut | none set | 473 |
| JavaScript, compressed, everything | 350 KB | 235 KB |
| Model files | none set | light 3.0 MB, loads first; full 6.1 MB, loads afterwards on computers |
| Engine ready to use | 3 s | 3.1 to 3.4 s with software rendering, development server |
| Script time for one frame | 16.7 ms for everything | 1.3 to 5.7 ms |
| Frame rate | 60 fps | Not measurable without a graphics card. The page shows its own value while the engine runs |

How 60 frames per second are protected: hidden parts are not drawn, shadows are drawn only when something moves apart,
only parts that the cut goes through are clipped, and detail goes down step by step when frames are late.
Phones start with 1.5 drawn pixels for each screen pixel and the light model. The search for parts under a finger is
prepared while nothing moves.

## Tests broken on purpose

Each was broken once, seen to fail, and restored.

| Test | What was broken | Date |
|---|---|---|
| 2, clearance volume | Divided by the compression ratio instead of the ratio minus one | 2027-01-01 |
| 5, firing order | Order changed to 1-2-4-3 | 2027-01-01 |
| 11, trust and sources | Source removed from a trust A fact; a trust C torque added | 2027-01-01 |
| 7, valve clearance | Inlet lift moved 40 degrees earlier | 2027-01-01 |

## How the model is built

`npm run dev`, `npm run build` and the tests build the model when a fact or a builder has changed (about 20 s, four
workers). `MODEL_SIZES=1 npm run build` also lists the largest shapes. The result is not in the repository.

## Several engines

Each engine is one folder in `src/engines`. Its `kit.ts` is all that the site knows about it, and `src/engines/index.ts`
lists the finished ones for the menu. The engine before is removed from memory when another one is chosen. Tested with
BLF and BWA, three times each way: the number of shapes and textures in memory is the same every time.

| Engine | State |
|---|---|
| 1.6 FSI BLF | Finished and live |
| 2.0 TFSI BWA | Finished on branch `build`, not live |
| 2.0 TSI CCZA and CCZB | Finished on branch `build`, not live |
| R32, 3.2 VR6 BUB | Finished on branch `build`, not live |
| R36, 3.6 VR6 FSI BWS | Finished on branch `build`, not live |

The BWA assembled takes 209 draw calls, in x-ray 408. The CCZ takes 198 assembled, with 1,070,000 triangles. Its first drawing in x-ray takes more, because of the shadow.
The two VR6 engines take 182 and 195 draw calls assembled, with at most 963,000 triangles. In x-ray they take up to 483 draw calls and 1,670,000 triangles, which is
above the limit of 1,200,000 that is met everywhere else. Checked in a browser without a graphics card, so the frame rate says nothing.

## Measurements for the two VR6 engines

Both are built from these. Everything is in millimetres, as [z, y] from the middle of the crankshaft or above the deck.

- R32, code BUB: VW's Golf 5 manual names it (3189 cc, 84.0 x 95.9, angle 15 degrees, 10.85 to 1, 184 kW at 6300, 320 Nm at 2500 to
  3000, order 1-5-3-6-2-4, main journals 59.958 to 59.978, conrod journals 53.958 to 53.978, head at least 139.9 high).
  https://workshop-manuals.com/volkswagen/golf-mk5/power_unit/6-cylinder_injection_engine/
- R36, code BWS: no page of VW names it. Self-study program 823603 describes the 3.6 with 89 x 96.4, 10.6 degrees and an offset of 22.
  Two pages about the Passat R36 give 220 kW at 6600, 350 Nm at 2400 to 5300 and 11.4 to 1.
  https://www.vaglinks.com/Docs/SSP/VWUSA.COM_SSP_823603_3.2L-3.6L_VR6_FSI_Engine.pdf
- Cylinders: both rows stand outwards from the crankshaft by the offset and lean outwards by half the angle. The deck is flat and level, so
  the crowns of the pistons are slanted. Cylinders 2, 4 and 6 stand on the intake side, 1, 3 and 5 on the exhaust side.
- Valves: self-study programme 248 about the W engines, page 25. VW says there that these engines share valves, springs and roller fingers
  with the VR engines. One camshaft opens all inlet valves, the other all exhaust valves. Each has short valves for the near row and long
  ones for the far row. Scale from the height of the head, 139.9. Then the rows stand at 44.3 from the middle, which also follows from
  15 degrees and 12.5 offset with a deck 241 above the crankshaft. So the scale is right.
  https://www.thedrive.com/uploads/2023/08/02/SSP_248.pdf
- For one side, above the deck: camshaft [70.4, 139.9]. Short valve: face [61.8, 9.2], tip [89.6, 108.9], roller [66, 115.4], lifter
  [42.3, 114.8]. Long valve of the other row: face [-26, 8.3], tip [33.7, 134], roller [57, 118.6], lifter [82, 103].
- Chains at the gearbox end: crankshaft to a large wheel on the oil pump, and from a small wheel on it to both camshaft adjusters. On the
  3.6 the second chain also drives the high-pressure pump. Page 26 of 823603.

## Next

Good next checks are the frame
rate on a real laptop, a real phone, and the sound by ear.

## Known problems

- Both VR6 engines draw more triangles in x-ray than planned, see above. The picture lowers its detail by itself when it gets slow.
- Phones draw about 560,000 triangles in x-ray and when everything is apart. The limit was 350,000.
- Most oil drillings are not in the metal. Their way is drawn as dots and labelled as estimated.
- The search for parts that block each other tests one of every repeated part, not all copies.
