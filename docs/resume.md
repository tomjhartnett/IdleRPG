# Resume (PM handoff)

Read this first. Project: IdleRPG (Angular 14). Main branch: `master`; the main checkout stays on it (owner, 21 Oct; claude/overhaul was merged in as 7b26636 and is retired).
Gate: `npm test -- --watch=false` (Karma, ChromeHeadless, singleRun), run only in a slot worktree. It writes no log
itself: the PM copies its output to `.jarvis/gate.log` ending `EXIT <code>` and appends a line to
`.jarvis/gate-history.log` (both git-ignored).

## w16 (hover bugs + char select + demo.json) merged to master (2026-11-13). START HERE

- **Main: master = 88bbcd6** (fast_forward of wave/w16, approved; board commit after it). Main gate: run ecf3515b EXIT 0 at 88bbcd6 (also adb8606d EXIT 0 at 4f7ec1f). Station push of master FAILED: 403 permission denied to tomjhartnett/IdleRPG (reported to Jarvis). Goals g-hover-focus, g-hover-swap, g-charselect-freeze done (doneCommit 88bbcd6).
- **w17 running** on wave/w17 (slot-5): a2-1, a2-2, a2-4 merged; a2-5 running (slot-4); a2-3, a2-6 startable now; a2-7 after all six.

History of the w16 run (as it stood at ready-to-merge):

- **Main: master = 62df56a-era board commits, code 9072b5c** (merged into wave/w16 at 4f7ec1f). Nothing of w16 on master yet.
- **wave/w16** head = this resume commit on top of 14f8cf5 (checked out in slot-1). Gate: run adb8606d EXIT 0 at 4f7ec1f (code tip); everything after 4f7ec1f is docs/board/resume only (hv-4/hs-1 QA docs, board, resume).
- **Merged in w16:** fu-76 (c863040 .jarvis/demo.json), hv-1 (b66ce40 e2e/hover-sweep.spec.ts, 14 cases), cs-1 (8d7cc39 char select re-verify, 15/15 + e2e new-save 9 passed), hv-2 (d8a7e8e inventory), hv-3 (3ca72a4 app.component catch-all + anchor fix), fu-77 (bdf90be reward box), fu-78 (08768e9 skill-bar), hv-4 + hs-1 (14f8cf5 docs/qa/hover-focus, docs/qa/hover-swap).
- **Checks:** full e2e at 4f7ec1f: 1920x1080 43 passed (2 flaky), 1366x768 27 passed, 1280x720 27 passed, no failures. combined branch check/w16-fix-check 31b368d: unit 46 SUCCESS, hover-sweep 14/14. Done check: sweep at master code 96191cf 3 failed (02, 04, 11); at 4f7ec1f 13 passed + 07 failed once, rerun 3/3 pass (flaky, noted in README). Shots opened by PM: before shows the stuck tooltip, after none.
- **Goals to close at fast-forward:** g-hover-focus, g-hover-swap, g-charselect-freeze (set doneCommit = the ff commit, changed, tryIt from docs/qa/hover-focus/README.md "Try it").
- **Carry to w17:** a2-1 partial on w17/a2-1 (23904f3, slot-4; HANDOFF.md in docs/audit/2026-11/a2-1/); a2-2, a2-4, a2-5 may start any time (Jarvis 2026-11-13, one at a time); a2-3, a2-6 after w16 is on master; a2-7 after all six.
- **Slots:** slot-1 wave/w16; slot-2 detached 4f7ec1f (gate slot); slot-3 w16/hv-4 (merged); slot-4 w17/a2-1; slot-5, slot-6 detached, no node_modules. No background jobs. Lane dev servers start via hidden-launch.mjs (Jarvis).
- **Leftovers:** branch check/w16-fix-check (scratch check merge, unmerged merge commits; ask before delete); orphan commit 360a0ad (lane redo, content restored). handoff-hv-1.md under .claude/worktrees/. No orphan folders, broken entries or locks (my_project).
