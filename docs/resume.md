# Resume (PM handoff)

Read this first. Project: IdleRPG (Angular 22 on master since w23). Main branch: `master`; the main checkout stays on it (owner, 21 Oct).
Gate: `npm run gate` since w59 (pregate `ng lint`, then Karma ChromeHeadless, `ng build`, `node tools/smoke/run.mjs` which builds its own dev bundle into dist/smoke), run only via run_gate (projectId 5f728de4-0d87-4abc-b49f-7c83d5d8ddc2) in a slot worktree whose node_modules match the commit (gate does not install).
## w80 on master; wave/w81 running (fu-317, fu-318). 2026-12-15. START HERE

- **Main: master = 53ddd707** (= wave/w80 tip), fast-forwarded on merge approval inb_a235f424 and pushed by the station. Gate for master: e045170e EXIT 0 at 4ba7899 (station); 53ddd707 adds only board and resume on top.
- **w80 done:** fu-297 (Open button on every unlock toast), fu-313 (Sets roll line) with fu-316 folded. Review rev_9dd620346a7a pass 87. Walk parked w80/fu-313-walk 437da91 (HIGH 0, MED 5 -> fu-317, fu-318; LOW 8).
- **wave/w81** (slot-5, gate slot): cut from wave/w80 53ddd707; board 4592fbf9 and this commit on it. No lane merged yet; no review, no gate.
- **Lanes (code done and reviewed by the PM, not merged, both clean, nothing running):**
  - fu-317, slot-4, branch w81/fu-317 at da4fbd33: owned tile fits its frame at 1366, one disabled look for both roll buttons, readable "need N more", header button tied to its reason. CSS 7,948 bytes minified (budget 8,000). Done: prod build exit 0. **Left: PART B steps 2 to 6** (specs, bite, lint, dev build, shots), brief tools/audit/out/w81/brief.md in the slot. Queued at place 1.
  - fu-318, slot-6, branch w81/fu-318 at 8f6a19f2: 44 px Open and close buttons, endless motion removed, reduced-motion rule. **Left: all of part B** (prod build, specs, bite, lint, dev build, shots), brief tools/audit/out/w81/brief.md in the slot. Starts after fu-317: one heavy run at a time.
  - Before build for both tasks' shots: slot-6 tools/audit/out/w80/dist-walk (w80 source). Keep it.
- **Limits (Jarvis):** the 8 kB CSS budget is not raised; fu-317 keeps the disabled reason readable by screen readers as well as by eye; fu-318 changes neither when toasts appear nor where Open leads.
- **Next:** finish both lanes' checks, merge with merge_lane into wave/w81 (slot-5), walk + expert UI/UX critique on a parked branch (w81/fu-317-walk), request_review w81, run_gate slot-5, resume commit naming wave/w81, ready-to-merge (main..wave/w81).
- **Board:** w80 done; w81 running; fu-317 and fu-318 running (relaunch without re-approval); w81-walk recorded, branch not cut yet.
- **Owner goals:** og_7beb7e9d (g-backlog-dec) open.
- **Parked (carry, unchanged):** fu-246 (quiet window), fu-160 (owner OK on majors); scratch/walk branches check/w16-fix-check, check/fu-97-a22-wip, check/combined-dc10-fu117, check/dc10-old-templates, w29/walk, w32/fu-138-fix3, check/w48-all, w48/fu-183-walk, check/w49-all, check/w49-all2, w49/fu-203-walk, check/w50-all(+2), w50/fu-207-walk, walk branches w51..w71, w73/fu-287-walk, w74/fu-290-walk, w75/fu-299-walk, w76/fu-304-walk, w77/fu-307-walk, w78/fu-308-walk, w79/fu-310-walk, w80/fu-313-walk; scratch check/w73-all, check/w73-shots: kept, never merged. Merged lane heads kept: w80/fu-297, w80/fu-313, w80/fu-313-r2 (and earlier ones in the archive).
- **Slots:** slot-1 wave/w80 (on master, free); slot-4 w81/fu-317; slot-5 wave/w81; slot-6 w81/fu-318; slot-2 frozen (wave/w32); slot-3 dirty by design (w28/fu-108).
- **Leftovers:** none (folders match git worktree list; no locks, no prunable); stray file `.claude/worktrees/handoff-hv-1.md` (old, left as is).
- **Lessons:** when a lane is ready, try its launch once straight away; only a refused launch gets a "lag hold cleared". Briefs in slot scratch with record-and-commit per step let a refused lane resume without repeats. Lanes cannot redirect shell output to files: pipe to tail/grep. The PM cannot run scripts that read .jarvis/board.json or docs/resume-archive.md (file guard): use Edit. Briefs need a `Slot: <full path>` line or the owns guard is off.
- **Push:** the station pushes master after fast_forward; no wave branches pushed.
