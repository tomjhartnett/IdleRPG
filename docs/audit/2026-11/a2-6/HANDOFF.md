# a2-6 handoff
Built: docs/audit/2026-11/a2-6/README.md (Part 1 about 30 rows, Part 2 AUD-K1..K6, Not covered), drivers/timing.mjs.
Findings: P0 0, P1 0, P2 2, P3 4.
Issues: prod build now run (numbers in README timing table). The dev build plus timing run was refused by the station ("pool full", CPU 97%), so CPU, DOM and load rows stay TODO; run steps 2 and 3 below. Shell hook also blocks `>` redirects and `&` in lane shells (use Edit/Write).
Files touched outside my paths: none (tools/audit/out/ untouched in the end; a stray empty build dir may exist, git-ignored).
Not done, commands for the PM (one at a time, nothing else heavy running):
1. `npx ng build --output-path tools/audit/out/prod 2>&1 | tail -45` (about 1 min): fill the bundle and warning rows of the README table.
2. `npx ng build --configuration development --output-path tools/audit/out/dist` then `node docs/audit/2026-11/a2-6/drivers/timing.mjs` (about 2.5 min, 1x then 5x, 30 s windows): fill the CPU and DOM rows.
3. Load time: reuse tools/audit/out/perf/load.mjs from 2026-10 if still present (git-ignored, may be gone).
Test state: no tests run. npm audit: --omit=dev 10 vulnerabilities (6 moderate, 4 high); full audit output matched.
Background jobs: all finished; none left.
