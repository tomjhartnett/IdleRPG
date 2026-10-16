# Test audit (wave w4, lane a-tests)

Scope: unit tests (Karma/Jasmine, 81 spec files over 101 source files), e2e (Playwright, e2e/), smoke (tools/smoke/run.mjs), gate speed.
Method: one coverage run (`npm test -- --watch=false --code-coverage`), static reading and grep of specs, e2e, smoke, README. No e2e/smoke run.
Base commit: 834a61f (branch lane/a-tests from wave/w4).

## Coverage numbers
The coverage run did NOT complete: Karma reported "Executed 50 of 1379 ... DISCONNECTED (ping timeout)" after 28 s, summary "Unknown% (0/0)". No coverage figures exist; see TEST-1. PM should rerun after the fix.
Spec-to-source file ratio by folder (src/app, non-spec ts / spec files): components 34/28, services 23/26, engine 5/5, models 17/12, utils 5/4, simulation 2/2, data 3/2, pipes 3/1.
Counts: P0 0, P1 3, P2 5, P3 2 (11 findings).

### TEST-1 Coverage run disconnects at spec 51 (browser ping timeout)
- Severity: P1. Category: test / tooling.
- Evidence: run output "Executed 50 of 1379 DISCONNECTED (28.156 secs)", then "Coverage summary Unknown%". The 51st spec is likely in src/app/simulation/balance-report.spec.ts (the log just before the hang is "[BALANCE]" output); that file (209 lines) runs full sim reports inside the default unit run (lines 43-190). Instrumented code makes the long synchronous sim block the Karma socket past the 2 s reconnect window. karma.conf.js sets no browserNoActivityTimeout / browserDisconnectTimeout / pingTimeout. Cause is inferred, not proven.
- Suggestion: move balance-report.spec.ts out of the default run (own tag/config, or skip unless an env flag), and set `browserDisconnectTimeout`/`browserNoActivityTimeout` in karma.conf.js. Add `json-summary` / `lcovonly` coverage reporters so numbers can be read without HTML.
- Size: S. Owner question: no.

### TEST-2 No automated coverage number or threshold exists
- Severity: P2. Category: process.
- Evidence: karma.conf.js:20-26 only emits html + text-summary; the gate does not run `--code-coverage`.
- Suggestion: add a `json-summary` reporter and a per-folder floor (services, engine, utils) once TEST-1 is fixed.
- Size: S. Owner question: yes (threshold: none / report-only / hard floor).

### TEST-3 Balance "report" specs print, they do not assert
- Severity: P2. Category: test.
- Evidence: src/app/simulation/balance-report.spec.ts: 7 `it`, one expect each, all named "prints ..." (lines 43, 63, 85, 110, 147, 173, 186); output is console noise and costs time. Real balance regressions are not caught.
- Suggestion: keep it as a tool (npm script) and put 2-3 asserted invariants (class parity band, wall level floor) in sim-engine.spec.ts using fixed seeds.
- Size: M. Owner question: no.

### TEST-4 Services with logic and no spec: save-load, encounter, loot-feed, game-events, backend-api, combat-math
- Severity: P1 (save-load), P2 (the rest). Category: test.
- Evidence: src/app/services/save-load.service.ts (480 lines, no spec), encounter.service.ts (127), loot-feed.service.ts (46), game-events.service.ts (38), backend-api.service.ts (34); src/app/utils/combat-math.ts (80, no own spec; may be covered indirectly, unverified without coverage). save-migration.spec.ts (24 tests) and save-isolation.spec.ts exist, so migration is covered, but the 480-line load/import path is reached only indirectly via game-save.service.spec.ts.
- Suggestion: add save-load.service.spec.ts (malformed/old JSON import, partial saves, version mismatch) and combat-math.spec.ts (pure, cheap).
- Size: M. Owner question: no.

### TEST-5 Prestige and inventory component specs are a single "should create"
- Severity: P2. Category: test.
- Evidence: src/app/components/prestige-page/prestige-page.component.spec.ts has 1 `it` / 1 expect after ~30 lines of spy setup (lines 8-30); inventory.component.spec.ts likewise 1/1. NO_ERRORS_SCHEMA means template bindings are not checked. Domain math tests are thin: prestige.service.spec.ts 11 tests, offline-progress.service.spec.ts 11, feature-unlock.service.spec.ts 12 (unlock ladder); boundary coverage not verified.
- Suggestion: add boundary tests for prestige XP/paragon thresholds, offline-progress caps (zero, huge elapsed, negative clock skew), and each ladder boundary (level-1, level, level+1). Replace "should create" with a render plus one purchase click.
- Size: M. Owner question: no.

