# Resume (PM handoff)

Read this first. Project: IdleRPG (Angular 14). Main branch: `master`; the main checkout stays on it (owner, 21 Oct; claude/overhaul was merged in as 7b26636 and is retired).
Gate: `npm test -- --watch=false` (Karma, ChromeHeadless, singleRun), run only in a slot worktree. It writes no log
itself: the PM copies its output to `.jarvis/gate.log` ending `EXIT <code>` and appends a line to
`.jarvis/gate-history.log` (both git-ignored).

## w17 on master (2026-11-14); w18 running. START HERE

- **Main: master = f009fff** (fast_forward of wave/w17, approved; board + resume commit after it). Gate: run 4ec85b3d EXIT 0 at 742ddf9 (f009fff adds board-only commits). An earlier run, f617598a, gave EXIT 1 because slot-5 has no node_modules ('ng' not recognized); use slot-2/3/4 for gates. The station push of master FAILED (403, known station bug), so master is not on GitHub.
- **Goals:** g-audit is done (doneCommit f009fff): docs/audit/2026-11 holds the a2-1..a2-6 reports plus RANKED.md (41 rows: P1 1, P2 20, P3 20; 19 batches = fu-79..fu-97). Q-1..Q-9 are answered by the owner (recorded in the task notes). Open: g-audit-fixes.
- **Wave branch: wave/w18** (merge home slot-5, which has no node_modules). It holds fu-79 (e8de2e9) and fu-90 (f1635d7).
  - Committed, owns-clean, checks NOT yet run: w18/fu-82 (2be5b6d), w18/fu-86-88 (e2b5f76, 5d9d3be), w18/fu-89-93 (13a8df8, d2e4bb4). A check lane runs in slot-3. fu-82, fu-86-88 and fu-89-93 change the UI, so they need before/after shots.
  - Added to w18 by Jarvis (dec_f0074f7c), approved: fu-80, fu-81, fu-83, fu-84, fu-87.
- **Later waves (approved):** w19 fu-85 (after fu-84); w20 fu-92 solo; w21 fu-91 + fu-94; w22 fu-95 solo (quiet machine); w23 fu-97 solo, last. fu-96 dropped (Q-1 chose desktop-only).
- **Paused lanes:** none. **Ready-to-merge:** none.
- **Carry list:** a2-1..a2-7 done (w17, on master).
- **Slots:** slot-1 wave/w16 (merged, no node_modules), slot-2/slot-4 detached (installed), slot-3 check lane (installed), slot-5 wave/w18, slot-6 detached (no node_modules).
- **Leftovers:** branch check/w16-fix-check (parked task w16-fix-check; keep, ask before delete); file .claude/worktrees/handoff-hv-1.md. The station reads master's board, so lanes for w18-only tasks trip the owns-guard warning: check the diffs by hand.

