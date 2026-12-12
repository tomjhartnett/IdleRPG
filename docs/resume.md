# Resume (PM handoff)

Read this first. Project: IdleRPG (Angular 22 on master since w23). Main branch: `master`; the main checkout stays on it (owner, 21 Oct).
Gate: `npm run gate` since w59 (pregate `ng lint`, then Karma ChromeHeadless, `ng build`, `node tools/smoke/run.mjs` which builds its own dev bundle into dist/smoke), run only via run_gate (projectId 5f728de4-0d87-4abc-b49f-7c83d5d8ddc2) in a slot worktree whose node_modules match the commit (gate does not install).

## wave/w62 gated (af6be59f EXIT 0 at e4626a7); walk next. master = 3b7456d (w59). 2026-12-12. START HERE

- **Main: master = 3b7456d** (w59, pushed). w60 merge card filed (inb_7ff616e9, tip 0621bb6, gate c2acd016 EXIT 0 at 4725df2), waits on the owner. w61 ready-to-merge reported (tip 5855984, gate ea3b7625 EXIT 0 at 646b61f); its card follows w60. No commits on wave/w60 or wave/w61.
- **wave/w62 (slot-6, board slot), tip = this commit.** Cut from wave/w61 5855984. Gate af6be59fcadd83a0feedfe2a3a77be96 EXIT 0 at e4626a7043; this commit is board + resume only on top. Review rev_d3e46affafcc pass, score 82; both minors folded into fu-263 r4 before the gate (fu-267).
- **w62 merged:** fu-263 (e3004a1 + r4 122fd55: portraits top-aligned on tall cards, 2560 column capped at 1300 px, skill-slot rings at 1366, log lines start at the top and 18 lines on tall screens via matchMedia (dec_094592ac), 1366 stays 8; MED 3 left as is). fu-246 moved to w63 (no quiet window).
- **Walk:** parked branch **w62/fu-263-walk** (853d2ff). Nothing frozen, HIGH none; 3 MEDs (1366 skill rings clipped at the card edge, 1366 float over the monster HP bar, 2560 dead space) → fu-268 (w64, dec_2fcbe131). w62 reported ready-to-merge; its card follows w60 and w61.
- **w63 (cut from this tip):** fu-265 host with fu-266 folded (w63/fu-265 c4a3644, slot-4: portrait methods + divider class + kill tag done, 77 SUCCESS x2, 3 bites; next round: next-goal width off ::ng-deep (dec_7c011559), engine `killed` flag (dec_e08bc4fb), ng build, shots), fu-246 (quiet window).
- **Slots:** slot-1 w61/fu-256 (merged); slot-2 frozen (wave/w32); slot-3 dirty by design (w28/fu-108); slot-4 w63/fu-265; slot-5 w62/fu-263-r4 (merged); slot-6 wave/w62.
- **Lessons:** stylesheet specs look rules up by exact selector text: never merge different selectors. No `::ng-deep` into another component. The station guard refuses a lane switching branches in the wave slot. Under lag holds the PM runs spec/build itself on "run it now"; lanes take shots against a PM-started server. The station's owns guard reads master's board. combat-display.component.css is at its 8 kB budget: new rules go in the component's inline `styles` split, never a budget raise.
- **Carry:** parked check/* branches, walk-doc branches w48..w56, w58/fu-244-walk, w59/fu-255-walk, w60/fu-252-walk, w61/fu-256-walk, w32/fu-138-fix3, fu-160 parked on owner OK for major upgrades; empty branch w59/fu-254 (ac44958, in wave/w59). Merged lane branches kept (deletes are the owner's call).
- **Push:** the station pushes master after fast_forward; no wave branches pushed.
