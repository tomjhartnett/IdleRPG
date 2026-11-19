# Resume (PM handoff)

Read this first. Project: IdleRPG (Angular 22 on master since w23). Main branch: `master`; the main checkout stays on it (owner, 21 Oct).
Gate: `npm test -- --watch=false` (Karma, ChromeHeadless, singleRun), run only via run_gate in a slot worktree whose node_modules match the commit (gate does not install).

## Stopped: w23 on master, no approved work left (2026-11-14). START HERE

- **Main: master = 8cd452b** (w23 fast-forward from 0241981, owner inb_4e4d0c35). Gate eb82f819 EXIT 0 at 01f7ebe; only board and resume commits since, so it covers 8cd452b. Station push of master failed 403 (known station bug; not retried by hand). This board/resume commit sits on master after 8cd452b.
- **Board:** wave w23 done; goal g-audit-fixes done (doneCommit 8cd452b, changed, tryIt set). No open goal, no approved task.
- **Wave branches:** none running. wave/w23 = 8cd452b (on master).
- **Paused lanes:** none. **Running:** nothing (no lane, gate or background job). **Ready-to-merge:** none.
- **Breakdown 2026-11-19 (Jarvis, dec_64ab9a0b):** all owner goals cited on board goals (added done goals g-icon-centering og_f6b71d2e, g-sets-accordion og_c01032ef). Proposed fu-99 (wave w24, goal g-gpu-tests): Karma gate off --disable-gpu onto the hardware GPU, still headless, with a renderer check. demo.json already present.
- **Next:** wait for fu-99 approval; nothing else approved. Deferred idea: OnPush lint follow-up (prefer-on-push rule off, 28 components), propose only if wanted.
- **Carry list:** fu-95 done (closed with no code, owner inb_f0009cf6; branch w22/fu-95 1b9e57a kept, not merged). w16-fix-check parked (branch check/w16-fix-check 31b368d kept, no work to merge; delete is the owner's call). fu-97-a22-wip parked (branch check/fu-97-a22-wip a0761d0 kept, content on master).
- **Slots (all clean at last check):** slot-1 detached e2a9cb7, slot-2 w22/fu-95 1b9e57a, slot-3 detached 1f05734 (Angular 15 node_modules), slot-4 detached 01f7ebe (Angular 22 node_modules), slot-5 wave/w23, slot-6 w18/fu-81 9ebdbf2. All six clean at stop.
- **Leftovers:** checked at stop: no orphan folders, no broken entries, no locks (6 registered slots = 6 folders). kept branches needing the owner to delete: check/w16-fix-check, w22/fu-95, check/fu-97-a22-wip. File .claude/worktrees/handoff-hv-1.md.
