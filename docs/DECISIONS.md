# Decisions

| Date | Decision | Reason | Source |
|---|---|---|---|
| 2027-01-01 | TypeScript 6.0.3, not 7.1.2 | `typescript-eslint` 8.79.0 supports TypeScript below 6.1 only | npm registry |
| 2027-01-01 | `three-bvh-csg` 0.0.19 with `three-mesh-bvh` 0.10.1 (MIT) | Castings need real bores and passages cut out of solid walls | https://github.com/gkjohnson/three-bvh-csg |
| 2027-01-01 | Relative asset paths (`base: './'`) | The built site works under any sub-path | https://vite.dev/config/shared-options.html#base |
| 2027-01-01 | Chain positions are calculated from the crank angle, never added up frame by frame | Nothing can drift | |
| 2027-01-01 | Work is pushed to the branch `build` only | Owner's instruction. `main` and GitHub Pages wait for approval | |
