# Resume (PM handoff)

Read this first. Project: IdleRPG (Angular 14). Main branch: `master`; the main checkout stays on it (owner, 21 Oct; claude/overhaul was merged in as 7b26636 and is retired).
Gate: `npm test -- --watch=false` (Karma, ChromeHeadless, singleRun), run only in a slot worktree. It writes no log
itself: the PM copies its output to `.jarvis/gate.log` ending `EXIT <code>` and appends a line to
`.jarvis/gate-history.log` (both git-ignored).

## w13 ON MAIN; handoff to fresh w14 PM (2026-10-21). START HERE

- **Main: master = ad45c92 (w13)**, fast-forwarded (station tool) from 46b1733. Gate EXIT 0 at ad45c928c58684b0009e25c00d4c7845c9af188d (run 02f9494a), the wave/w13 gate (no second gate). w13 = fu-48d (CSS tokens) + fu-73 (achievement toast at the bottom of the centre column; bottom-right at <=1100px).
- **wave/w14** = ad45c92 (cut from wave/w13, = master now). Nothing merged into it yet. Not pushed: the permission check denied git push of wave/w13, so no PR.
- **Paused lane: fu-72**, slot-3, branch w14/fu-72, head d5903f3 (from b75d7ff; slot clean). Both causes fixed in app.component.css and combat-page.component.css. Still to run (RAM ran out): shots at 1024x768 and 1920x1080, a full-height 900 shot (fullPage cuts off at the inner scroll container; scroll it), npx playwright test e2e/layout.spec.ts --workers=1, player-info-panel Karma. Handoff .claude/worktrees/handoff-fu-72.md, shots Temp/fu72. Merge wave/w14 into the branch first.
- **fu-74**: approved, not started (owns per dec_0c2c1bf9; no overlap with fu-72). **fu-75**: approved (dec_cd8a0130), not started; its owns path is wrong (the banner is src/app/components/combat-fx/fx-banner/, not components/fx-banner/): ask Jarvis to correct it before briefing. Shots 1280/1920/2560 with the banner showing.
- Gate fu-72 + fu-74 + fu-75 together on wave/w14; before/after shots per the board notes, each opened.
- Memory: free RAM hovers 2-16% (fleet machine). Check it (>10%) before every lane or heavy run.
- Next: relaunch fu-72 in slot-3 from d5903f3 for the remaining checks; brief fu-74; fu-75 after its owns fix.
- Leftovers: .claude/worktrees/fu-48d-shots (orphan, station disk sweep; do not touch). slot-1 detached at 0248bff. ~70 loose old logs/handoffs in .claude/worktrees/. No locks, no broken entries (station view).
