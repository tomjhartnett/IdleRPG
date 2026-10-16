# Audit harness (2026-10) - WORK IN PROGRESS

## Harness: not yet done
Lane a-harness was paused by the owner (machine overloaded) before verification and before this README was written in full.

Built and committed (all under `tools/audit/`):
- `serve.mjs` static server with SPA fallback (`node tools/audit/serve.mjs --port N`); tested with fetch, works.
- `lib.mjs` (`openGame({state, viewport, fast, outDir})` -> handle with `goto, shot, resize, setFast, setSpeed, skipTutorials, unlockAll, ev, level, phase, navLabels, consoleErrors, close`). Nav labels: Combat, Journal, Skills, Bestiary, Item Sets, Research Bank, Smithing, Relics, Prestige. There is no Loadouts button (merged into Item Sets).
- `make-states.mjs` regenerates `tools/audit/states/{fresh,early,unlocked,late}.json` in about 50 s (ran OK): fresh = level 2 tutorials on; early = level 12; unlocked = level 12 + all features; late = level 420, 2 reforges, skills/relics/research/prestige populated. Milestone bosses are recorded as beaten to get past walls (they need real power).
- `verify.mjs` self-check (combat shot + page shots per state, 400 px for late).
- `tools/audit/out/` added to .gitignore.

Build used: `npx ng build --configuration development --output-path tools/audit/out/dist` (about 1 minute; dev build chosen because lanes need `window.ng`; differs from players by: dev page route `#/dev`, "Fast (dev)" toggle, unminified code and dev-mode checks).

Still to do:
1. Run `node tools/audit/verify.mjs` and LOOK at shots in `tools/audit/out/verify/` (never run to completion; a lib.mjs bug that made `fresh` try to pick a class on an existing save was just fixed). Check for a welcome-back / offline dialog when loading old saves.
2. Write the full README: verified command list, build/serve/load/capture steps, scratch (`tools/audit/out/<area>/`) and shot (`docs/audit/2026-10/shots/<area>/`, PNG 1366x768, under ~5 MB per area) locations, and the finding format (see the brief) with the "known (overhaul audit)" / "fixed since" rule and the "## Not covered" ending.
