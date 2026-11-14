# Resume (PM handoff)

Read this first. Project: IdleRPG (Angular 14). Main branch: `master`; the main checkout stays on it (owner, 21 Oct; claude/overhaul was merged in as 7b26636 and is retired).
Gate: `npm test -- --watch=false` (Karma, ChromeHeadless, singleRun), run only in a slot worktree. It writes no log
itself: the PM copies its output to `.jarvis/gate.log` ending `EXIT <code>` and appends a line to
`.jarvis/gate-history.log` (both git-ignored).

## Stopped after w21 + w23 part 1 gated; owner holds w18, fu-95, fu-97 part 2 (2026-11-14). START HERE

- **Main: master = 088c6e3** (w18 fast-forward, 2026-11-14, owner inb_0080003f; gate 004e85d1 EXIT 0 at 8ddae51, board/resume-only since). Not on GitHub (station push 403 again). Board and resume edits go on the newest wave branch (now wave/w23), NOT master.
- **w21 on master 0241981** (2026-11-14, gate f9896ff6 EXIT 0 at e10ad6a; w19 afe2fa9 gate c491033d before it). **Next to master:** w23; each needs its own "merge approved for <w>" before fast_forward.
  - **wave/w18**: on master (088c6e3). Done.
- **Session 2026-11-14 (later):** owner widened fu-97 owns (inb_fd15c1bc: + src/**, karma.conf.js); fu-95 closes with no code change, sizes recorded, fu-97 raises the style warning to 8 kB (inb_f0009cf6). fu-97 part 2 lane in slot-4.
  - **wave/w19** (from w18): fu-85, fu-92, fu-98. Gate c491033d EXIT 0 at 1825c51. Ready-to-merge reported; card after w18 is on master.
  - **wave/w21** (from w19): fu-94 (6aa596f), fu-91 (9967f2a). **Gate f9896ff6 EXIT 0 at e10ad6a.** Ready-to-merge reported against wave/w19; card after w19 is on master.
  - **wave/w23** (from w21 at 0241981): fu-97 part 1 (ESLint: angular-eslint 14.4.0, eslint 8, `lint` script + target) d5a5f18. **Gate 62c45bae EXIT 0 at d5a5f18.** Not reported ready: fu-97 is still running (part 2). `ng lint` = 16 errors in src (10 no-empty-lifecycle-method, 6 no-conflicting-lifecycle), not fixed (src not owned).
- **Waiting on the owner:**
  - fu-97 part 2 (Angular 14 to 22, one major per commit, gate green at each step, per Q-9): needs owns widened to src/** and karma.conf.js (inb_fd15c1bc). Hold every `ng update` until answered. The anyComponentStyle budget in angular.json stays unchanged until inb_f0009cf6 (dec_ad445387).
  - fu-95 (w22) parked on scope (inb_f0009cf6). Branch w22/fu-95 = 1b9e57a: do NOT merge.
- **Next:** on the inb_fd15c1bc answer, brief the fu-97 part 2 lane in slot-4 (installed with the eslint deps) on w23/fu-97 from wave/w23; heavy installs one at a time. On "merge approved for w18": fast_forward w18, record gate 004e85d1 for master.
- **Paused lanes:** none. **Running:** nothing (no lane, no background job).
- **Carry list:** fu-91, fu-94 done (merged on wave/w21, gated). fu-85 done, fu-92 done (on wave/w19). fu-95 parked (owner, inb_f0009cf6). fu-97 running: part 1 on wave/w23, part 2 waits on inb_fd15c1bc. w16-fix-check parked (branch check/w16-fix-check kept; delete needs the owner). Stalled-queue entry fu-85 is stale: fu-85 is merged on wave/w19 (the station reads master's board).
- **Slots (all clean):** slot-1 detached e2a9cb7 (no node_modules), slot-2 w22/fu-95 (1b9e57a), slot-3 detached e10ad6a, slot-4 detached d5a5f18 (installed incl. eslint), slot-5 wave/w23 (merge home, no node_modules), slot-6 w18/fu-81. Lane shells start elsewhere: briefs say "prefix every command with cd <slot>".
- **Leftovers:** no orphan folders, broken entries or locks. Branch check/w16-fix-check (keep); file .claude/worktrees/handoff-hv-1.md. No .jarvis/ui.json, so no review_shots; lanes shoot with tools/audit/lib.mjs openGame.

