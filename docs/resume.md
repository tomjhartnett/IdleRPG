# Resume (PM handoff)

Read this first. Project: IdleRPG (Angular 22 on master since w23). Main branch: `master`; the main checkout stays on it (owner, 21 Oct).
Gate: `npm test -- --watch=false` (Karma, ChromeHeadless, singleRun), run only via run_gate in a slot worktree whose node_modules match the commit (gate does not install).

## wave/w38 gated (40069908 EXIT 0 at 5920776), waits behind w33..w36 for its card; fu-108 lane running; 2026-12-08. START HERE

- **Main: master = b5665ce** (w32 fast_forward, pushed by the station). Gate e9c18f27 EXIT 0 at 4ace08c (b5665ce adds only board and resume).
- **Merge queue, in order (on "merge approved for <w>": fast_forward, report wave-done, then report ready-to-merge for the next):** w33 ready-to-merge SENT, waits on the owner (inb_ffa8ce14, reviewed tip eaf29d4; gate 4b4bdc48 EXIT 0 at 2f7c5f9; review rev_9f505859e5b5 pass 56). Then w34 (c5c903c2 EXIT 0 at 38a9755, head 760d71c); w35 (71c0ed0f EXIT 0 at dbf5f61, card tip dc6d89b); w36 (5448b878 EXIT 0 at 502139d, head df1cfad); then **w38** (this block). The details for each card are in docs/resume-archive.md (the w33..w36 blocks). Make no commits on wave/w33..w36, and none on wave/w38 after its card is filed.
- **wave/w38 (cut from the w36 resume df1cfad; slot-1 is its merge/board slot): GATED.** fu-156 (folds fu-157 and fu-152) is merged at 00ffbe3 (w38/fu-156-r2, fast-forward). The fu-152 Enter fix is in 00ffbe3: off-page, Enter goes back and the hint says "Go back" (Karma 88/88 overlay + service, bite 1 failed, lint 0). Review rev_2bc2a9a231e3 passed with score 82. Its 3 minors became fu-159; Jarvis approved finding 2 only (dec_91f5276b), folded into fu-158 in w39. Board 5920776. **Gate 40069908 EXIT 0 at 5920776** (slot-4, detached). Prod `ng build` at 5920776 is OK, with 1.33 MB of js+css (all chunks, raw). Walk + critique at 1366/1920 are in docs/handoffs/fu-156.md (shots docs/audit/2026-12/shots/fu156-*, fu152-*), done before the Enter-only fix. Only this resume commit comes after the gate.
- **ready-to-merge w38:** file it only once w36 is on master. Range main..wave/w38 (or wave/w36..wave/w38 until then). Tasks: fu-156 (with fu-157, fu-152). Review rev_2bc2a9a231e3: score 82. Shots: fu156-*/fu152-* .review.png.
- **w37 (Jarvis 2026-12-08: split).** fu-108 is unparked: lane w37/fu-108 in slot-6, cut from wave/w38 5920776, running `npm audit fix` with no majors (minimatch 10->11 stays out). When it is done and merged, report and wait. Where it merges: cut wave/w37 from the wave/w38 tip and merge w37/fu-108 there, then review, gate and report. fu-109, dc-9, fu-110 and fu-111 (the sims) stay held until Jarvis says the machine is quiet. slot-3 still holds the old uncommitted audit-fix lockfile on w28/fu-108 (Angular 14 base, stale); it is untouched and not used. Ask the owner before discarding it.
- **w39 (planned):** fu-158 (dec_dbd10322: off-page card shows only Go back + skip options, docked by the header; Relics step 1 gap at 1920; not the first-Tab item) + fu-159 folded (finding 2: fold the recordModal capture listener into the one otherModalOpen path; owns + docs/handoffs/fu-159.md). Branch w39/fu-158. Cut wave/w39 from the w38 tip (this resume commit); make the fold board edit on wave/w39.
- **Rules from Jarvis:**
  - Walk commits start with the task id.
  - A folded task's branch is named after its host.
  - UI waves need a walk + critique before the gate; browsers are muted.
  - Status reports go only at ready-to-merge, wave-done or a real question.
  - New task ids go to Jarvis via propose_followup before a lane starts.
  - A task's owns list its docs/handoffs/<id>.md and its shot globs.
  - Make no board or resume commits on master while a wave waits for its fast-forward.
- **Slots:**
  - slot-1: wave/w38 (merge/board).
  - slot-2: wave/w32 (frozen; stale Angular 14 node_modules, never gate there).
  - slot-3: w28/fu-108, dirty by design (stale).
  - slot-4: detached 5920776 (the w38 gate).
  - slot-5: w38/fu-156-r2 (merged, clean).
  - slot-6: w37/fu-108 lane.
- **Carry:**
  - Parked, kept, not merged: w32/fu-138-fix3 (dd5d743, dec_71792a0d); check/w16-fix-check (31b368d); check/fu-97-a22-wip (a0761d0); w22/fu-95 (1b9e57a, kept); w38/fu-156 (19e49a5, round 1, superseded).
  - fu-108 is now running (above).
  - Approved, not started: dc-9, fu-109..fu-111 (w37, quiet machine); fu-158 (+fu-159, w39).
  - Scratch, never merge: check/combined-dc10-fu117, check/dc10-old-templates, check/w25-all*, w29/walk.
  - Branch deletes are the owner's call.
- **Owner answers:** inb_6501a27d toast stays top-right (fu-136); inb_9983373b fu-152 "Card says 'This step is on the <page> page' with a Go back button that returns there and brings the highlight back".
- **Push:** the station pushes master after fast_forward. No wave branches are pushed.