### TEST-6 Time and randomness partly uncontrolled
- Severity: P2. Category: test.
- Evidence: 43 uses of Math.random / Date.now / new Date / setTimeout in specs versus 107 seed / fake-timer / fakeAsync / jasmine.clock uses, so mostly controlled (the sim is seeded). The 43 sites were not individually checked; unmocked Date.now near offline progress is the main flake risk.
- Suggestion: grep the 43 sites and wrap Date.now ones in `jasmine.clock().mockDate`; print the random-order seed in karma.conf.js:12-14.
- Size: S. Owner question: no.

### TEST-7 Tests coupled to implementation, duplicated mock setup
- Severity: P3. Category: test.
- Evidence: 62 `as any` in specs; 361 hits for private / bracket access / `as any` combined. Example: prestige-page spec lines 24-25 stub `paragonPointsSpent` via `as any`. Large `createSpyObj` blocks repeat per component spec; src/app/testing/ holds only tutorial-service.mock.ts.
- Suggestion: shared builders in src/app/testing/ (prestige, combat manager, player); prefer real services with seeded state in service specs.
- Size: M. Owner question: no.

### TEST-8 e2e covers layout only; whole flows have no browser coverage
- Severity: P1. Category: test.
- Evidence: e2e/layout.spec.ts is the only spec (281 lines, about 10 tests: no scroll :39, image cutoff :63, layout shift :103, quest text :132, long text :176, combat log height :223, placement :254, broken images :274). No e2e for new game and class pick, save/load and reload, slot management, import/export, equip/loot, smithing, relics, prestige purchase, offline popup, tutorials. Smoke (tools/smoke/run.mjs, about 2 min) covers new game, 30 s play, reload persistence and page visit, but Smithing/Relics/Prestige are visited "only if unlocked" (run.mjs:167 logs SKIP), so they may never be exercised.
- Suggestion: add a Playwright flow spec reusing the unlock-all setup in e2e/helpers.ts: reload persistence, export/import round trip, one purchase each in prestige and smithing.
- Size: L. Owner question: yes (which flows are worth the run time; keep both Playwright and the CDP smoke, or fold smoke into Playwright).

### TEST-9 e2e relies on fixed waits, no retries
- Severity: P2. Category: test (flake).
- Evidence: 17 `waitForTimeout` in e2e (helpers.ts:35,55,67,72,106; layout.spec.ts:34,49,57,111,178,206,249,257,276 and capture-baseline.mjs), including a 6000 ms sleep at layout.spec.ts:276 and 600 ms inside a loop at :57. Tests look for transient states (fighting / won / recovering) that shrink at 5x fast mode, which the board notes as a source of e2e breakage. playwright.config.ts:14-16: retries 0, workers 1, so one flake fails the run.
- Suggestion: replace waits with `expect.poll` / `waitForFunction` on state (a combat-phase data-test attribute, `img.complete`); allow `retries: 1`.
- Size: M. Owner question: no.

### TEST-10 Gate leaves out e2e and smoke
- Severity: P2. Category: process.
- Evidence: package.json:9-11 scripts test / smoke / e2e are separate; the gate (unit + build) runs no browser checks, so layout and unlock regressions (the ladder broke e2e and smoke earlier, per the board) surface only on a PM run. Smoke about 2 min; e2e per-test timeout 120 s, webServer 300 s (playwright.config.ts:14,22).
- Suggestion: add a "gate:full" script (unit + smoke) for wave merges, e2e per wave; record durations in the resume file.
- Size: S. Owner question: yes (merge-gate time budget: unit only / plus smoke / plus e2e).

### TEST-11 Unit gate time unmeasured
- Severity: P3. Category: process.
- Evidence: 1379 specs; the first 50 ran in 0.98 s, then the run hung about 28 s before disconnecting. A clean total could not be measured (TEST-1).
- Suggestion: after the TEST-1 fix, record the total and per-spec slow list (Karma `reportSlowerThan`).
- Size: S. Owner question: no.

## Not covered
- Real coverage percentages per folder (run failed; rerun `npm test -- --watch=false --code-coverage` after TEST-1, then read coverage/idle-rpg).
- Which of the 43 time/random sites are unseeded; slow-spec timings.
- Per-component list of untested components (28 specs for 34 components, not enumerated).
- e2e and smoke were not run; flake rates unmeasured. Models and data folders not examined.
