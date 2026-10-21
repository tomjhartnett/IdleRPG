# Resume (PM handoff)

Read this first. Project: IdleRPG (Angular 14). Main branch: `master`; the main checkout stays on it (owner, 21 Oct; claude/overhaul was merged in as 7b26636 and is retired).
Gate: `npm test -- --watch=false` (Karma, ChromeHeadless, singleRun), run only in a slot worktree. It writes no log
itself: the PM copies its output to `.jarvis/gate.log` ending `EXIT <code>` and appends a line to
`.jarvis/gate-history.log` (both git-ignored).

## w14 READY TO MERGE (2026-10-21). START HERE

- **Main: master = 2cd616a** (board commits only; code = ad45c92, w13). **wave/w14** holds fu-72, fu-74, fu-75 merged (25d8a72, 506ca21, bc4bbc2) plus master merged. Gate EXIT 0 at b5a92b343b4f30d6431c1332673c347d2851cc0e (run 29c11223); e2e layout.spec on the same commit: 57 passed (slot-3, detached). One docs-only commit (board + this file) follows on wave/w14; the gate is re-run on it before ready-to-merge (result in the last line of this block).
- Not pushed: the permission check denies wave-branch pushes (do not retry), so no PR.
- fu-72: stacked layout at 900-1100px (grid rows auto, hosts height auto, and .game-container scrolls inside itself at 900-1100px because html/body are overflow:hidden there). Shots Temp/fu72/after2 and after3 opened: no overlap, "(45.35 DPS)" visible, bottom reachable.
- fu-74: removed !important in header (9), bestiary (1), skills (4) and the styles.css app-root rule; 2 inline styles in set-conversion moved to classes. 3 !important kept in the <900px layout block plus the reduced-motion rule, commented. Skills and bestiary panels are locked in the demo save, so verified by specificity only.
- fu-75: FX banner anchored `bottom: 8px` in combat-display.component.css. Names and combat log are never covered. Known trade-off: at 1280x720 and in the 900 stack it briefly covers the filter panel's Prioritise row; at 1920, 2560 and 1280x1000 it sits in empty space.
- Goal g-audit is left open on the board (Jarvis decides after the merge).
- Slots: slot-2 (w14/fu-75), slot-3 (detached b5a92b3), slot-11 (w14/fu-74), slot-12 (wave/w14); all clean, no background jobs.
- Leftovers: .claude/worktrees/fu-48d-shots (orphan, station disk sweep; do not touch). About 70 loose old logs and handoffs in .claude/worktrees/. No locks, no broken entries.
- Next: after "merge approved for w14": fast_forward, set wave w14 done on master, report wave-done (record the gate EXIT line and commit).
