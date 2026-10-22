# Resume (PM handoff)

Read this first. Project: IdleRPG (Angular 14). Main branch: `master`; the main checkout stays on it (owner, 21 Oct; claude/overhaul was merged in as 7b26636 and is retired).
Gate: `npm test -- --watch=false` (Karma, ChromeHeadless, singleRun), run only in a slot worktree. It writes no log
itself: the PM copies its output to `.jarvis/gate.log` ending `EXIT <code>` and appends a line to
`.jarvis/gate-history.log` (both git-ignored).

## w15 (g-reforge-cap) stopped for station spin-down (2026-10-21). START HERE

- **Main: master = code 0b902c9** (board/resume commits after it). Last gate on main EXIT 0 at b5a92b3 (w14). Nothing of w15 on master. Push denied by the permission check (known, Jarvis: no PR, no retry).
- **wave/w15 = 1a180fb**, gate run 51724e77 EXIT 0 at 1a180fb (master merged in; rc-1..rc-4, rc-6..rc-8 merged, rc-5 dropped). Checked out in slot-12, clean. A ready-to-merge report for 1a180fb was sent, then Jarvis filed dec_4b110bd0: **w15 is NOT approved yet; two modal fixes first** (below). The 1a180fb gate is superseded once those land.
- **dec_4b110bd0, left to do (in order):** (a) paused lane: branch **w15/rc-4c in slot-3**, one WIP commit 76328d8 on wave/w15 (html, ts, spec edited; tests and tsc NOT re-run after the last getter fix; earlier karma run executed 0 tests on a TS error; check that playerSet is public on PlayerManagementService). Relaunch it in slot-3 from its handoff .claude/worktrees/handoff-rc-4c.md: run ng test (rebirth-preview) + tsc, commit rc-4. Fixes wanted: (1) capped modal shows the weapon once with "No change: star cap reached", no projected gain / DPS comparison; (2) weapon stars above the cap say "above its star cap (stars kept), equip a higher-level weapon", at the cap keep "at its star cap". (b) reshoot docs/qa/reforge-cap/after (node tools/audit/reforge-cap/shoot.mjs docs/qa/reforge-cap/after), PM opens all 8 non-390 PNGs, README pairs/Observations updated, commit rc-8. (c) merge w15/rc-4c into wave/w15 (merge_lane, slot-12), merge master in if it moved, re-gate with run_gate (new commit), commit this resume line naming wave/w15 and the EXIT, report ready-to-merge again (no PR; push denied). On "merge approved for w15": fast_forward, record the gate as main gate, set g-reforge-cap done (doneCommit = gated wave commit, changed, tryIt), wave w15 done.
- **Board:** rc-1..rc-4, rc-6..rc-8 done, rc-5 dropped; w15 running; goal g-reforge-cap open.
- **Slots:** slot-3 w15/rc-4c (WIP, clean), slot-2 w15/rc-6 (merged, clean), slot-11 w14/fu-74, slot-12 wave/w15 (clean). Old slots 1, 4-10 hold old branches (not mine). No background jobs of mine (a stray python pid 13772 from a lane was stopped earlier).
- **Leftovers:** .claude/worktrees/fu-48d-shots (orphan, station disk sweep; do not touch). No locks, no broken entries. An `ng serve --port 4210` (pid 4376) runs from the main checkout; not started by this PM.
