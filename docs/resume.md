# Resume (PM handoff)

Read this first. Project: IdleRPG (Angular 22 on wave/w23; master still Angular 14 until w23 lands). Main branch: `master`; the main checkout stays on it (owner, 21 Oct).
Gate: `npm test -- --watch=false` (Karma, ChromeHeadless, singleRun), run only via run_gate in a slot worktree whose node_modules match the commit (gate does not install).

## w23 ready-to-merge (Angular 22 climb done); waits on "merge approved for w23" (2026-11-14). START HERE

- **Main: master = 0241981** (w21 fast-forward; gate f9896ff6 EXIT 0 at e10ad6a). w18 (088c6e3) and w19 (afe2fa9) landed before it this session. Not on GitHub: every station push fails 403 (station bug, Jarvis: do not push). Board and resume edits go on wave/w23, NOT master (keeps master fast-forwardable).
- **wave/w23** head c7a212d (board-only after 01f7ebe). **Gate eb82f819 EXIT 0 at 01f7ebe.** Ready-to-merge reported against master. On "merge approved for w23": fast_forward w23, record gate eb82f819 for master, set the w23 wave and goal g-audit-fixes done (doneCommit = w23 tip fast-forwarded to, changed, tryIt) if no task is left open, report wave-done.
- **fu-97 done:** ESLint, 16 lint fixes, Angular 14 to 22 one major per commit (gates: station b68729b, 1f05734, 01f7ebe; lane gate-command runs for the other steps, per Jarvis; all recorded in fu-97 notes). Material legacy button to MDC. Flat eslint.config.js (.eslintrc.json removed). Budgets: anyComponentStyle warning 8 kB, initial 1.25 MB. Lint rules off: prefer-standalone, prefer-inject, prefer-on-push-component-change-detection (OnPush deferred; a follow-up if wanted). src/test.ts adds provideZoneChangeDetection (TestBed zoneless default since 21).
- **fu-95 done:** closed with no code change, 11 sizes recorded on the board (owner inb_f0009cf6). Branch w22/fu-95 (1b9e57a) not merged, kept.
- **Paused lanes:** none. **Running:** nothing (no lane, no gate, no background job).
- **Carry list:** fu-85, fu-92 (w19) and fu-91, fu-94 (w21) on master. fu-95 done (closed, no code). fu-97 done on wave/w23 (awaits merge). w16-fix-check parked (branch check/w16-fix-check kept; delete needs the owner).
- **Slots (all clean):** slot-1 detached e2a9cb7 (no node_modules), slot-2 w22/fu-95 1b9e57a, slot-3 detached 1f05734 (Angular 15 node_modules), slot-4 detached 01f7ebe (Angular 22 node_modules; fu-97 shots in tools/audit/out/shots/fu-97/), slot-5 wave/w23 (merge home, no node_modules), slot-6 w18/fu-81. Lane shells start elsewhere: briefs say "prefix every command with cd <slot>".
- **Leftovers:** no orphan folders, broken entries or locks. Kept branches needing the owner to delete: check/w16-fix-check, w22/fu-95, check/fu-97-a22-wip (a0761d0, was w23/fu-97-a22-wip; superseded, its content is on wave/w23; board task fu-97-a22-wip parked). File .claude/worktrees/handoff-hv-1.md. No .jarvis/ui.json, so no review_shots; lanes shoot with tools/audit/lib.mjs (driver tools/audit/out/fu97-drive.mjs in slot-4).
