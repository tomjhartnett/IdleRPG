# Resume (PM handoff)

Read this first. Project: IdleRPG (Angular 22 on master since w23). Main branch: `master`; the main checkout stays on it (owner, 21 Oct).
Gate: `npm test -- --watch=false` (Karma, ChromeHeadless, singleRun), run only via run_gate in a slot worktree whose node_modules match the commit (gate does not install).

## Stopped: breakdown done, nothing left (2026-11-19). START HERE

- **Main: master = 8cd452b code** (w23 fast-forward; gate eb82f819 EXIT 0 at 01f7ebe). Every commit since is board or resume only (e750e0a, b5b990e, this one), so that gate still covers master.
- **Breakdown (Jarvis, dec_64ab9a0b):** every started owner goal is cited on a done board goal: og_eb7d74d2 g-hover-swap, og_e76207a7 g-audit and g-audit-fixes, og_dd223ae6 g-charselect-freeze, og_4d645320 g-hover-focus, og_26f34ee4 g-stuck-tooltip, og_c864af27 g-odds-wrap, og_d3193e7b g-reforge-cap, plus two new done goals: og_f6b71d2e g-icon-centering and og_c01032ef g-sets-accordion (doneCommit e29d9c5, w11). demo.json is present.
- **fu-99 dropped** ("no GPU need, research doc", Jarvis 2026-11-19): no test draws WebGL or canvas or measures render timing (Date.now hits are polling deadlines, fight-engine elapsed is simulated time). No code change. Goal g-gpu-tests dropped; wave w24 closed with no merge.
- **Wave branches:** none running. **Paused lanes:** none. **Running:** nothing. **Ready-to-merge:** none.
- **Next (2026-12-02):** breakdown for og_7beb7e9d committed: goal g-backlog-dec, w25 (dc-1..dc-9) and w26 (dc-10, dc-11), all `proposed`, none started; awaiting Jarvis (plansBy jarvis). dc-6 is a delete item and dc-9 a gate change (both gated). The old OnPush idea is now dc-4. Every round-2 audit batch (B1-B19) is done or dropped; the backlog left is the round-1 "not checked" rows (dc-1), the DEV_REVIEW "Open" balance rows (dc-3) and tech debt.
- **Carry list:** w16-fix-check parked (branch check/w16-fix-check 31b368d kept, no work to merge; delete is the owner's call). fu-97-a22-wip parked (branch check/fu-97-a22-wip a0761d0 kept, content on master). fu-95 done (branch w22/fu-95 1b9e57a kept, not merged).
- **Slots (clean, checked 2026-11-19):** slot-1 detached e2a9cb7, slot-2 w22/fu-95 1b9e57a, slot-3 detached 1f05734 (Angular 15 node_modules), slot-4 detached 01f7ebe (Angular 22 node_modules), slot-5 wave/w23 8cd452b, slot-6 w18/fu-81 9ebdbf2.
- **Leftovers:** no orphan folders, no broken entries, no locks (6 registered slots = 6 folders). Kept branches for the owner to delete: check/w16-fix-check, w22/fu-95, check/fu-97-a22-wip. Stray file .claude/worktrees/handoff-hv-1.md.
