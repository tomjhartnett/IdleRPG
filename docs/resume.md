# Resume (PM handoff)

Read this first. Project: IdleRPG (Angular 14). Main branch: `master`; the main checkout stays on it (owner, 21 Oct; claude/overhaul was merged in as 7b26636 and is retired).
Gate: `npm test -- --watch=false` (Karma, ChromeHeadless, singleRun), run only in a slot worktree. It writes no log
itself: the PM copies its output to `.jarvis/gate.log` ending `EXIT <code>` and appends a line to
`.jarvis/gate-history.log` (both git-ignored).

## Handoff: stopped mid-w17 (context cap), 2026-11-13. START HERE

- **Main: master = e9fca2a** (code 88bbcd6 = fast_forward of wave/w16; board 6446adc + resume e9fca2a after it). Main gate: ecf3515b EXIT 0 at 88bbcd6. Station push of master FAILED (403 permission denied to tomjhartnett/IdleRPG); reported to Jarvis in wave-done; master not on GitHub.
- **Goals done (w16):** g-hover-focus, g-hover-swap, g-charselect-freeze (doneCommit 88bbcd6, review true, tryIt set). Open: g-audit (w17).
- **Wave branch: wave/w17** (slot-5) = master merged + a2-1 (00db709), a2-2 (a03b308), a2-4 (f97353b), a2-5 (516e71f), board + this resume. Docs only so far; no gate run on wave/w17 yet.
- **Paused lanes:** none (no lane running, nothing uncommitted).
- **Ready-to-merge:** none.
- **Next (fresh PM):** launch a2-3 (items, sets, relics) and a2-6 (code/tests/perf delta since 2026-10); both approved, wait rule lifted (w16 is on master). Branch from wave/w17, owns docs/audit/2026-11/a2-3/** and a2-6/**; drivers inside owns (docs/audit/2026-11/<id>/drivers/), never tools/audit/out except the ng build output; round-2 format = a2-1/a2-2/a2-4/a2-5 READMEs. Then a2-7 triage (docs/audit/2026-11/RANKED.md) after all six; findings needing owner calls: AUD-S1 (whole game gated below 900 px), plus P2s AUD-C2, AUD-M1, a2-5 Reforge focus/red button. Then gate wave/w17, ready-to-merge.
- **Notes:** a2-4's report says no state-changing clicks but shots include research-after-buy / skills-after-reset-click: check before a2-7 cites them. Lane dev servers via hidden-launch.mjs. Lag holds refuse most heavy work; relaunch only on "[station] lag hold cleared". Resumed lanes trip the owns-guard warning; verify diffs against owns before merging. Never use a force flag on a branch move; ask Jarvis first.
- **Carry list:** hv-2, hv-3, hv-4, hs-1 done (w16, on master). a2-1, a2-2, a2-4, a2-5 done on wave/w17. a2-3, a2-6, a2-7 still open (approved, w17, not started). Stalled-queue items for a2-7: four of six inputs done.
- **Slots:** slot-1 wave/w16 (merged), slot-2 detached 88bbcd6, slot-3 w16/hv-4 (merged), slot-4 w17/a2-5 (merged), slot-5 wave/w17, slot-6 detached (no node_modules). All clean.
- **Leftovers:** branch check/w16-fix-check (parked scratch merge, keep; ask before delete); orphan commit 360a0ad; file .claude/worktrees/handoff-hv-1.md. No orphan folders, broken entries or locks; no background jobs or child processes.
