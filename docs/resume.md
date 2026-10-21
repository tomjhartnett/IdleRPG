# Resume (PM handoff)

Read this first. Project: IdleRPG (Angular 14). Main branch: `master`. Work branch: `claude/overhaul`.
Gate: `npm test -- --watch=false` (Karma, ChromeHeadless, singleRun), run only in a slot worktree. It writes no log
itself: the PM copies its output to `.jarvis/gate.log` ending `EXIT <code>` and appends a line to
`.jarvis/gate-history.log` (both git-ignored).

## w12 ON MAIN, w13 running (2026-10-21). START HERE

- **Main: master = 3288720 (w12)**, fast-forwarded from e29d9c5 with `git fetch . wave/w12:master` (fast_forward tool 409:
  main checkout is on claude/overhaul; Jarvis dec_4f5c239f chose this). Gate EXIT 0 at 328872045b5d (run e1d85713,
  Karma). Full e2e at 3288720: 85 passed, 8 skipped, EXIT 0. Goals [[IdleRPG:g-stuck-tooltip]] and [[IdleRPG:g-odds-wrap]] done.
- **wave/w13** (cut from 3288720) = b75d7ff, checked out in slot-12. Merged: fu-48d (tokens only; Karma 1426/1473 OK, layout.spec 57/57).
  Running: fu-73 (slot-2, w13/fu-73, achievement toast; owns journal/achievement-toast.component.ts; shots in Temp/fu73).
  w13 gate after fu-73 merges.
- **w14** (cut from wave/w13 after its gate): fu-72 running early in slot-3 on w14/fu-72 (from wave/w13 b75d7ff; merge
  wave/w14 in before merging), shots in Temp/fu72. fu-74 approved (owns per dec_0c2c1bf9), not started. Gate fu-72+fu-74
  together; shots of combat page (incl 900px), header, skills, bestiary, set conversion, tutorial, rebirth preview.
- Owner limit lifted: up to 6 lanes per PM (inb_32553cdd). Check free memory (>10%) before heavy runs.
- Survey tool: tools/audit/odds-wrap/survey.mjs (per-fight timeout, watchdog). Known gap: does not claim prize panels (stalls).
- Leftovers: .claude/worktrees/fu-48d-shots (orphan; owner deleting via station, inb_5b8aeeb3; delete lane was denied by the
  permission classifier; leave it). slot-1 detached at 0248bff. Not mine: scratch-menu.log. Push off.
