# Audit round 2: code, tests and performance delta (a2-6)
- Scope: read-only code health of what w6-w16 changed (combat-manager split, lazy modules, OnPush, tooltip fixes), test gaps, npm audit, build budget, timing.
- Method: wave/w17 at 7ca81b8, read and grep only, plus `npm audit --omit=dev` and `npm audit` (no fix). NOT run: the production build (`npx ng build`), every timing run, the test suite and the gate. The station held heavy work ("pool full", CPU 97%) when the build was first tried, and the brief bars timing while another lane has a browser open. Baseline: docs/audit/2026-10/code-core.md, code-ui.md, perf.md, tests.md and the RANKED.md rows below (audit commit 21d3f9c, 2026-10-15).
- Counts: P0 0, P1 0, P2 2, P3 4 (6 findings). Rows marked "not verified" were not re-read this round (see Not covered).

## Part 1: RANKED.md rows in this area
| Row | Verdict | Evidence |
|---|---|---|
| #3 TEST-1/11 coverage run disconnects, gate time unmeasured | not verified | no test run. Gate time: `.jarvis/gate-history.log` has two lines only, `4f7ec1f EXIT 0 2026-11-14T00:41Z` and `88bbcd6 EXIT 0 2026-11-14T02:14Z`; no duration is logged (AUD-K6) |
| #13 TEST-4 missing specs | partly | `services/save-load.service.spec.ts` now exists; `encounter.service`, `game-events.service`, `loot-feed.service` and `utils/combat-math.ts` still have no spec (loop over `src/app/services/*.ts`) |
| #15 TEST-8 e2e layout only | partly | e2e/ now has flow.spec.ts, hover-sweep.spec.ts, hover-tooltip.spec.ts, inventory-tooltip.spec.ts, new-save.spec.ts besides layout.spec.ts; smoke skip behaviour not checked |
| #16 CODEUI-1 prod deps advisories | still open | `npm audit --omit=dev`: "10 vulnerabilities (6 moderate, 4 high)", fix only by `npm audit fix --force` to @angular/core 22 (breaking). package.json:21 still `@angular/core ^14.2.0`. Full `npm audit` was started but its output ended at the same summary; the dev-only delta was not separated |
| #18 CORE-2/10 applySaveData atomic, validation, size cap | partly | game-save.service.ts:327-345 validates (`prepareSave`), snapshots and restores on failure; save-load.service.ts:536 `MAX_IMPORT_BYTES` cap. Metadata-write-outside-try and migration-failure paths not re-read |
| #19 CORE-8 rebirth contract split | fixed | combat-manager.service.ts:718-731 `performRebirth` now does `resetRunState`, `resetCombatState`, `generateMonster` itself; rebirth-preview.component.ts:122 only calls it |
| #36 CODEUI-3/PERF-3 no OnPush | partly | `OnPush` in 5 of 32 components: fx-banner, inventory-slot, loot-feed, next-goal, wall-advisor (grep). 27 still Default |
| #37 CODEUI-4/5 template calls, no trackBy | partly | 59 `trackBy` against 59 `*ngFor` lines in templates (grep counts per line, so likely all covered). Function calls in bindings and bestiary getters not re-read |
| #38 CODEUI-6/PERF-1 bundle, no lazy routes | partly | lazy: lazy/lazy-pages.ts:11-16 loads prestige, relics, smithing, journal, research (and dev, dev-loader.ts / dev-loader.prod.ts swapped by angular.json fileReplacements) through dynamic import. Budget angular.json:38-49 is now initial 1mb warn and 1mb error, component CSS 4kb warn / 8kb error. Real chunk sizes and warnings TODO: build not run |
| #39 PERF-2 main thread busy | not verified | timing pending, table below |
| #40 TEST-9 e2e fixed waits, no retries | partly | e2e/playwright.config.ts:16 `retries: 1`; `waitForTimeout` count in e2e/ is 23 (was 17), see AUD-K2 |
| #55 CORE-5 reinforcement carry-over docs | still open | docs/GAME_OVERVIEW.md:142 still says "the reinforcement level carries to the new item"; code not re-read |
| #56 CODEUI-2 Material/CDK 13 vs core 14 | fixed | package.json:18,23 cdk and material `~14.2` |
| #57 TEST-2 no coverage number | partly | package.json:10 `test:coverage` script; a threshold in karma.conf.js not seen |
| #80 CODEUI-7 css hygiene | partly | `!important`: 16 (was 28); no 4-digit z-index left (grep); 185 hex colour literals (was 178 hard-coded colours, different counting) |
| #89 CORE-7 god services | partly | combat-manager.service.ts 749 lines (was 942), with specs split into combat-manager-catchup, -content, -rested-loot, -rewards; engine/ holds fight-engine, rewards, economy, abilities, zones. player-management.service.ts 831 (was 921) |
| #92 CORE-9 etc. dead code | partly | no `stat-curves`, `seeded-random`, `memoization`, tag-modifier or smithing model files in utils/ or models/; loadout.model.ts remains (Q-2) and the game-save.service.ts:377 `TODO: Full implementation` stub remains |
| #97 CORE-16 run history unbounded | partly | run-history.service.ts:45,161 caps at 100 records; "stored twice" not re-checked |
| #100 CODEUI-9 no linter | still open | no eslint entry in package.json (grep) |
| #112 SHELL-12 dev route gating | fixed | app-routing.module.ts:9 adds `dev` only when `!environment.production`; prod build swaps in dev-loader.prod.ts |
| #131 PERF-4 fonts from gstatic | fixed | src/index.html:9 loads `assets/fonts/fonts.css` (local) |
| #132 CORE-15 Math.random direct | regressed | 46 non-spec uses (was 36), AUD-K3 |
| #135 TEST-7 tests coupled, `as any` | regressed | 113 `as any` in specs (was 62), AUD-K5 |
| #58, #59, #79, #81-#83, #93-#95, #99, #133, #134 | not verified | not re-read this round |

