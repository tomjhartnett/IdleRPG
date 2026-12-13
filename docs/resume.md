# Resume (PM handoff)

Read this first. Project: IdleRPG (Angular 22 on master since w23). Main branch: `master`; the main checkout stays on it (owner, 21 Oct).
Gate: `npm run gate` since w59 (pregate `ng lint`, then Karma ChromeHeadless, `ng build`, `node tools/smoke/run.mjs` which builds its own dev bundle into dist/smoke), run only via run_gate (projectId 5f728de4-0d87-4abc-b49f-7c83d5d8ddc2) in a slot worktree whose node_modules match the commit (gate does not install).

## wave/w71 gated, ready-to-merge (after w67, w68, w69, w70); wave/w72 cut from it. master = 537befe (w65). 2026-12-13. START HERE

- **Main: master = 537befe** (w65, pushed; gate c2174422 EXIT 0 at 750bc05).
- **Waiting for merge, in order (Jarvis files each card only after the wave before is on master; do not re-report until asked):**
  1. **wave/w67** (w66+w67) tip ef01470, gate 2dcc3bebffa382a4bc4859d9b1caec40 EXIT 0 at afdb0f5, review rev_d6574652af44 pass 77, owner card inb_1d5f55f1.
  2. **wave/w68** tip 1bb4217, gate ad6898cc1fb9d2064482276254b11be5 EXIT 0 at 67b0746, review rev_b968892588be pass 90.
  3. **wave/w69** tip 89f3ac7, gate 461808d643912b504f0e12dc579dd449 EXIT 0 at d4a0260, review rev_08784eb05fcf pass 82.
  4. **wave/w70** tip abf3ddc, gate b559a9c0b83b4bdea8b4f3d78cd81b9f EXIT 0 at e2b0485, review rev_d90b2a4f6d94 pass 83.
  5. **wave/w71** (slot-5) tip = this commit, gate **c662b0283ed06508edf3c7383135d229 EXIT 0 at b9dc108** (later commits board/resume only), review **rev_1ae3b96890c8 pass 91** (1 minor -> fu-286, w72, dec_6d0b356e).
  On each "merge approved": fast_forward that wave, record its EXIT for master, wave-done. No commits on a wave branch once it is reported.
- **w71 merged:** fu-284 with fu-285 folded (lane w71/fu-284, tip 0f1f1e3): compact header to 1840 (chip jump at the step 140 -> 70 px), tall-row cards top-anchored + --card-h cap 480 (log box 622 -> 462 at 2560, 18/18 lines), 4 w70 review minors (header spec, stale comment, 21 fu-282-probe shots removed, clamp anchors pinned). The lane was ended by the 13:13Z station restart; its uncommitted work was saved as WIP a5227a6 and a fresh lane finished it. PM checks: lint, specs 76 SUCCESS (PM fixed the clamp spec for Chrome's simplified calc), 4 bites, build.
- **Walk:** parked branch **w71/fu-284-walk** (90f1ab7, slot-4; off the gated tip): HIGH 0, MED 1 (about 520 px empty under the risk panel at 2560), LOW 6; all on the critique (last wide-screen polish round, no new follow-ups). Worse than w70: nothing.
- **w72 (wave/w72 cut from this commit):** fu-286 (comments only in header.component.css; dec_6d0b356e).
- **Parked:** fu-246 (dec_7d047d03, quiet-machine measurement; ask Jarvis for a quiet window).
- **Slots:** slot-1 w70/fu-282 (merged; untracked `.claude/pm-scratch/backlog-2026-12-11.md`, kept); slot-2 frozen (wave/w32); slot-3 dirty by design (w28/fu-108); slot-4 w71/fu-284-walk (parked walk, clean); slot-5 wave/w71; slot-6 wave/w69.
- **Lessons:** lanes' shells start in the PM's cwd: give every write an absolute slot path (a relative tmp/ write landed in the gating slot and was refused). Under lag holds the PM runs specs/build/bites itself on "run it now". Chrome serialises `calc(13px + (100vw - 1760px) * 0.0025)` as `8.6px + 0.25vw`: stylesheet specs must read both forms. combat-display.component.css is at its 8 kB budget: rules go in combat-display.log.css. Text replies do not reach Jarvis: answer heartbeats with `report`.
- **Carry:** parked check/* branches, walk-doc branches w48..w56, w58/fu-244-walk, w59/fu-255-walk, w60/fu-252-walk, w61/fu-256-walk, w62/fu-263-walk, w63/fu-265-walk, w64/fu-268-walk, w65/fu-270-walk, w67/fu-275-walk, w68/fu-278-walk, w69/fu-280-walk, w70/fu-283-walk, w71/fu-284-walk, w32/fu-138-fix3, fu-160 parked on owner OK for major upgrades, fu-246 parked (quiet window); empty branch w59/fu-254 (ac44958, in wave/w59). Merged lane branches kept (deletes are the owner's call).
- **Push:** the station pushes master after fast_forward; no wave branches pushed.
