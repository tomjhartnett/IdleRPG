# Resume (PM handoff)

Read this first. Project: IdleRPG (Angular 14). Main branch: `master`; the main checkout stays on it (owner, 21 Oct; claude/overhaul was merged in as 7b26636 and is retired).
Gate: `npm test -- --watch=false` (Karma, ChromeHeadless, singleRun), run only in a slot worktree. It writes no log
itself: the PM copies its output to `.jarvis/gate.log` ending `EXIT <code>` and appends a line to
`.jarvis/gate-history.log` (both git-ignored).

## w14 DONE, on master (2026-10-21). START HERE

- **Main: master = 0b902c9** (fast-forwarded from wave/w14; pushed by the station). Code commit gated: EXIT 0 at b5a92b343b4f30d6431c1332673c347d2851cc0e (run 29c11223); docs-only tip 482406b EXIT 0 (run 05927396); e2e layout.spec 57 passed. Code on master = w14 (fu-72, fu-74, fu-75).
- Board: w14 done; fu-72, fu-74, fu-75 done. Goal g-audit left open (Jarvis decides). No other approved work.
- Known trade-off (fu-75): the FX banner briefly covers the filter panel's Prioritise row at 1280x720 and in the 900 stack.
- Slots: slot-2 (w14/fu-75), slot-3 (detached b5a92b3), slot-11 (w14/fu-74), slot-12 (wave/w14); all clean, no background jobs. Old slots 4-10 still hold old branches (not mine to remove).
- Leftovers: .claude/worktrees/fu-48d-shots (orphan, station disk sweep; do not touch). About 70 loose old logs and handoffs in .claude/worktrees/. No locks, no broken entries.
- Next: nothing queued; wait for the next job.
