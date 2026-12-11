# Resume (PM handoff)

Read this first. Project: IdleRPG (Angular 22 on master since w23). Main branch: `master`; the main checkout stays on it (owner, 21 Oct).
Gate: `npm test -- --watch=false` (Karma, ChromeHeadless, singleRun; since dc-9 its `pretest` runs `ng lint` first), run only via run_gate (projectId 5f728de4-0d87-4abc-b49f-7c83d5d8ddc2) in a slot worktree whose node_modules match the commit (gate does not install); use slot-6, never slot-1.

## w57 on master (68908fa, gate 125ae073 EXIT 0 at 0875605); wave/w58 running. 2026-12-11. START HERE

- **Main: master = 68908fa** (w57 fast-forwarded, pushed by the station; merge approved inb_9c6ea070). Gate: 125ae0733bb8c9e4522eadedb3c056b6 EXIT 0 at 0875605 (68908fa is resume-only on top). w51..w57 on master.
- **wave/w58 (slot-5, board slot):** cut from wave/w57 68908fa. Merged: fu-242 (95672bb). Running: fu-233 (slot-1, branch w58/fu-233), fu-239 (slot-6, w58/fu-239). w58/fu-248 (slot-4, 96030c2): checks still not run (pool full); relaunch its check lane.
- **wave/w57 (slot-5 holds it now; slot-1 detached because its untracked .claude/ blocks merge_lane):** fu-232 merged 4d9038c (specs for fu-231 rules + comment; lint clean, bites a/b/c bit, 55 SUCCESS in fu-232.md). Review rev_3fe45020af56 pass, score 92, no findings. **Gate: 125ae0733bb8c9e4522eadedb3c056b6 EXIT 0 at 0875605** (this resume commit is resume-only on top). Ready-to-merge filed against master..wave/w57; no more commits on wave/w57.
- **w58 (cut from wave/w57 after this commit):** approved fu-233..fu-245 (dec_85b1f822, dec_88bc317e) + fu-248, fu-249 (dec_bca21f14). Lanes done, not merged: w58/fu-242 (f916c0b, slot-4 used; CATCH.md audit, docs only), w58/fu-248 (16dcd08; optional DI lookups; lint clean, **tests + bite NOT run (lag hold): needs a check lane before merge**, commands in fu-248.md; review the item-filter catch removal at :56 in that run). Both branched from wave/w57 (= w58 base). Order: fu-233 after fu-232; fu-244 after fu-232 + fu-233; fu-245 after fu-243 + fu-244.
- **w59 (planned):** fu-246 (perf re-measure, after fu-243..fu-245), fu-247 (after fu-239), fu-250 (after fu-237), all approved.
- **Slots:** slot-1 detached at 48b9c20 (untracked .claude/pm-scratch); slot-2 frozen (wave/w32); slot-3 dirty by design (w28/fu-108); slot-4 w58/fu-248 (clean); slot-5 wave/w57; slot-6 detached at 0875605 (gate slot).
- **Carry:** unchanged from the archived block below (parked branches, walk-doc branches w48..w56, scratch check branches, fu-160 parked). New: w58/fu-242, w58/fu-248 (open, above).
- **Leftovers:** none new; stray `.claude/worktrees/handoff-hv-1.md` untouched.
- **Rules:** as in the archived block (Jarvis rules carry on).
