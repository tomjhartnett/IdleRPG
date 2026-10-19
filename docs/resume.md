# Resume (PM handoff)

Read this first. Project: IdleRPG (Angular 14). Main branch: `master`. Work branch: `claude/overhaul`.
Gate: `npm test -- --watch=false` (Karma, ChromeHeadless, singleRun), run only in a slot worktree. It writes no log
itself: the PM copies its output to `.jarvis/gate.log` ending `EXIT <code>` and appends a line to
`.jarvis/gate-history.log` (both git-ignored).

## wave/w11 ready-to-merge (2026-10-19). START HERE

- **Main: master = ccc0e37 (w10)**, gate EXIT 0 at ccc0e37.
- **wave/w11** (slot-4), cut from ccc0e37, code head ee8ae47: fu-51, fu-66, fu-47, fu-69, fu-62, fu-70, fu-71, fu-68.
  Gate at ee8ae47: `EXIT 0` (1417 SUCCESS, 47 skipped); full e2e 81/81 at retries 0. This resume commit (docs only)
  sits on top and is re-gated before the ready-to-merge report.
- e2e regression found at the redeploy stop (flow:19, layout:104 at 1280x720) was fu-47's header mute button
  overflowing the nav; fu-71 tightens the nav at <=1399px. fu-68 (combat loop and audio poll outside the zone)
  re-checked 66/66 flow+layout, then merged.
- Evidence (before/after shots): .claude/worktrees/fu-69-sheets, regress-1k/shots, fu-62-shots, fu-71-shots.
  Kept until w11 merges, then listed for the owner to delete (with icon-probe, fu-48d-shots).
- **w12**: wave/w12 cut from ee8ae47. fu-48d (slot-11, branch w12/fu-48d 4e77950): z-index and colour tokens,
  tooltip inline style to css; no !important removed (none provable safe), template refactors skipped. Checks
  (shots, specs, e2e) running in a check lane. After w11 is on main: merge wave/w11 into wave/w12.
- Push off.
