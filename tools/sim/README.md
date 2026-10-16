# Late-game sim run (B35 / PLAY-10)

Spec: `src/app/simulation/late-game.spec.ts` (skipped unless opted in). Four variants (both on, no smithing,
no research, neither) x seeds 1-10, target level 150. Constants `LATE_TARGET`, `LATE_SEEDS`, `LATE_MAX_FIGHTS`
are at the top of the spec.

The spec has one `it` per variant x seed (40), each printing a `[LATE]` result line as it finishes, plus a summary in afterAll, so Karma hears from the browser between units (5 min no-activity limit). Measured at seed 1: 1 s (both on / no research), 11 s (no smithing / neither). Expected full run: roughly 10-20 min if later seeds resemble seed 1 (a seed that never reaches L150 runs to maxFights and takes longer).

Full run (run in the background, redirect to a file):

    BALANCE_REPORT=1 npx ng test --watch=false --browsers=ChromeHeadless --include='src/app/simulation/late-game*.spec.ts' 2>&1 | grep "\[LATE\]" > late-game.log

`karma.conf.js` only passes `--balance-report` (from `BALANCE_REPORT`), so the spec accepts that flag too. Always
use `--include`, or the whole suite runs with the balance report on. A dedicated `LATE_GAME_SIM` var needs
`args: process.env.LATE_GAME_SIM ? ["--late-game"] : []` in karma.conf.js (remainder for the PM).

Read the output as described in docs/DEV_REVIEW.md section 3.3.