## Timing and build (run 2026-11-14, dev build, 1366x768 headless, `late` preset; machine CPU 71% before and 100% after, so not a quiet machine: numbers are upper bounds; no regression vs 2026-10)
| Measure | Baseline 2026-10 | Now |
|---|---|---|
| Main thread per 100 ms tick, 1x | 24 ms (242 ms/s) | 17.7 ms (177 ms/s; script 44, layout 10, style 16 ms/s) |
| Main thread per 100 ms tick, 5x | 40 ms (400 ms/s) | 29.9 ms (299 ms/s; script 73, layout 22, style 36 ms/s) |
| DOM nodes after 30 s, 5x | 2766 | 378 (370 at 1x); not comparable with 2766: the driver sits on the default `late` view, the 2026-10 count was a busier screen |
| Prod initial bundle (main/total) | 894.5 kB / 985 kB | 886.82 kB main (204 kB transferred) / 1003.64 kB initial total (225.82 kB transferred); no initial budget warning (1mb = 1048.6 kB, about 45 kB headroom) |
| Lazy chunk sizes, build warnings | none / 19 CSS warnings | lazy: smithing 13.04 kB, relic page 11.35 kB, research bank 9.68 kB, two shared chunks 22.8 and 21.4 kB, 5 module stubs about 345 B. 10 component CSS warnings over 4 kB (main-menu 6.63, header 6.05, combat-display 5.93, prestige 5.72, journal 5.17, set-conversion 4.57, rebirth-preview 4.52, dev-page 4.50, bestiary 4.22, tutorial 4.16), 0 errors; 2 NG8107 (inventory-slot.html:2 `item?.`); unused-in-compilation files set-power.ts and loadout.model.ts |
| Load (slot screen, header after Enter) | 302 ms / 663 ms | not measured (2026-10 load.mjs is gone, no load driver in owns) |
| Gate run time | unmeasured | not logged (AUD-K6) |

## Part 2: Findings
### AUD-K1 Three services and three components still have no spec
- Severity: P2
- Category: code
- Evidence: no `.spec.ts` beside services/encounter.service.ts, game-events.service.ts, loot-feed.service.ts, nor beside components encounter-panel, achievement-toast, tutorial-overlay (shell loop over `*.ts` without a sibling spec); utils/combat-math.ts has none either. Carried from #13, widened to components.
- Suggestion: specs for the loot feed cap and event bus first, then the tutorial overlay step flow.
- Size: M
- Owner question: no

### AUD-K2 e2e fixed waits grew from 17 to 23
- Severity: P2 (flake source)
- Category: code
- Evidence: `grep -rn waitForTimeout e2e | wc -l` gives 23; e2e/playwright.config.ts:16 has `retries: 1`, which hides rather than removes them.
- Suggestion: replace waits with `expect.poll` or locator waits, in the newer hover specs first.
- Size: M
- Owner question: no

### AUD-K3 Direct Math.random calls rose from 36 to 46
- Severity: P3
- Category: code
- Evidence: `grep -rn "Math.random" src/app --include=*.ts` excluding specs: 46 hits. Makes sims and specs non-repeatable (CORE-15).
- Suggestion: route through one injectable rng used by the new code first.
- Size: M
- Owner question: no

### AUD-K4 Lazy page loader is stringly typed
- Severity: P3
- Category: code
- Evidence: lazy/lazy-pages.ts:8-9 picks the module and component with `(m as any)[mk]` and class names as strings ('PrestigeModule'); a rename compiles and fails at first visit.
- Suggestion: pass the class through a typed callback: `import(...).then(m => m.PrestigeModule)`.
- Size: S
- Owner question: no

### AUD-K5 `as any` in specs went from 62 to 113
- Severity: P3
- Category: code
- Evidence: `grep -c "as any"` summed over all `*.spec.ts` = 113. Specs are tied to private members (TEST-7).
- Suggestion: shared typed mock factories in src/app/testing/.
- Size: M
- Owner question: no

### AUD-K6 Gate log records no duration
- Severity: P3
- Category: code
- Evidence: .jarvis/gate-history.log lines are `<sha> EXIT 0 <time> sig=...`; two entries 1 h 33 min apart cannot give the run time.
- Suggestion: add start and end seconds to each line.
- Size: S
- Owner question: no

## Not covered
- Production build, bundle size, budget warnings, lazy chunk sizes: not run (heavy hold).
- All timing (CPU per tick, load time, memory): driver written (drivers/timing.mjs), not run.
- Test suite, coverage, gate: never run, as briefed.
- Rows marked "not verified" in Part 1; full `npm audit` dev-only breakdown.
- Function calls in templates, OnPush correctness (no run), hover/tooltip fixes beyond the e2e file list.
