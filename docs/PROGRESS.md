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
| R32, code BUB | Next |
| R36, code BWS | After the R32 |

The BWA assembled takes 209 draw calls, in x-ray 408. The CCZ takes 198 assembled, with 1,070,000 triangles. Its first drawing in x-ray takes more, because of the shadow.
Checked in a browser without a graphics card, so the frame rate says nothing.

## Next

Good next checks are the frame
rate on a real laptop, a real phone, and the sound by ear.

## Known problems

- Phones draw about 560,000 triangles in x-ray and when everything is apart. The limit was 350,000.
- Most oil drillings are not in the metal. Their way is drawn as dots and labelled as estimated.
- The search for parts that block each other tests one of every repeated part, not all copies.
