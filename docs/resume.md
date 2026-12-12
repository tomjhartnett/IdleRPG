# Resume (PM handoff)

Read this first. Project: IdleRPG (Angular 22 on master since w23). Main branch: `master`; the main checkout stays on it (owner, 21 Oct).
Gate: `npm run gate` since w59 (pregate `ng lint`, then Karma ChromeHeadless, `ng build`, `node tools/smoke/run.mjs` which builds its own dev bundle into dist/smoke), run only via run_gate (projectId 5f728de4-0d87-4abc-b49f-7c83d5d8ddc2) in a slot worktree whose node_modules match the commit (gate does not install).

## wave/w61 gated (ea3b7625 EXIT 0 at 646b61f), ready-to-merge after w60; master = 3b7456d (w59). 2026-12-12. START HERE

- **Main: master = 3b7456d** (w59, pushed). w60 merge card filed (inb_7ff616e9, tip 0621bb6, gate c2acd016 EXIT 0 at 4725df2); waits on the owner. No commits on wave/w60 or master until then.
- **wave/w61 (slot-6, board slot), tip = this resume commit.** Cut from wave/w60 2d194dc, wave/w60 0621bb6 merged in (3be0728). Gate ea3b7625393f38fb717a139bd1c7f25c EXIT 0 at 646b61f00e; this commit is board + resume only on top. Review rev_ada292fd2b62: block, score 65; the major (-1, fu-246 not delivered) fixed by fu-264 (fu-246 to w62, dec_3981a3e3); minors -2/-3 are fu-265 (w63, dec_c3809cd3).
- **w61 merged (checks in each handoff):** fu-259 (ce90d2b: "— New fight: X —" divider, killing-hit text clamped to HP left; 82 SUCCESS x2, bites A+B bit, walk shots), fu-256 (1449373: fixed-width header chip, gradient portrait placeholder only while loading + one-shot fallback, stats scroll shadows; 66 SUCCESS, build 1.18 MB after undoing a css trim), fu-264 (board).
- **Walk:** parked branch **w61/fu-256-walk** (11fbe7c, slot-5). Nothing frozen, HIGH none; MEDs (divider looks like a hit line and wraps at 1366; killing hit untagged) → fu-266, folded into fu-265 (dec_d7e2aed4).
- **Next:** report w61 ready-to-merge (against wave/w60 until w60 is on master). On "merge approved for w60": fast_forward w60, wave-done; then w61 the same.
- **w62 (cut from this tip):** fu-263 (w62/fu-263 3d3e5ba, slot-4: w60 walk MEDs; code reviewed, checks + shots at 1366/1920/2560 still to run), fu-246 (quiet window). **w63:** fu-265 host with fu-266 folded (lane w63/fu-265, after fu-263).
- **Slots:** slot-1 w61/fu-256 (merged); slot-2 frozen (wave/w32); slot-3 dirty by design (w28/fu-108); slot-4 w62/fu-263; slot-5 w61/fu-256-walk (parked); slot-6 wave/w61.
- **Lessons:** stylesheet specs look rules up by exact selector text: never merge selectors in a trim. No `::ng-deep` into another component (w61 review). The station guard refuses a lane switching branches in the wave slot (slot-6). Under long lag holds the PM runs spec/build commands itself on "run it now"; lanes only take shots against a PM-started server. The station's owns guard reads master's board, so tasks added on wave branches show "not on the board" until the wave lands.
- **Carry:** parked check/* branches, walk-doc branches w48..w56, w58/fu-244-walk, w59/fu-255-walk, w60/fu-252-walk, w61/fu-256-walk, w32/fu-138-fix3, fu-160 parked on owner OK for major upgrades; empty branch w59/fu-254 (ac44958, in wave/w59). Merged lane branches kept (deletes are the owner's call).
- **Push:** the station pushes master after fast_forward; no wave branches pushed.
