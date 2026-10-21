# Resume (PM handoff)

Read this first. Project: IdleRPG (Angular 14). Main branch: `master`; the main checkout stays on it (owner, 21 Oct; claude/overhaul was merged in as 7b26636 and is retired).
Gate: `npm test -- --watch=false` (Karma, ChromeHeadless, singleRun), run only in a slot worktree. It writes no log
itself: the PM copies its output to `.jarvis/gate.log` ending `EXIT <code>` and appends a line to
`.jarvis/gate-history.log` (both git-ignored).

## w13 GATING, 2026-10-21. START HERE

- **wave/w13**: fu-48d (b75d7ff) + fu-73 rework (781ea60) + master; gate running in slot-12. Then ready-to-merge -> fast_forward (main checkout clean; scratch-menu.log deleted by owner).
- **Main: master** (board/resume commits on top of 3288720 w12, gate EXIT 0 at 328872045b5d).
- **w14 (fresh Sonnet PM per Jarvis)**: fu-72 lane running in slot-3 on w14/fu-72 (from b75d7ff; WIP 09d04f5 resumed). fu-74 approved, not started. fu-75 approved (dec_cd8a0130), not started; its owns path is wrong (banner is combat-fx/fx-banner/), so ask Jarvis before briefing. wave/w14 is cut from wave/w13 after the w13 gate.
- Leftovers: .claude/worktrees/fu-48d-shots (orphan, station disk sweep; do not touch). slot-1 detached at 0248bff. Push on (wave branches only).
