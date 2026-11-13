# Resume (PM handoff)

Read this first. Project: IdleRPG (Angular 14). Main branch: `master`; the main checkout stays on it (owner, 21 Oct; claude/overhaul was merged in as 7b26636 and is retired).
Gate: `npm test -- --watch=false` (Karma, ChromeHeadless, singleRun), run only in a slot worktree. It writes no log
itself: the PM copies its output to `.jarvis/gate.log` ending `EXIT <code>` and appends a line to
`.jarvis/gate-history.log` (both git-ignored).

## w15 (g-reforge-cap) merged to master (2026-10-22). START HERE

- **Main: master = 23c68ae** (fast-forward of wave/w15; board/resume commit after it). Main gate: run 244dafcb EXIT 0 at 9a1e864 (23c68ae is docs-only on top). Push: master/wave pushed by the station on fast_forward ("pushed").
- **Board:** w15 done; g-reforge-cap done (doneCommit 9a1e864); rc-5 dropped. Open goal: g-audit. No running waves, no approved tasks.
- **Slots:** slot-12 wave/w15 (merged, clean), slot-3 w15/rc-4c and slot-2 w15/rc-6 (merged, clean), slot-11 w14/fu-74; old slots 1, 4-10 hold old branches (not mine). No background jobs of mine.
- **Leftovers:** .claude/worktrees/fu-48d-shots (orphan, known, station disk sweep); .claude/worktrees/handoff-rc-4c.md (lane handoff file). No locks, no broken entries.
- **Next (2026-11-13 breakdown, committed, awaiting approval):** w16 = hover bugs g-hover-focus (og_4d645320: hv-1 repro sweep, hv-2/hv-3 fixes, hv-4 done check), g-hover-swap (og_eb7d74d2: hs-1 done check), g-charselect-freeze (og_dd223ae6: cs-1 done check), fu-76 demo.json (approved dec_6b62a4de, starts once the breakdown is approved). w17 = g-audit (og_e76207a7) audit round 2: a2-1..a2-6 areas, a2-7 triage. Start nothing until approved.
