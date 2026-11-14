# Resume (PM handoff)

Read this first. Project: IdleRPG (Angular 14). Main branch: `master`; the main checkout stays on it (owner, 21 Oct; claude/overhaul was merged in as 7b26636 and is retired).
Gate: `npm test -- --watch=false` (Karma, ChromeHeadless, singleRun), run only in a slot worktree. It writes no log
itself: the PM copies its output to `.jarvis/gate.log` ending `EXIT <code>` and appends a line to
`.jarvis/gate-history.log` (both git-ignored).

## w18 complete on wave/w18, gate queued; w19/w20 lanes done, unmerged (2026-11-14). START HERE

- **Main: master = f4f6fa3** (board-only commits on f009fff, the w17 fast-forward; gate 4ec85b3d EXIT 0 at 742ddf9). Station push of master failed earlier (403, station bug): master is not on GitHub.
- **Wave branch: wave/w18** (merge home slot-5, no node_modules). All 12 w18 tasks merged: fu-79, fu-80 (0778747), fu-81 (9ebdbf2), fu-82 (2017916), fu-83 (586a478), fu-84 (e1f61d8), fu-86+fu-88 (78b9ec2), fu-87 (e48aaef), fu-89+fu-93 (5ea6da7), fu-90. Master merged in as 8ddae51 (so master is an ancestor for fast_forward). **Gate queued at 8ddae51 in slot-3** (detached; waiting behind jarvis gates for 60+ min). Board/resume-only commits after it (b262dce..) keep the gate. Board edits now go on wave/w18, NOT master (a master commit would break the fast-forward).
- **On EXIT 0:** report ready-to-merge (main..wave/w18). Then cut wave/w19 from wave/w18, merge w19/fu-85 (185a86a); gate. Cut wave/w20 from wave/w19, merge w20/fu-92 (9c95357) then w20/fu-98 (5185bf7, built on fu-92); gate. Then start w21 fu-91 + fu-94 (after fu-85 merged).
- **Lane branches done, unmerged:** w19/fu-85 (vault tidy + loadout model/save-field delete; owns extended by Jarvis; build OK, 85/85), w20/fu-92 (utils/rng.ts random(); 693/693), w20/fu-98 (approved dec_8ace8a1e; rest of Math.random; 482/529, 47 skipped).
- **Shots:** in each slot's tools/audit/out/shots/<task>/ (git-ignored): slot-2 fu-89-93, fu-84, fu-83, fu-85; slot-3 fu-80; slot-4 fu-86-88, fu-87; slot-6 fu-81. PM opened at least one after shot per task. No .jarvis/ui.json, so review_shots is not available; lanes shoot with tools/audit/lib.mjs openGame.
- **Later waves (approved):** w21 fu-91 + fu-94; w22 fu-95 solo (quiet machine); w23 fu-97 solo, last.
- **Paused lanes:** none. **Ready-to-merge:** none yet (gate pending).
- **Carry list:** w16-fix-check parked (branch check/w16-fix-check kept; delete needs the owner).
- **Slots:** slot-1 detached e2a9cb7 (no node_modules: its npm ci was queued and never ran), slot-2 w19/fu-85, slot-3 detached 8ddae51 (gate), slot-4 w20/fu-98, slot-5 wave/w18 (merge home), slot-6 w18/fu-81. All clean.
- **Leftovers:** branch check/w16-fix-check (keep); file .claude/worktrees/handoff-hv-1.md. Lanes cannot write handoff files outside their slot; their final report is the handoff. Shell redirects to files are refused for lanes: pipe through tail.

