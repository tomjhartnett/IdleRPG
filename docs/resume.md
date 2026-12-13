# Resume (PM handoff)

Read this first. Project: IdleRPG (Angular 22 on master since w23). Main branch: `master`; the main checkout stays on it (owner, 21 Oct).
Gate: `npm run gate` since w59 (pregate `ng lint`, then Karma ChromeHeadless, `ng build`, `node tools/smoke/run.mjs` which builds its own dev bundle into dist/smoke), run only via run_gate (projectId 5f728de4-0d87-4abc-b49f-7c83d5d8ddc2) in a slot worktree whose node_modules match the commit (gate does not install).

## wave/w70 gated, ready-to-merge (after w67, w68, w69); wave/w71 cut from it. master = 537befe (w65). 2026-12-13. START HERE

- **Main: master = 537befe** (w65, pushed; gate c2174422 EXIT 0 at 750bc05).
- **Waiting for merge, in order (one card per wave; each card after the one before is on master):**
  1. **wave/w67** (w66+w67) tip ef01470, gate 2dcc3bebffa382a4bc4859d9b1caec40 EXIT 0 at afdb0f5, review rev_d6574652af44 pass 77, owner card inb_1d5f55f1.
  2. **wave/w68** tip 1bb4217, gate ad6898cc1fb9d2064482276254b11be5 EXIT 0 at 67b0746, review rev_b968892588be pass 90. Re-report ready-to-merge against master once w67 is on it.
  3. **wave/w69** tip 89f3ac7, gate 461808d643912b504f0e12dc579dd449 EXIT 0 at d4a0260, review rev_08784eb05fcf pass 82.
  4. **wave/w70** (slot-5) tip = this commit, gate **b559a9c0b83b4bdea8b4f3d78cd81b9f EXIT 0 at e2b0485** (this commit is board/resume only), review **rev_d90b2a4f6d94 pass 83** (4 minors -> fu-284, w71).
  On each "merge approved": fast_forward that wave, record its EXIT for master, wave-done. No commits on a wave branch once it is reported.
- **w70 merged:** fu-283 (32e89d3: one log font clamp from 1400, 13px -> 15px over 1760-2560; 1761: 12 -> 15 lines), fu-282 (586b4fd: compact header to 1760; chip readable at 1600-1760; header spec 26), fu-281 (4dbe24f: 4 stylesheet specs, 48 SUCCESS, 3 bites). All PM-checked.
- **Walk:** parked branch **w70/fu-283-walk** (41205c8, slot-4; off the gated tip): HIGH 0, 2 MED (sparse combat area at 1920/2560; header jump at 1761) -> fu-285, folded into fu-284 (w71); 4 LOW; nothing worse than w69; no console errors, no h-scroll.
- **w71 (wave/w71 cut from this commit):** fu-284 (host, one lane w71/fu-284; dec_6af06a68 + fu-285 folded dec_6f4305ce): header 1760 spec, stale comment, delete exactly the 21 docs/audit/2026-12/shots/fu-282-probe-* (git rm by path, no force), log line-height note + clamp spec, sparse 1920/2560 combat area, header jump at 1761. Last wide-screen polish round: walk MED/LOW go on the w71 critique, not new follow-ups; a HIGH is fixed before the card.
- **Parked:** fu-246 (dec_7d047d03, quiet-machine measurement; ask Jarvis for a quiet window).
- **Slots:** slot-1 w70/fu-282 (merged; untracked `.claude/`); slot-2 frozen (wave/w32); slot-3 dirty by design (w28/fu-108); slot-4 w70/fu-283-walk (parked walk, clean); slot-5 wave/w70; slot-6 wave/w69.
- **Lessons:** under lag holds the PM runs lint/spec/build/bites itself on "run it now" and starts ng serve itself (hidden-launch) for lane shots; ng serve compiles slowly under load: lanes wait with a curl loop. Owns-guard warnings on tmp/ scratch scripts and on bite-proof CSS edits are expected (check the diff is empty at hand-back). run_gate on a wave refuses until its review has a verdict. Lanes sometimes claim commits they did not make: check `git log`. combat-display.component.css is at its 8 kB budget: rules go in combat-display.log.css. Text replies do not reach Jarvis: answer heartbeats with `report`.
- **Carry:** parked check/* branches, walk-doc branches w48..w56, w58/fu-244-walk, w59/fu-255-walk, w60/fu-252-walk, w61/fu-256-walk, w62/fu-263-walk, w63/fu-265-walk, w64/fu-268-walk, w65/fu-270-walk, w67/fu-275-walk, w68/fu-278-walk, w69/fu-280-walk, w70/fu-283-walk, w32/fu-138-fix3, fu-160 parked on owner OK for major upgrades, fu-246 parked (quiet window); empty branch w59/fu-254 (ac44958, in wave/w59). Merged lane branches kept (deletes are the owner's call).
- **Push:** the station pushes master after fast_forward; no wave branches pushed.
