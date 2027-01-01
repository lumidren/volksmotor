# Progress

## Commands

| Command | What it does |
|---|---|
| `npm ci` | Install the pinned packages |
| `npm run dev` | Start the site for development |
| `npm run check` | Types, lint, tests, build, size limits, private-file and outside-request checks |

## Done

- Project setup with pinned versions and one check command
- Fact format with trust rules that are tested
- Piston, rod, cam, chain and firing-order maths, with tests

## Next

- Phase 0: open the sources, research the missing data, fill in `facts.ts`
- Phase 1: look test. Needs the drawings in SSP 296 first

## Tests broken on purpose

Each was broken once, seen to fail, and restored.

| Test | What was broken | Date |
|---|---|---|
| 2, clearance volume | Divided by the compression ratio instead of the ratio minus one | 2027-01-01 |
| 5, firing order | Order changed to 1-2-4-3 | 2027-01-01 |
| 11, trust and sources | Source removed from a trust A fact; a trust C torque added | 2027-01-01 |
| 7, valve clearance | Not done. The valves do not exist yet | |
