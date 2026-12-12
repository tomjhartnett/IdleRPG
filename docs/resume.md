# Resume (PM handoff)

Read this first. Project: IdleRPG (Angular 22 on master since w23). Main branch: `master`; the main checkout stays on it (owner, 21 Oct).
Gate: `npm test -- --watch=false` (Karma, ChromeHeadless, singleRun; since dc-9 its `pretest` runs `ng lint` first), run only via run_gate (projectId 5f728de4-0d87-4abc-b49f-7c83d5d8ddc2) in a slot worktree whose node_modules match the commit (gate does not install). When fu-254 lands Jarvis sets it to `npm run gate`.

## w59 on master (3b7456d, gate 2de45282 EXIT 0 at f66e3e8); wave/w60 running. 2026-12-12. START HERE

- **Main: master = 3b7456d** (w59 fast-forwarded on merge approval inb_43842e82, pushed by the station). Gate 2de4528267e8b6a16f5c09b852e4af9b EXIT 0 at f66e3e88b3 (3b7456d is resume-only on top). Jarvis may now set the gate command to `npm run gate`.
- **w59 (done):** Gate 2de4528267e8b6a16f5c09b852e4af9b EXIT 0 at f66e3e88b3 (on the station); this commit is resume-only on top. Review rev_c1af1d2fa0b9: block, score 77; the one major (-1, fu-246 not delivered) fixed by moving fu-246 to w60 (dec_fe7aff7d, fu-261 done, dec_825dfc32); minors -4/-5 filed as fu-260 (w60, dec_949647f6), -2/-3 settled by dec_bb2e41e2.
- **w59 merged (checks in each handoff):** fu-247, fu-250, fu-251, fu-255, fu-241 (walk), fu-257 (tutorial overlay lazy: initial 1.18 MB, ~24.8 kB headroom), fu-254 (`npm run gate` verified: lint, build, smoke x2), fu-258 (smoke builds its own dev bundle into dist/smoke, ~3-4 min), fu-261.
- **Walk:** w59 flow walk + UI/UX critique on parked branch **w59/fu-255-walk** (bd94bdc + 5ac687f, slot-1; not merged). Nothing frozen; MED 2 (stale overkill line in the log) → fu-259 (w61).
- **Next:** w60 on wave/w60 (slot-6 board slot): fu-252 shots (dev server queued on lag hold), fu-260 shots + lint + 2nd spec run, then merge both, walk + critique, review, gate. fu-246 in the IdleRPG quiet window.
- **w60 (cut at 3b7456d):** fu-252 (w60/fu-252, slot-4; spec x2 green, build 1.18 MB after merging w59; shots lane running), fu-260 (w60/fu-260 fb15cdb, slot-5: 23 SUCCESS, 2 bites bit; shots, lint, 2nd run pending), fu-246 (perf re-measure, waits for the IdleRPG quiet window). **w61:** fu-256, fu-259 (after fu-252).
- **Slots:** slot-1 w59/fu-255-walk (parked); slot-2 frozen (wave/w32); slot-3 dirty by design (w28/fu-108); slot-4 w60/fu-252; slot-5 w60/fu-260; slot-6 wave/w60.
- **Lessons:** lanes keep claiming commits they did not make: briefs ask for the pasted `git log` line, PM verifies. Branches cut before a size fix must merge the wave before the budget check.
- **Carry:** parked check/* branches, walk-doc branches w48..w56, w58/fu-244-walk, w59/fu-255-walk, w32/fu-138-fix3, fu-160 parked on owner OK for major upgrades; empty branch w59/fu-254 (ac44958, in wave/w59). Merged lane branches kept (deletes are the owner's call).
- **Push:** the station pushes master after fast_forward; no wave branches pushed.
