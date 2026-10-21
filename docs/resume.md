# Resume (PM handoff)

Read this first. Project: IdleRPG (Angular 14). Main branch: `master`. Work branch: `claude/overhaul`.
Gate: `npm test -- --watch=false` (Karma, ChromeHeadless, singleRun), run only in a slot worktree. It writes no log
itself: the PM copies its output to `.jarvis/gate.log` ending `EXIT <code>` and appends a line to
`.jarvis/gate-history.log` (both git-ignored).

## STOPPED (graceful redeploy stop 7de6347), 2026-10-20: two owner goals broken down; no lane started. START HERE

- **Main: master = e29d9c5 (w11)**, gate EXIT 0 at e29d9c5 (1417 SUCCESS, 47 skipped). Unchanged this session.
- **Wave branch: wave/w12 = e29d9c5** (slot-4, clean), = master. Nothing merged, not gated.
- **Owner goal [[IdleRPG:g-stuck-tooltip]] (og_26f34ee4, stuck item tooltip): tt-1..tt-6 APPROVED** (Jarvis
  dec_98b973bc), in w12 ahead of fu-48d. Order: tt-1 (repro e2e, must FAIL on e29d9c5), then tt-2+tt-3+tt-4 in one
  lane (one commit each), then tt-5, then tt-6 (before/after proof, docs/qa/stuck-tooltip.md; these are the merge
  item's before/after evidence), then the gate. One lane at a time. Root cause and why fu-46/fu-63/fu-64 missed it: in
  the tt-1 board notes (focusin re-fires on window refocus after a click; no window blur handler).
- **Owner goal [[IdleRPG:g-odds-wrap]] (og_c864af27, "Your odds" wraps): od-1..od-3 PROPOSED**, breakdown reported
  as its own "breakdown ready"; wait for approval and the layout choice (recommended: Your odds always on its own row).
- **Next (fresh PM): launch tt-1 first** (no lane was started; nothing to resume). Free clean slots with node_modules:
  slot-2 (w11/fu-68, merged), slot-12 (detached ee8ae47). Branch w12/tt-1 from wave/w12. Commit a resume line naming
  wave/w12 before ready-to-merge.
- **Parked: fu-48d** (slot-11, w12/fu-48d = 4e77950; e2e 79/81, layout.spec.ts:40 and :177 fail at 1280x720). Runs
  after the owner tasks; moves to w13 if not fixed by w12 gate time. Details in docs/resume-archive.md (2026-10-19).
- Ready-to-merge: none. Nothing running (no lane, no background job). Push off.
- Leftovers: fu-48d-shots (orphan folder in .claude/worktrees, kept as w12 evidence), C:/Users/tomjh/scratch-fu48d,
  ~70 loose old logs/handoffs in .claude/worktrees/. 12 slots registered, no broken entries or locks. Not mine:
  scratch-menu.log. Slot notes: slot-7 refuses git switch by hook.
