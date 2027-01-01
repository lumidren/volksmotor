# Progress

Phase 2 is finished. The owner approved the look of phase 1 on 2027-01-01. Next is phase 3.

## Commands

| Command | What it does |
|---|---|
| `npm ci` | Install the pinned packages |
| `npm run dev` | Start the site for development |
| `npm run check` | Types, lint, tests, build, size limits, private-file and outside-request checks |

In development, `window.volksmotor` sets the view for repeatable checks:
`angle(40)`, `view('front')`, `cut('z', 0, -1)`, `cut(null)`, `draw()`, `info()`.

## Done

- Phase 0: project setup, research, every fact sourced, estimated or marked not confirmed
- Phase 1: studio, materials, block, crankshaft, main caps and shells, rods, pistons, pins, clips and rings
- Phase 2: head, gasket, bolts, valves, springs, retainers, lifters, roller fingers, camshafts, camshaft housing, cam adjuster with its valve, chain, sprockets, rails, tensioner
- Motion from one crank angle, with run, speed, scrubber and single-degree steps
- Cutaway along X, Y and Z with a movable plane, both sides, filled faces
- Measurements panel with trust labels and source links

## Compared with the drawings

Matches: coolant gallery and pump housing on the intake side at the pulley end, jacket open at the deck,
bell-shaped crankcase with a sump flange, gearbox flange with lugs, gaps and braces, split rods, two-hollow piston
crown, slipper piston skirts, tilted valves with roller fingers, chain run and rails, wide fourth vane in the adjuster.

Does not match yet, or cannot be confirmed:

- The gallery on the intake side steps down in two levels. In drawing 055 it slopes.
- Ribs and bosses are in plausible places, not in the real ones.
- The pump inlet passage below the pump housing in drawing 055 is missing. It belongs to the coolant parts in phase 3.
- The flywheel-end outline follows drawing N13-0839 only roughly.

## Measured

On the build machine: cloud Linux, 4 cores, no graphics card, software rendering. **Not measured on the target laptop.
Not tested on a real phone.** Values after phase 2.

| Measure | Limit | Measured |
|---|---|---|
| Triangles on screen, without the shadow pass | 1,200,000 | about 860,000 |
| Draw calls, whole engine, with the shadow pass | 400 | 248 |
| JavaScript, compressed | 350 KB | 156 KB |
| Model file | none set | 4.8 MB |
| Engine ready to draw | 3 s | 0.6 s from a local server |
| Frame rate | 60 fps | Not measurable without a graphics card |

Phone detail (350,000 triangles) is not built yet. It belongs to phase 7.

## Tests broken on purpose

Each was broken once, seen to fail, and restored.

| Test | What was broken | Date |
|---|---|---|
| 2, clearance volume | Divided by the compression ratio instead of the ratio minus one | 2027-01-01 |
| 5, firing order | Order changed to 1-2-4-3 | 2027-01-01 |
| 11, trust and sources | Source removed from a trust A fact; a trust C torque added | 2027-01-01 |
| 7, valve clearance | Inlet lift moved 40 degrees earlier | 2027-01-01 |

## Next

Phase 3: sump, oil pump, timing cover with oil filter, coolant pump and distribution housing, manifolds, fuel pump, rail,
injectors, exhaust, EGR, ignition, sensors, alternator and belt. Look at SSP 296 pages 4, 6, 7, 9 to 11, 14, 15, 25, 29, 31 to 33 first.

## Known problems

- A few hair-thin scratches can show on cut faces of the cylinder head
