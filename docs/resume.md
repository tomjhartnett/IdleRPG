# Resume (PM handoff)

Read this first. Project: IdleRPG (Angular 22 on master since w23). Main branch: `master`; the main checkout stays on it (owner, 21 Oct).
Gate: `npm run gate` since w59 (pregate `ng lint`, then Karma ChromeHeadless, `ng build`, `node tools/smoke/run.mjs` which builds its own dev bundle into dist/smoke), run only via run_gate (projectId 5f728de4-0d87-4abc-b49f-7c83d5d8ddc2) in a slot worktree whose node_modules match the commit (gate does not install).

## wave/w64 gated (98a00e35 EXIT 0 at 82f8d3d); walk on w64/fu-268-walk; ready-to-merge after w60..w63. master = 3b7456d (w59). 2026-12-12. START HERE

- **Main: master = 3b7456d** (w59, pushed). Waiting in order: w60 card inb_7ff616e9 (tip 0621bb6, gate c2acd016 EXIT 0 at 4725df2); w61 (tip 5855984, gate ea3b7625 EXIT 0 at 646b61f); w62 (tip a659edc, gate af6be59f EXIT 0 at e4626a7); w63 (tip df447cd, gate 21342030 EXIT 0 at 96b0336). No commits on wave/w60..w63.
- **wave/w64 (slot-6, board slot), tip = this commit.** Cut from wave/w63 df447cd. Gate 98a00e352b58e973d97e6862778f481e EXIT 0 at 82f8d3d824; this commit is resume only on top. Review rev_ed639ca01b8b pass, score 80; both minors folded into fu-268 r2 before the gate (fu-271, dec_81d053ff).
- **w64 merged:** fu-268 (6aae479 + r2 d858c81): 1366 short card fits (24px skill slot, 86px portraits under 1440x899), monster float 6px clear of the HP bar (`margin-top`, so the fu-221 spec still reads the base rule), 2560 combat column starts by the prize column (cap 1360); rules in combat-display.log.css, two stylesheet specs; skill ring as fu-263. fu-246 moved to w65 (no quiet window).
- **Walk:** parked branch **w64/fu-268-walk** from this tip (findings go on the w65 board and the w64 card).
- **w65 (cut from this tip):** fu-270 (portrait loading state + NG0956, dec_dc2f5f0c), fu-246 (quiet window).
- **Slots:** slot-1 w64/fu-268-r2 (merged); slot-2 frozen (wave/w32); slot-3 dirty by design (w28/fu-108); slot-4 w63/fu-265-r4 (merged); slot-5 w63/fu-265-walk (parked); slot-6 wave/w64.
- **Lessons:** stylesheet specs look rules up by exact selector text: never merge different selectors, and a new rule must not end with a selector a spec reads (fu-221 float spec reads the float rule that sets `top`). No `::ng-deep` into another component. The station guard refuses a lane switching branches in the wave slot. Under lag holds the PM runs spec/build itself on "run it now"; lanes take shots against a PM-started server (hidden-launch). The station's owns guard reads master's board. combat-display.component.css is at its 8 kB budget: new rules go in combat-display.log.css (no inline styles), never a budget raise. Lanes sometimes claim commits they did not make: check `git log`.
- **Carry:** parked check/* branches, walk-doc branches w48..w56, w58/fu-244-walk, w59/fu-255-walk, w60/fu-252-walk, w61/fu-256-walk, w62/fu-263-walk, w63/fu-265-walk, w64/fu-268-walk, w32/fu-138-fix3, fu-160 parked on owner OK for major upgrades; empty branch w59/fu-254 (ac44958, in wave/w59). Merged lane branches kept (deletes are the owner's call).
- **Push:** the station pushes master after fast_forward; no wave branches pushed.
