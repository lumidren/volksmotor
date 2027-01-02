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
- Second engine, asked for on 2027-01-02: the 1.6 MPI with eight valves (BSE, BSF) from the Jetta 5, with everything the
  first engine has. The engine is chosen at the top of the page. Work is on this computer and not published yet
- The car around the 1.6 MPI, asked for on 2027-01-02: front and rear suspension that move with the wheels, steering,
  brakes, drive shafts, exhaust, the fuel circuit from the pump in the tank to the injectors, and a real body that can be
  solid, see-through or off. The body is a file on this computer only (`local/jetta.glb`) and never gets into the built
  page. See DECISIONS before publishing it

## Where things are

| Path | What |
|---|---|
| `src/core/` | Knows nothing about a certain engine: stage, motion, cut, take-apart, fire, smoke, flows, sound |
| `src/engines/engine.ts` | What every engine has to provide. `index.ts` beside it loads the chosen one |
| `src/engines/bay.ts` | The engine bay that the engines share. Each one adds its own hoses and its mount |
| `src/engines/blf/`, `src/engines/bse/` | One engine each: facts, sources, part texts, removal order, flows |
| `src/engines/*/build/` | The shapes. `routes.ts` (and `outerLayout.ts` for the BSE) holds the middle line of every duct; metal and flows share it |
| `src/cars/jetta5/` | The car: layout and shapes in `build/`, the solver for the links and the loader of the body in `scene/`, facts, sources and texts |
| `src/core/carView.ts` | The car in the 3D view: looks, bonnet, wheel travel, steering, fuel flow |
| `src/ui/` | Panels and controls. All text is in `src/strings.en.ts` |
| `scripts/` | Builds the models in several sizes, and the check command |
| `tests/shared/` | Checks that hold for every engine. `tests/` uses them for the BLF, `tests/bse/` for the BSE and `tests/jetta5/` for the car |

## Compared with the drawings

Matches: coolant gallery and pump housing on the intake side at the pulley end, jacket open at the deck,
bell-shaped crankcase with a sump flange, gearbox flange with lugs, gaps and braces, split rods, two-hollow piston
crown, slipper piston skirts, tilted valves with roller fingers, chain run and rails, wide fourth vane in the adjuster.

Does not match yet, or cannot be confirmed:

- The gallery on the intake side steps down in two levels. In drawing 055 it slopes.
- Ribs and bosses are in plausible places, not in the real ones.
- The pump inlet passage below the pump housing in drawing 055 is missing.
- The flywheel-end outline follows drawing N13-0839 only roughly.

For the BSE, the workshop manual shows which parts there are and how they sit to each other, but it has no section through the
engine. So these shapes are estimated: the inside of the head and the block, the piston crown, the inside of the intake
manifold, the gears of the oil pump, and the sizes of all outside parts. Cylinder spacing, conrod length, valve lift and
valve timing are estimates too.

## Measured

On the build machine: cloud Linux, 4 cores, no graphics card, software rendering. **Not measured on the target laptop.
Not tested on a real phone. The sound was checked by its frequencies, not by ear.**

| Measure | Limit | Measured |
|---|---|---|
| BSE: triangles of all different shapes, full / light | none set | 627,510 / 274,925 |
| BSE: model files | none set | light 2.7 MB, full 5.7 MB |
| Triangles, full model, in the car / alone / x-ray | 1,200,000 | 579,574 / 579,640 / 1,108,252 |
| Triangles sent to the card with a cut | none set | 2,074,636, because cut solids are counted twice more without shading |
| Triangles, phone, in the car / alone | 350,000 | 318,481 / 353,659 |
| Triangles, phone, x-ray or apart | 350,000 | about 560,000. **Not met** |
| Draw calls, whole engine / x-ray | 400 | 97 / 303 |
| Draw calls with a cut | none set | 473 |
| JavaScript, compressed, everything, both engines and the car | 350 KB | 290 KB |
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

`npm run dev`, `npm run build` and the tests build the model when a fact or a builder has changed (20 to 40 s for each
engine, four workers). `MODEL_SIZES=1 npm run build` also lists the largest shapes. The result is not in the repository.

## Next

Good next checks are the frame
rate on a real laptop, a real phone, and the sound by ear.

## Known problems

- Phones draw about 560,000 triangles in x-ray and when everything is apart. The limit was 350,000.
- Most oil drillings are not in the metal. Their way is drawn as dots and labelled as estimated.
- The search for parts that block each other tests one of every repeated part, not all copies.
