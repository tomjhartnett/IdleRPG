# Resume (PM handoff)

Read this first. Project: IdleRPG (Angular 14). Main branch: `master`; the main checkout stays on it (owner, 21 Oct; claude/overhaul was merged in as 7b26636 and is retired).
Gate: `npm test -- --watch=false` (Karma, ChromeHeadless, singleRun), run only in a slot worktree. It writes no log
itself: the PM copies its output to `.jarvis/gate.log` ending `EXIT <code>` and appends a line to
`.jarvis/gate-history.log` (both git-ignored).

## STOPPED (graceful redeploy stop 22f6e73, timed out), 2026-10-21. START HERE

1. **FIRST: [[IdleRPG:fu-73]] failed its shot check.** w13/fu-73 = 093b7e3 (slot-2, clean, not merged) moves the
   achievement toast to the bottom-left above 1100px. At 1280x720 and 1920x1080 it then covers the Reforge button and
   the bottom of the stats column. It is clear of the odds row at every size. Rework the placement (e.g. top-right under
   the header bar, or bottom-right kept above the encounter rating row), reshoot (script and shots in Temp/fu73, the
   lane's handoff .claude/worktrees/handoff-fu-73.md) and open every shot. Then merge into wave/w13 and run the w13 gate.
- **Main: master = 3288720 (w12)**, gate EXIT 0 at 328872045b5d (run e1d85713); e2e 85 passed. wave-done reported.
- **wave/w13 = b75d7ff** (slot-12 has it checked out): fu-48d merged (Karma 1426/1473 OK, layout.spec 57/57). Not gated.
  fu-73 is still to merge (see 1).
- **Paused lane: fu-72 (w14)**, slot-3, branch w14/fu-72 (from wave/w13 b75d7ff); WIP commit 09d04f5 (PM-made; the lane got the stop order
  mid-run). Handoff .claude/worktrees/handoff-fu-72.md, shots Temp/fu72.
  Relaunch it in slot-3 from its WIP. It merges only into wave/w14, which is cut from wave/w13 after the w13 gate (Jarvis).
- **fu-74 (w14)**: approved, owns per dec_0c2c1bf9, not started. Gate fu-72 + fu-74 together; before/after shots of the
  combat page (incl 900px), header, skills, bestiary, set conversion, tutorial and rebirth preview, each opened by eye.
- Up to 6 lanes per PM (inb_32553cdd). Free memory fell to 3% this session: check it (>10%) before heavy runs.
- fast_forward: the main checkout is on master since 21 Oct, so the station tool works again (the old 409 was the
  overhaul checkout). Board and resume commits now go on master.
- Leftovers: .claude/worktrees/fu-48d-shots (orphan; the owner puts it in the station disk sweep; do not touch). slot-1
  detached at 0248bff. ~70 loose old logs/handoffs in .claude/worktrees/. Not mine: scratch-menu.log. Push off.
