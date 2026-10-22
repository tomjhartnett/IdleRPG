# Resume (PM handoff)

Read this first. Project: IdleRPG (Angular 14). Main branch: `master`; the main checkout stays on it (owner, 21 Oct; claude/overhaul was merged in as 7b26636 and is retired).
Gate: `npm test -- --watch=false` (Karma, ChromeHeadless, singleRun), run only in a slot worktree. It writes no log
itself: the PM copies its output to `.jarvis/gate.log` ending `EXIT <code>` and appends a line to
`.jarvis/gate-history.log` (both git-ignored).

## w15 (g-reforge-cap) ready to merge: wave/w15 (2026-10-21). START HERE

- **Main: master = code 0b902c9** (board/resume commits after it). Last gate on main EXIT 0 at b5a92b3 (w14). Nothing of w15 on master yet.
- **wave/w15** = merged rc-1..rc-8 (rc-5 dropped, grandfather). Head 1a180fb (rc-8c merge 2159643 + master merge); checked out in slot-12. Gate for wave/w15: see the line below (filled when it ends). Push on: push wave/w15 after the gate, never master.
- **Owner answers (binding):** inb_70e19d09 block reforge and rebirth at the cap until a higher-level weapon is equipped; inb_c07f9729 grandfather (existing stars kept, only new ones blocked).
- **Shots:** docs/qa/reforge-cap/before and after (12 each, README.md pairs them). PM opened all 8 non-390 after shots: no errors, overlaps or duplicate text. 390x844 shots show only the app's "needs a wider window" message (app refuses < 900px). tools/audit/reforge-cap/shoot.mjs <outDir> reruns them.
- **Gate:** wave/w15 = 1a180fb (master merged in), gate run 51724e77 EXIT 0 at 1a180fb. NOT pushed: the push of wave/w15 was denied by the permission check (blocker reported); no PR yet.
- **Next:** gate, push, report ready-to-merge; on "merge approved for w15" call fast_forward, then record main gate = wave gate, set goal g-reforge-cap done (doneCommit, changed, tryIt), wave done.
- **Paused lanes:** none. No background jobs. Slots 2, 3 on branches w15/rc-6, w15/rc-8c (merged); slot-11 w14/fu-74; slot-12 wave/w15; all clean. Old slots 1, 4-10 hold old branches (not mine).
- **Leftovers:** .claude/worktrees/fu-48d-shots (orphan, station disk sweep; do not touch). No locks, no broken entries. An `ng serve --port 4210` (pid 4376) runs from the main checkout; not started by this PM.
