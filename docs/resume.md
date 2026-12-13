# Resume (PM handoff)

Read this first. Project: IdleRPG (Angular 22 on master since w23). Main branch: `master`; the main checkout stays on it (owner, 21 Oct).
Gate: `npm run gate` since w59 (pregate `ng lint`, then Karma ChromeHeadless, `ng build`, `node tools/smoke/run.mjs` which builds its own dev bundle into dist/smoke), run only via run_gate (projectId 5f728de4-0d87-4abc-b49f-7c83d5d8ddc2) in a slot worktree whose node_modules match the commit (gate does not install).

## wave/w69 gated, ready-to-merge (after w67, w68); wave/w70 cut from it. master = 537befe (w65). 2026-12-13. START HERE

- **Main: master = 537befe** (w65, pushed; gate c2174422 EXIT 0 at 750bc05).
- **Waiting for merge, in order (one card per wave; each card after the one before is on master):**
  1. **wave/w67** (w66+w67) tip ef01470, gate 2dcc3bebffa382a4bc4859d9b1caec40 EXIT 0 at afdb0f5, review rev_d6574652af44 pass 77, owner card inb_1d5f55f1.
  2. **wave/w68** tip 1bb4217, gate ad6898cc1fb9d2064482276254b11be5 EXIT 0 at 67b0746, review rev_b968892588be pass 90. Checklist passed; re-report ready-to-merge against master once w67 is on it.
  3. **wave/w69** (slot-6) tip = this commit, gate **461808d643912b504f0e12dc579dd449 EXIT 0 at d4a0260** (this commit is board/resume only), review **rev_08784eb05fcf pass 82** (1 minor, covered by fu-281). Earlier w69 gate ca6292ba stopped (superseded by the fu-280 r2 fix round, dec_3d387eeb).
  On each "merge approved": fast_forward that wave, record its EXIT for master, wave-done.
- **w69 merged:** fu-279 (4733f00: fr-ratio check, before-defeat shot retaken), fu-280 r1 (30901c6: 1400-1599 140px cards + 13px log; tall row) + r2 (74fb932: tall row only from 1600 wide, capped 640 px; 13px log up to 1760). All PM-checked: lint, spec 44, build, bites.
- **Walk:** parked branch **w69/fu-280-walk** (0810e52, slot-4; off the gated tip): walk caad839 (found 2560 worse -> r2) + re-walk after r2: HIGH 0, 2 MED (header chip "C b." at 1600-1760 -> fu-282; log font 13 -> 15 px at 1761, 16 -> 12 lines -> fu-283), 5 LOW; nothing worse than w68; no console errors.
- **w70 (wave/w70 cut from this commit):** fu-283 (log font step, log.css; dec_34cec517) and fu-282 (header chip, header.component.css; dec_c7c810fe) side by side; then fu-281 (stylesheet specs for 1400-1599, 1600-1760, tall-row rules; after fu-283; dec_bd293378). Lane branches w70/<task>.
- **Parked:** fu-246 (dec_7d047d03, quiet-machine measurement; ask Jarvis for a quiet window).
- **Slots:** slot-1 w69/fu-279 (merged; untracked `.claude/`); slot-2 frozen (wave/w32); slot-3 dirty by design (w28/fu-108); slot-4 w69/fu-280-walk (parked walk, clean); slot-5 wave/w68; slot-6 wave/w69.
- **Lessons:** under lag holds the PM runs lint/spec/build/bites itself on "run it now" and starts ng serve itself (hidden-launch) for lane shots; ng serve compiles slowly under load: lanes wait with a curl loop. Owns-guard warnings on tmp/ scratch scripts are expected. A walk can find a lane made things worse (w69 2560): fix it in the wave before its card (fix round on the host task). Lanes sometimes claim commits they did not make: check `git log`. combat-display.component.css is at its 8 kB budget: rules go in combat-display.log.css. Text replies do not reach Jarvis: answer heartbeats with `report`.
- **Carry:** parked check/* branches, walk-doc branches w48..w56, w58/fu-244-walk, w59/fu-255-walk, w60/fu-252-walk, w61/fu-256-walk, w62/fu-263-walk, w63/fu-265-walk, w64/fu-268-walk, w65/fu-270-walk, w67/fu-275-walk, w68/fu-278-walk, w69/fu-280-walk, w32/fu-138-fix3, fu-160 parked on owner OK for major upgrades, fu-246 parked (quiet window); empty branch w59/fu-254 (ac44958, in wave/w59). Merged lane branches kept (deletes are the owner's call).
- **Push:** the station pushes master after fast_forward; no wave branches pushed.
