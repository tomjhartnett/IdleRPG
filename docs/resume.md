# Resume (PM handoff)

Read this first. Project: IdleRPG (Angular 14). Main branch: `master`. Work branch: `claude/overhaul`.
Gate: `npm test -- --watch=false` (Karma, ChromeHeadless, singleRun), run only in a slot worktree. It writes no log
itself: the PM copies its output to `.jarvis/gate.log` ending `EXIT <code>` and appends a line to
`.jarvis/gate-history.log` (both git-ignored).

## STOPPED (owner pause point), 2026-10-19: w11 on main; w12 fu-48d paused. START HERE

- **Main: master = e29d9c5 (w11)**, gate EXIT 0 at e29d9c5 (1417 SUCCESS, 47 skipped); e2e 81/81 at ee8ae47 (code
  head; e29d9c5 adds docs only). w11 wave-done reported and checked by Jarvis.
- **wave/w12 = e29d9c5** (slot-4, clean), = master. No lane merged yet. Not gated (nothing to gate).
- **Paused lane: fu-48d** (board: parked; resumable) slot-11 clean, branch w12/fu-48d = 4e77950 (5d0fa27 z-index +
  colour tokens and tooltip inline style to css; 4e77950 slate colour tokens + comments on kept !important). Based on
  ee8ae47 (wave/w12 then; e29d9c5 differs by docs only). Not done: !important removal (lane: none provable safe),
  template refactors (skipped). Checks at 4e77950: specs 60/60; 16 before/after shots in .claude/worktrees/fu-48d-shots/
  (no visible diff); **e2e 79/81, FAIL at 1280x720: layout.spec.ts:40 (page scrollWidth 1322 vs innerWidth 1280) and
  layout.spec.ts:177**, not rerun alone. w11 passed both, so likely fu-48d's header.component.css edits undo fu-71's
  <=1399px nav tightening (specificity/order). Next: lane in slot-11 to diff header css vs wave/w12, fix, rerun e2e
  (commands in fu-48d-shots/HANDOFF.md), then merge into wave/w12, gate, ready-to-merge with the shots. Remaining
  !important/template work: propose as a follow-up.
- Ready-to-merge: none pending. Nothing running (no node/chrome from IdleRPG, ports 4614-4618 free).
- Leftovers: kept fu-48d-shots (.claude/worktrees) and C:/Users/tomjh/scratch-fu48d (w12 evidence). Approved w11
  deletes done (fu-62-shots, fu-69-sheets, fu-71-shots, icon-probe, regress-1k, scratch-fu62, scratch-fu71,
  scratch-w11-e2e.log). ~70 loose old logs/handoffs in .claude/worktrees/ (e2e-*.log, smoke*.log, handoff-fu-*.md,
  ...) untouched. 12 slots registered, no broken entries or locks. Not mine: scratch-menu.log. Push off.
- Slots: slot-4 wave/w12, slot-11 w12/fu-48d, slot-2 w11/fu-68, slot-12 detached ee8ae47; others as before (slot-7
  refuses git switch by hook). Gate: `npm test -- --watch=false` via Bash with a Windows path (`cd C:/Users/...`);
  run_gate/fast_forward station tools return 409 (not implemented).
