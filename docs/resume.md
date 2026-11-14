# Resume (PM handoff)

Read this first. Project: IdleRPG (Angular 14). Main branch: `master`; the main checkout stays on it (owner, 21 Oct; claude/overhaul was merged in as 7b26636 and is retired).
Gate: `npm test -- --watch=false` (Karma, ChromeHeadless, singleRun), run only in a slot worktree. It writes no log
itself: the PM copies its output to `.jarvis/gate.log` ending `EXIT <code>` and appends a line to
`.jarvis/gate-history.log` (both git-ignored).

## w18 + w19 ready-to-merge (owner), w21 gate queued, fu-95 parked on owner (2026-11-14). START HERE

- **Main: master = f4f6fa3** (board-only commits on f009fff, the w17 fast-forward; gate 4ec85b3d EXIT 0 at 742ddf9). Not on GitHub (station push 403 bug). Board edits go on the newest wave branch, NOT master (a master commit would break the fast-forwards); the station reads master's board, so it shows stale statuses until master moves.
- **wave/w18** (head 088c6e3): fu-79, fu-80, fu-81, fu-82, fu-83, fu-84, fu-86, fu-87, fu-88, fu-89, fu-90, fu-93. Gate 004e85d1 EXIT 0 at 8ddae51 (later commits board/resume only). Ready-to-merge reported; merge waits on the owner (inb_0080003f). check_wave_done item dc3a7206 is a false positive (dec_ac36a594).
- **wave/w19** (cut from wave/w18; gated head 1825c51, board-only after): fu-85 (e3bfc7d), fu-92 + fu-98 (6ad6107; planned w20 folded in). Gate c491033d EXIT 0 at 1825c51. Ready-to-merge reported; Jarvis files its card after w18 is on master.
- **wave/w21** (cut from wave/w19; merge home slot-5): fu-94 (6aa596f; touched specs 143/143, build OK; full run cut at 1032/1505, no failures), fu-91 (9967f2a; e2e layout+stuck-tooltip 1280 19 pass/4 skip, hover-sweep 1920 14/14). **Gate queued at e10ad6a in slot-3** when this PM stopped on the context cap (board/resume commits after it keep the gate). If no EXIT line is recorded, run_gate again at e10ad6a in slot-3. On EXIT 0: report ready-to-merge (against wave/w19 until w19 is on master).
- **fu-95 (w22) parked:** owner decides scope (inb_f0009cf6). Branch w22/fu-95 = 1b9e57a (comment/whitespace strip): do NOT merge. Prod build at wave/w21: 11 component CSS over the 4 kB warning (max prestige-page 7.30 kB), none over 8 kB; no safe OnPush candidate. Recommended: close fu-95, fu-97 raises the warning to 8 kB.
- **fu-97 (w23):** approved, waits on fu-95 (after). Owns package.json, lockfile, angular.json, tsconfig*, .eslintrc.json. npm install in a lane = one queued install.
- **Order of merges to master:** w18, then w19, then w21 (each fast_forward on its own approval).
- **Paused lanes:** none. **Running:** nothing (no lane, no background job).
- **Carry list:** w16-fix-check parked (branch check/w16-fix-check kept; delete needs the owner). fu-95 parked (owner). fu-97 approved, not started.
- **Slots (all clean):** slot-1 detached e2a9cb7 (no node_modules), slot-2 w22/fu-95 (1b9e57a), slot-3 detached e10ad6a (gate), slot-4 w21/fu-91, slot-5 wave/w21 (merge home, no node_modules), slot-6 w18/fu-81. Lane shells may start in the PM's cwd: briefs say "prefix every command with cd <slot>".
- **Shots:** each slot's tools/audit/out/shots/<task>/ (git-ignored). No .jarvis/ui.json, so no review_shots; lanes shoot with tools/audit/lib.mjs openGame.
- **Leftovers:** branch check/w16-fix-check (keep); file .claude/worktrees/handoff-hv-1.md. Lanes cannot write handoff files outside their slot; their final report is the handoff. Shell redirects to files are refused for lanes: pipe through tail.

