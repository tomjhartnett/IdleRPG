# cs-1: char select re-verify (og_dd223ae6)

Commit tested: c863040 (wave/w16 merged, fast-forward), `ng serve` on 127.0.0.1:4512, headless Chrome, fresh context per run.
Script: `node docs/qa/char-select/check.mjs` (needs ng serve on 4512). Raw results: results.json.

Per run: new save (empty storage), slot 1, scrollIntoViewIfNeeded on Choose, check it sits inside the viewport, click, wait for app-header and app-combat-page, 3 s of combat, longtask observer.

| size | Warrior | Rogue | Mage | longtask max | console errors |
|---|---|---|---|---|---|
| 390x844 | n/a | n/a | n/a | n/a | 0 |
| 1280x720 | PASS | PASS | PASS | 499 ms | 0 |
| 1366x650 | PASS | PASS | PASS | 431 ms | 0 |
| 1366x768 | PASS | PASS | PASS | 504 ms | 0 |
| 1920x1080 | PASS | PASS | PASS | 459 ms | 0 |
| 2560x1440 | PASS | PASS | PASS | 462 ms | 0 |

390x844: the app shows "This game needs a wider window ... at least 900 px" by design, so there is no class select to test. Not a freeze.
Long-task max over all runs: 504 ms (limit 1 s). Nothing reproduced.

E2E `new-save`: NOT RUN (station lag hold, "pool full" on the heavy lease). Run:
`E2E_PORT=4513 npx playwright test -c e2e/playwright.config.ts new-save --retries=0`
(4512 is held by a leftover ng serve, see handoff.)

## e2e new-save

Command: `E2E_PORT=4513 npx playwright test -c e2e/playwright.config.ts new-save --retries=0 --reporter=line`

Result: `9 passed (2.7m)`. No failing tests.

Shots (shots/): select-<size>.png (Choose visible after scroll; 390x844 shows the width message), combat-<size>.png (combat started; the tutorial popup is expected on a new save).
