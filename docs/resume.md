# Resume (PM handoff)

Read this first. Project: IdleRPG (Angular 14). Main branch: `master`. Work branch: `claude/overhaul`.
Gate: `npm test -- --watch=false` (Karma, ChromeHeadless, singleRun), run only in a slot worktree. It writes no log
itself: the PM copies its output to `.jarvis/gate.log` ending `EXIT <code>` and appends a line to
`.jarvis/gate-history.log` (both git-ignored).

## w11 on main; w12 running (2026-10-19). START HERE

- **Main: master = e29d9c5 (w11)**, fast-forwarded from ccc0e37 after Jarvis "merge approved for w11". Gate EXIT 0 at
  e29d9c5 (1417 SUCCESS, 47 skipped; same commit gated on wave/w11). Full e2e 81/81 at ee8ae47 (code head; e29d9c5
  adds docs/resume.md only).
- w11 tasks: fu-51, fu-66, fu-47, fu-69, fu-62, fu-70, fu-71 (fu-47 mute button overflowed the header at 1280; nav
  tightened at <=1399px), fu-68 (combat loop and audio poll outside the zone).
- **wave/w12 = e29d9c5** (slot-4), cut from ee8ae47, master merged in (ff). Running: fu-48d, branch w12/fu-48d 4e77950
  in slot-11 (z-index + colour tokens, tooltip inline style to css; no !important removed, none provable safe;
  template refactors skipped). A Sonnet check lane is taking before/after shots (.claude/worktrees/fu-48d-shots/,
  script C:/Users/tomjh/scratch-fu48d/shoot.mjs), specs and full e2e. Then: merge into wave/w12, gate, ready-to-merge.
- Leftovers: shot folders fu-48d-shots, fu-62-shots, fu-69-sheets, fu-71-shots, icon-probe, regress-1k (Jarvis lists
  them for owner delete now that w11 merged); outside repo C:/Users/tomjh/scratch-fu62, scratch-fu71, scratch-fu48d,
  scratch-w11-e2e.log. Not mine: scratch-menu.log. Push off.
- Slots: slot-4 wave/w12, slot-11 w12/fu-48d, slot-2 w11/fu-68, slot-12 detached ee8ae47; others as before (slot-7
  refuses git switch by hook).
