# Resume (PM handoff)

Read this first. Project: IdleRPG (Angular 22 on master since w23). Main branch: `master`; the main checkout stays on it (owner, 21 Oct).
Gate: `npm run gate` since w59 (pregate `ng lint`, then Karma ChromeHeadless, `ng build`, `node tools/smoke/run.mjs` which builds its own dev bundle into dist/smoke), run only via run_gate (projectId 5f728de4-0d87-4abc-b49f-7c83d5d8ddc2) in a slot worktree whose node_modules match the commit (gate does not install).
## wave/w81 gated and ready to merge; w82, w83 and w84 next (one shared gate and card). 2026-12-15. START HERE

- **Main: master = 53ddd707** (= wave/w80), gate e045170e EXIT 0 at 4ba7899. Moves to the wave/w81 tip on merge approval.
- **wave/w81** (slot-5, gate slot): gate 2e74de14 EXIT 0 at 44397a54 (station, smoke passed); this commit adds only board, resume and archive. Review rev_d6e2fd744004 pass 87, 2 minors (one -> fu-329; the other cannot happen). No commits here after its merge card is filed.
- **Merged into w81:** fu-321 bcfc3881 (docs), fu-317 cb86414a (Sets page), fu-318 c8c297a4 (unlock toast), fu-319 83e03b35 (Bestiary Space key), fu-320 882c07cb (steady tutorial highlight). All specs, bites and lint pass.
- **Walk:** w81/fu-317-walk 5076b379, parked: every step passed at 1366 and 1920, no page errors. HIGH 1 (Sets tooltip cut off, older than w81) -> fu-326; MED 3 -> fu-327, fu-328; LOW 4 noted.
- **w82 (cut wave/w82 from the w81 tip; code done on branches cut earlier, so merge wave/w82 in before the checks):**
  - fu-323, w82/fu-323 at 2ee56e4d: smithing target tags. Left: specs, bite, lint, shots (wide tiles went from 84 to 100 px; check nothing spills out).
  - fu-324, w82/fu-324 at dc984930: Sets stylesheet split (f1152b03 kept, dec_e72d4651; guard refusals in its handoff). Left: prod build, 30 specs, lint, before and after rects, computed styles and shots (before = slot-4 tools/audit/out/w81/dist-317-after).
  - fu-322, w82/fu-322 at 66aeaf23: reading done, one out-of-date test (layout.spec.ts:195-199). Left: the full browser suite in small batches, last of all, after fu-329; test edits only after the real run.
- **w83:** fu-325 (after fu-324), fu-327 (Bestiary focus, also on Escape, and the space), fu-329 (browser test, before fu-322's suite). **w84:** fu-326 with fu-328 folded in (after fu-325; ask Jarvis before changing tooltip.component.ts; check 1366, 1920 and 390 wide).
- **w82 + w83 + w84 share one gate and one merge card**; w84 drops out only if it would hold the gate up by more than about two hours. UI tasks need a walk and critique on that card.
- **Rules from Jarvis:** one heavy run at a time; try a launch once, take the turn when called; lane briefs use full paths for every write, and a refusal not marked recoverable means stop, no second tool. Next report at ready-to-merge or a real question.
- **Owner goals:** og_7beb7e9d (g-backlog-dec) open.
- **Parked (carry, unchanged):** fu-246 (quiet window), fu-160 (owner OK on majors); scratch/walk branches check/w16-fix-check, check/fu-97-a22-wip, check/combined-dc10-fu117, check/dc10-old-templates, w29/walk, w32/fu-138-fix3, check/w48-all, w48/fu-183-walk, check/w49-all, check/w49-all2, w49/fu-203-walk, check/w50-all(+2), w50/fu-207-walk, walk branches w51..w71, w73/fu-287-walk, w74/fu-290-walk, w75/fu-299-walk, w76/fu-304-walk, w77/fu-307-walk, w78/fu-308-walk, w79/fu-310-walk, w80/fu-313-walk, w81/fu-317-walk; scratch check/w73-all, check/w73-shots: kept, never merged. Merged lane heads kept: w81/fu-317 to w81/fu-321 (and earlier ones in the archive).
- **Slots:** slot-1 w82/fu-322 (free); slot-4 w82/fu-324; slot-5 wave/w81; slot-6 w81/fu-317-walk (free; keep tools/audit/out/w81/dist-walk as the before build for w82 to w84); slot-2 frozen (wave/w32); slot-3 dirty by design (w28/fu-108).
- **Leftovers:** none known; stray file `.claude/worktrees/handoff-hv-1.md` (old, left as is); untracked `.claude/` on master is left as it is (Jarvis).
- **Lessons:** a spec can pass on a module the game does not load (fu-318 close button): measure in the real build too. Put undo, test and restore of a bite in one command. Only `report` reaches Jarvis. The board and the archive are edited with the Edit tool only.
- **Push:** the station pushes master after fast_forward; no wave branches pushed.
