# Progress

Phase 1 is finished and waits for approval of the look. Do not start phase 2 before that.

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
- Motion from one crank angle, with run, speed, scrubber and single-degree steps
- Cutaway along X, Y and Z with a movable plane, both sides, filled faces
- Measurements panel with trust labels and source links

## Compared with the drawings

Matches: coolant gallery and pump housing on the intake side at the pulley end, jacket open at the deck,
bell-shaped crankcase with a sump flange, gearbox flange with lugs, gaps and braces, split rods, two-hollow piston
crown, slipper piston skirts.

Does not match yet, or cannot be confirmed:

- The gallery on the intake side steps down in two levels. In drawing 055 it slopes.
- Ribs and bosses are in plausible places, not in the real ones.
- The pump inlet passage below the pump housing in drawing 055 is missing. It belongs to the coolant parts in phase 3.
- The flywheel-end outline follows drawing N13-0839 only roughly.

## Measured

On the build machine: cloud Linux, 4 cores, no graphics card, software rendering. **Not measured on the target laptop.
Not tested on a real phone.**

| Measure | Limit | Measured |
|---|---|---|
| Triangles drawn in one frame, including the shadow pass | 1,200,000 | 694,388 |
| Draw calls, whole engine, including the shadow pass | 400 | 118 |
| JavaScript, compressed | 350 KB | 193 KB |
| Engine built and ready to draw, development build, one page open | 3 s | 2.7 s |
| First view, production build, software rendering | 3 s | 6.8 s |
| Frame rate | 60 fps | Not measurable without a graphics card |

Phone detail (350,000 triangles) is not built yet. It belongs to phase 7.

## Tests broken on purpose

Each was broken once, seen to fail, and restored.

| Test | What was broken | Date |
|---|---|---|
| 2, clearance volume | Divided by the compression ratio instead of the ratio minus one | 2027-01-01 |
| 5, firing order | Order changed to 1-2-4-3 | 2027-01-01 |
| 11, trust and sources | Source removed from a trust A fact; a trust C torque added | 2027-01-01 |
| 7, valve clearance | Not done. The valves do not exist yet | |

## Next

1. Owner approves the look, or says what to change
2. Phase 2: head, valves, camshafts, timing chain and cam adjuster. Look at SSP 296 pages 8, 12, 16, 17, 25 and 32 first
3. Shorten the build time of the block before more parts are added

## Known problems

- Building the block takes more than half of the start-up time
