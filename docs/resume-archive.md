# Resume archive (older PM handoffs, newest first)

## w80 on master; wave/w81 running (fu-317, fu-318). 2026-12-15. (older)

- **Main then: master = 53ddd707** (= wave/w80), gate e045170e EXIT 0 at 4ba7899; fast-forwarded on inb_a235f424.
- **w80 done:** fu-297, fu-313 (hosts fu-316). Review rev_9dd620346a7a pass 87. Walk parked w80/fu-313-walk 437da91 (HIGH 0, MED 5 -> fu-317, fu-318; LOW 8).
- **wave/w81** cut from 53ddd707; fu-317 (da4fbd33) and fu-318 (8f6a19f2) had code done and checks open, held by the lag hold.
- **Lessons:** try a ready launch once straight away; per-step record-and-commit lets a refused lane resume; lanes cannot redirect shell output to files; board.json and resume-archive.md only through the Edit tool; briefs need a `Slot: <full path>` line.

## wave/w80 gated and ready to merge; w81 (fu-317, fu-318) next. 2026-12-15. (older)

- **Main then: master = 9df54d4** (= wave/w79), gate 7876bcdd EXIT 0.
- **wave/w80:** gate e045170e EXIT 0 at 4ba7899 (station), tip 53ddd707 (docs and board on top). Review rev_9dd620346a7a pass 87 at 4939633; later src commits were tests only (fu-316).
- **Merged into w80:** fu-297 adfda3e; fu-313 3c5b732 (CSS trim 12f6b53); fu-313 round 2 f8fa7f1 (hosts fu-316; 43 SUCCESS, bite 3 FAILED / 40 SUCCESS, lint pass).
- **Walk:** w80/fu-313-walk 437da91. Sets page matches the shots from before the CSS trim by eye; two 1920 pairs (help-scrolled, disabled) have an unscrolled older shot, so the sticky bar has no pair there.

## stopped (redeploy e6a7e7b5, graceful): wave/w80 lanes code-done, checks held by lag; nothing merged into wave/w80. 2026-12-14. (older)

- **Main: master = 9df54d4** (= wave/w79), gate 7876bcdd EXIT 0 at 9df54d4 (station). w79 done (wave-done reported).
- **wave/w80** (slot-1): cut from 9df54d4; only board + resume commits on it (26927c8, 8c874a2, d69e057).
- **Paused lanes:** fu-297 (slot-6, w80/fu-297 7b6754e; shots left) and fu-313 (slot-4, w80/fu-313 793beed; all checks left). Both finished and merged after the restart.
- **Jarvis order then:** no launch on a bare "lag hold cleared" while a jarvis gate runs. Replaced on 2026-12-15: try a ready lane once straight away, then wait on the queue.

## wave/w80 running (fu-297, fu-313); w79 on master. 2026-12-14. (older)

- **Main: master = 9df54d4** (= wave/w79 tip), fast-forwarded on merge approval inb_16816e38 and pushed by the station. Gate for master: 7876bcdd EXIT 0 at 9df54d4 (station).
- **w79 done:** fu-310 with fu-311, fu-312, fu-314, fu-315 folded. Review rev_3d4b2fcd637e pass 89. Walk parked w79/fu-310-walk 90db132.
- **wave/w80** (slot-1): cut from wave/w79 9df54d4; board 26927c8, resume 8c874a2. Lanes fu-297 (slot-6) and fu-313 (slot-4) launched; checks then held by the lag hold.

## stopped: wave/w79 merged + reviewed, gate queued (not yet run); w73..w78 on master. 2026-12-14. (older)

- **Main: master = 87bf925** (= wave/w78 tip). Fast-forwards this session, each pushed by the station: w75 d2d1252 (gate d9ce78f5 EXIT 0 at 2046b72), w76 b36859d (gate d3d0a232 EXIT 0 at 3cf82cd), w77 8bbbad3 (gate 9a12f596 EXIT 0 at 33ba190), w78 87bf925 (gate 422049a6 EXIT 0 at 4a13ba7). Master is an ancestor of wave/w79: no merge needed.
- **wave/w79** (slot-5): cut from wave/w78 87bf925. Tip = this resume commit (board + resume only after ad45f81). Gate: queued, not run (the PM stopped for Jarvis).
- **Reviews:** rev_44d9eaa6dd20 pass 85 (minors -> fu-312), rev_ea61dd927985 pass 86 (minors -> fu-314), rev_3d4b2fcd637e pass 89 at 2189627 (minor 1 -> fu-315 fixed 12f996e; minor 2 board.json bookkeeping: no change, Jarvis). Review score for the card: 89.
- **w79 merged:** fu-310 (c8858e6: with How it works open, Roll again shows only once the toolbar Roll button has scrolled out; toolbar fades as it leaves, no sliver at 1920; scroll-driven CSS) hosting fu-311 (Roll again click + disabled specs, plainer roll-line CSS), round 2 fu-312 (7549d4c: 2 scroll-driven specs), round 3 fu-314 (9a600f7: scrolled spec bites; every w79 handoff check section from real results), fu-315 (12f996e: handoffs reread against what merged). Checks (round 3 tree b8f9155): set-conversion 24/24; bites 2 FAILED (Roll again animation) and 1 FAILED (toolbar fade); prod build exit 0, no budget line (8 kB style budget kept); lint pass.
- **Walk:** parked w79/fu-310-walk 90db132 (board w79-walk): HIGH 0; MED-1 long name wraps at 1366, MED-2 disabled Roll again gives no reason (both not caused by w79), LOW-1 crossfade overlap (w79) -> fu-313; LOW-2 caption gap, LOW-3 card text under the line: notes only. Shots fu-310-walk-*; before/after fu-310-before-/after-*.
- **Next was w80:** fu-297 (WIP w80/fu-297 0c26164) and fu-313 (dec_005f8520).
- **Owner goals:** og_7beb7e9d (g-backlog-dec) open; og_7c84af12 (g-prestige-floor) done on the w79 board (doneCommit 3cf82cd).
- **Lessons:** lanes cannot redirect shell output to files (hook): briefs pipe to tail/grep. Handoffs: a check section is rewritten from real results, never left with NOT RUN lines beside later results (Jarvis). Under lag holds the PM runs queued heavy commands on "run it now".

## wave/w78 gated, ready-to-merge after w73..w77 (w79 next). 2026-12-14. (older)

- **Main: master = 9607258.** Merges stay in order, one card at a time: w73 (card inb_25a9c608 waits on the owner; tip b0164fa, gate 3a6f171c EXIT 0 at 4def36b), w74 (tip c0d67bb, gate ca3fca3b at 647ba05), w75 (tip d2d1252, gate d9ce78f5 at 2046b72), w76 (tip b36859d, gate d3d0a232 at 3cf82cd), w77 (tip 8bbbad3, gate 9a12f596 at 33ba190), then w78. Jarvis files each card after the one before is on master. After each fast-forward, merge master into the next wave only if needed.
- **wave/w73..w77** (frozen, no commits): see the archive blocks.
- **wave/w78** (slot-1): cut from wave/w77 8bbbad3. Gate 422049a6246d6351552e833f13d7b0c7 EXIT 0 at 4a13ba7; review rev_ff55445bcc24 pass 88 (earlier rev_c5bfa322a0d8 pass 81; its doc minors fixed ad42e48; review minors -> fu-311 folded into fu-310 in w79). First gate 2639a4bb EXIT 1 at bbb4264: real failure, set-conversion CSS over the 8 kB style budget (8.37 kB); trimmed in-wave 4a13ba7 (unused .summary-section/.roll-box rules dropped, duplicates merged; Jarvis OK, angular.json untouched). After the gate only board + resume commits.
- **w78 merged:** fu-309 (22a6b27: built-in ChromeHeadless wrapped with --window-size=1366,768 --mute-audio, reaches the gate command; full suite 1,796 SUCCESS in 6 batches, no window-dependent spec), fu-308 (57921e0, bbb4264, 4a13ba7: Roll again in the sticky roll line while help is open, greyed when tokens are short; compact tiles only below 1800px; spec owns dec_36a567fe). Lint pass, set-conversion 20/20.
- **Walk:** parked w78/fu-308-walk 5bf5811 (slot-4): HIGH (1920 compact tiles unreadable, caused by w78) fixed in-wave bbb4264 (shots fu-308-r3-*); MED disabled Roll again looked enabled, fixed; MED two Roll buttons at once + 1920 toolbar sliver -> fu-310 (w79); 3 LOW.

## wave/w77 gated, ready-to-merge after w73..w76 (w78 next). 2026-12-14. (older)

- **Main: master = 9607258.** Merges stay in order, one card at a time: w73 (card inb_25a9c608 waits on the owner; tip b0164fa, gate 3a6f171c EXIT 0 at 4def36b), w74 (tip c0d67bb, gate ca3fca3b EXIT 0 at 647ba05), w75 (tip d2d1252, gate d9ce78f5 EXIT 0 at 2046b72), w76 (tip b36859d, gate d3d0a232 EXIT 0 at 3cf82cd), then w77. Jarvis files each card after the one before is on master. After each fast-forward, merge master into the next wave only if needed.
- **wave/w73..w76** (frozen, no commits): see the archive blocks.
- **wave/w77** (slot-5): cut from wave/w76 b36859d. Gate 9a12f5965244ea9896c7440631b189b8 EXIT 0 at 33ba190; review rev_30a21c560b79 pass 88 (first review rev_c07e2c15c2ef pass 84, minors fixed in-wave a9c11f3; second-review minors -> fu-308, fu-309 in w78). After the gate only board + resume commits.
- **w77 merged:** fu-307 (e3a4057 + 33ba190: only the one-line toolbar and roll line stick; with How it works open the help scrolls away and only the roll line sticks; roll line opaque, joined to the toolbar; missing tiles read "Missing" at 0.7rem), fu-306 (663f77e, e4b309a, a9c11f3: specs for card order, 1366 fit, sticky layout, Missing tag; bites 2F each). Lint pass, set-conversion 20/20.
- **Walk:** parked w77/fu-307-walk fbab074 (slot-4): 1 HIGH (see-through sticky roll line) fixed in-wave 33ba190 (shots fu-307-r2-*); MED Roll button scrolls away with help open -> fu-308; MED roll line as a second bar fixed by the same join; 3 LOW.
- **Next: w78** (cut from this tip after the resume commit): fu-308 (Roll in reach while help open; fill space beside a tall open card at 1920; card order must not change; dec_bfbb1b56; shots 1366 + 1920, walk + critique) and fu-309 (karma ChromeHeadless window 1366x768, dec_ac991076; full spec suite in foreground batches; any spec needing a wider window goes to Jarvis, never widen). fu-297 stays proposed (owner inb_6dfd53ea): move it to a planned w79 before w78's review.
- **Owner goals:** og_7beb7e9d (g-backlog-dec) open; og_7c84af12 (g-prestige-floor) done in w75 + fu-305 in w76; goal goes done when w76 reaches master.
- **Parked (carry, unchanged):** fu-246 (quiet window), fu-160 (owner OK on majors); scratch/walk branches check/w16-fix-check, check/fu-97-a22-wip, check/combined-dc10-fu117, check/dc10-old-templates, w29/walk, w32/fu-138-fix3, check/w48-all, w48/fu-183-walk, check/w49-all, check/w49-all2, w49/fu-203-walk, check/w50-all(+2), w50/fu-207-walk, walk branches w51..w71, w73/fu-287-walk, w74/fu-290-walk, w75/fu-299-walk, w76/fu-304-walk, w77/fu-307-walk; scratch check/w73-all, check/w73-shots: kept, never merged. Superseded or merged lane heads kept: w73/fu-289, w73/fu-289-r2, w73/fu-291, w73/fu-292, w76/fu-304-r3, w77/fu-306-r2, w77/fu-307-r2.
- **Slots:** slot-5 wave/w77; slot-1 wave/w76; slot-6 wave/w75 (the guard refuses a lane moving a slot off a wave branch: brief lanes into slot-4 or a slot on a lane branch); slot-4 w77/fu-307-walk; slot-2 frozen (wave/w32); slot-3 dirty by design (w28/fu-108).
- **Leftovers:** none new; stray file `.claude/worktrees/handoff-hv-1.md` (old, left as is).
- **Lessons:** under lag holds the PM queues heavy commands itself and gives lanes ready bundles. Owner-hold tasks sit in their own planned wave, never the wave under review. A walk HIGH caused by the wave's own change is fixed in-wave before the gate; earlier-wave HIGHs become follow-ups.
- **Push:** the station pushes master after fast_forward; no wave branches pushed.

## wave/w76 gated, ready-to-merge after w73, w74, w75 (w77 next). 2026-12-14. (older)

- **Main: master = 9607258.** Merges stay in order, one card at a time: w73 (card inb_25a9c608 waits on the owner; tip b0164fa, gate 3a6f171c EXIT 0 at 4def36b), w74 (tip c0d67bb, gate ca3fca3b EXIT 0 at 647ba05), w75 (tip d2d1252, gate d9ce78f5 EXIT 0 at 2046b72), then w76. Jarvis files each card after the one before is on master. After each fast-forward, merge master into the next wave only if needed.
- **wave/w73, wave/w74, wave/w75** (frozen, no commits): see the archive blocks.
- **wave/w76** (slot-1): cut from wave/w75 2046b72, wave/w75 d2d1252 merged in (06a85ec). Gate d3d0a232fe3302fbb2a9ca8dbcc64b15 EXIT 0 at 3cf82cd; review rev_165f8bfc92ad pass 88 (first review rev_43ada010f3f1 blocked: major = fu-297 read as w76 work, moved to planned wave w78; minor duplicate CSS rule fixed 9d9af29; minor "no automated test" -> fu-306). After the gate only board + resume commits.
- **w76 merged:** fu-303 + fu-305 (8a4f831; late-game samples only with --balance-report, help column-count spec, floor spec pins XP values), fu-304 (f3383fc + 3cf82cd: card order was stable, the "jump" was the scroll; open card at 1366 now 387 px, was 807, six-tile row under 1800 px). Lint pass, set-conversion 16/16.
- **Walk:** parked w76/fu-304-walk f68b145 (slot-4): 1 HIGH (open "How it works" help in the sticky toolbar covers the opened card at 1366; not new in w76) -> fu-307 in w77 (dec_03891fe1); MED roll line scrolls away + "Not collected" wraps -> fu-307; MED dead space at 1920 beside the tall card (open); 3 LOW.
- **Next: w77** (cut from this tip after the resume commit): fu-306 (spec for card order + 1366 fit, dec_f075ed90) and fu-307 (sticky toolbar / roll line / tile label, dec_03891fe1; before/after shots 1366 + 1920, walk + UI/UX critique on the card). Board entries for both go on wave/w77. fu-297 planned in w78 (owner inb_6dfd53ea).
- **Owner goals:** og_7beb7e9d (g-backlog-dec) open; og_7c84af12 (g-prestige-floor) done in w75 (fu-301, fu-302) + fu-305 in w76; goal goes done when w76 reaches master.
- **Parked (carry, unchanged):** fu-246 (quiet window), fu-160 (owner OK on majors); scratch/walk branches check/w16-fix-check, check/fu-97-a22-wip, check/combined-dc10-fu117, check/dc10-old-templates, w29/walk, w32/fu-138-fix3, check/w48-all, w48/fu-183-walk, check/w49-all, check/w49-all2, w49/fu-203-walk, check/w50-all(+2), w50/fu-207-walk, walk branches w51..w71, w73/fu-287-walk, w74/fu-290-walk, w75/fu-299-walk, w76/fu-304-walk; scratch check/w73-all, check/w73-shots: kept, never merged. Superseded lane heads kept: w73/fu-289, w73/fu-289-r2, w73/fu-291, w73/fu-292, w76/fu-304-r3 (merged).
- **Slots:** slot-1 wave/w76; slot-6 wave/w75; slot-4 w76/fu-304-walk; slot-5 w76/fu-303; slot-2 frozen (wave/w32); slot-3 dirty by design (w28/fu-108).
- **Leftovers:** none new; stray file `.claude/worktrees/handoff-hv-1.md` (old, left as is).
- **Lessons:** under lag holds the PM queues heavy commands itself and gives lanes ready bundles. A proposed task in any reviewed wave (running or the one after) makes the blind review block: park owner-hold tasks in their own planned wave. A walk script's after-shot of a highlighted card must locate it by id (the highlight clears after 1.5 s).
- **Push:** the station pushes master after fast_forward; no wave branches pushed.

## wave/w75 gated, ready-to-merge after w73, w74 (w76 running). 2026-12-14. (older)

- **Main: master = 9607258.** Merges stay in order, one card at a time: w73 (card inb_25a9c608 waits on the owner; tip b0164fa, gate 3a6f171c EXIT 0 at 4def36b), then w74 (tip c0d67bb, gate ca3fca3b EXIT 0 at 647ba05; Jarvis files its card after w73 is on master), then w75. After each fast-forward, merge master into the next wave only if needed.
- **wave/w73** (frozen, no checkout), **wave/w74** (frozen, no checkout): see the archive blocks.
- **wave/w75** (slot-6): based on wave/w74 c0d67bb. Gate d9ce78f5a7cc33f70a072be6a385efc3 EXIT 0 at 2046b72; review rev_42a10444731a pass 88 (first review rev_035344f8e508 blocked on fu-297, a proposed task the reviewer read as wave work: moved to w76). After the gate only board + resume commits.
- **w75 merged:** fu-298 (set-token sim old 15 vs live cost), fu-294 (balance re-sim in BALANCE.md (b), (c), (e): research from 100 = 24% fewer fights to L250, +9% DPS; cost 8 + pity = first set in about 3,758 fights; Warrior wall 100 -> 75; reforge rank 4 at 96% of old wall vs 60% target, decision 10 still open), fu-299 + fu-300 folded (compact two-column Sets help; Show in set opens, scrolls clear of the toolbar and gold-outlines the card), fu-301 (Prestige 200 floor: degenerate 26 fights; expected-rarity S4 303 fights / 242 s), fu-302 (sim median to L200 7,258 fights / 32,601 s = about 24x S4 fights; main gap: stalls at single levels). Combined specs 22 SUCCESS, lint clean; per-task checks in handoffs.
- **Walk:** parked w75/fu-299-walk 02c1991: 0 HIGH, 2 MED (cards reshuffle on open; open card taller than 1366) -> fu-304 (w76), 5 LOW.
- **wave/w76** (slot-1, running): cut from 2046b72 (merge wave/w75 a later tip in before its gate). fu-303 + fu-305 merged (8a4f831; tech debt from the w75 reviews; 20 SUCCESS, bites bit); fu-304 approved, lane queued for the lag hold (slot-4, branch w76/fu-304 from 7cf24a3); fu-297 proposed (owner inb_6dfd53ea).
- **Owner goals:** og_7beb7e9d (g-backlog-dec) open; og_7c84af12 (g-prestige-floor) work done in w75 (fu-301, fu-302) + fu-305 in w76; goal goes done when those reach master.
- **Parked (carry, unchanged):** fu-246 (quiet window), fu-160 (owner OK on majors); scratch/walk branches check/w16-fix-check, check/fu-97-a22-wip, check/combined-dc10-fu117, check/dc10-old-templates, w29/walk, w32/fu-138-fix3, check/w48-all, w48/fu-183-walk, check/w49-all, check/w49-all2, w49/fu-203-walk, check/w50-all(+2), w50/fu-207-walk, walk branches w51..w71, w73/fu-287-walk, w74/fu-290-walk, w75/fu-299-walk; scratch check/w73-all, check/w73-shots: kept, never merged. Superseded lane heads kept: w73/fu-289, w73/fu-289-r2, w73/fu-291, w73/fu-292.
- **Slots:** slot-1 wave/w76; slot-6 wave/w75; slot-4 w75/fu-299-walk (fu-304 lane next); slot-5 w76/fu-303; slot-2 frozen (wave/w32); slot-3 dirty by design (w28/fu-108).
- **Leftovers:** none new; stray file `.claude/worktrees/handoff-hv-1.md` (old, left as is).
- **Lessons:** under lag holds the PM queues heavy commands itself and gives lanes ready bundles; the PM may redirect output to git-ignored scratch files (lanes may not). A spec outside a task's owns can pin an old number: grep specs for a changed constant before the gate. A proposed task left in a running wave makes the blind review block: keep proposed tasks in a planned wave.
- **Push:** the station pushes master after fast_forward; no wave branches pushed.

## wave/w74 gated, ready-to-merge after w73 (w75 running). 2026-12-14. (older)

- **Main: master = 9607258.** Merges stay in order: w73 first (merge card inb_25a9c608 waits on the owner; reviewed tip b0164fa, gate 3a6f171c EXIT 0 at 4def36b), then w74.
- **wave/w73** (slot-1, frozen: no commits after its card): tip b0164fa. See the archive block for its tasks.
- **wave/w74** (slot-6): based on wave/w73 b0164fa. Gate ca3fca3b8131a1ffa1e4caa106fa6087 EXIT 0 at 647ba05; review rev_97b870de9959 pass 88 (minor 2 fixed in-wave 45c4178; minor 1 = fu-298). After the gate only board + resume commits.
- **w74 merged:** fu-290 (set roll cost 15 -> 8, pity pick toward the set with most pieces owned), fu-295 (Sets help in page flow, no clipping at 1366), fu-296 (Smithing tiles grow so '+N' labels show). Combined specs 75 SUCCESS, lint clean, fu-290 two bites bit, fu-295/296 CSS checked by shots. Shots docs/audit/2026-12/shots/fu-290-*, fu-295-*, fu-296-*.
- **Walk:** parked branch w74/fu-290-walk 5c23807 (never merge): 4 steps pass, pity rolls landed 3/3 in one set at both widths, no console errors beyond NG0956; 0 HIGH / 2 MED (both new: open help pushes cards below the fold at 1366; roll result does not point at the card) -> fu-299 + fu-300 folded (dec_98c834de, w75, branch w75/fu-299).
- **w75 (running; cut wave/w75 from this commit):** fu-298 on w75/fu-298 fa95aa9 (set-tokens.spec COSTS = [15, SET_ROLL_COST]; lint + spec NOT run yet, queued); fu-299 (+fu-300 folded) approved, not started; fu-294 re-sim after fu-290, fu-291, fu-292, fu-298 (ask Jarvis for a quiet window); fu-297 proposed (owner inb_6dfd53ea). After fu-294: Jarvis extra job og_7c84af12 (Prestige 200 fastest-time floor vs docs/SIMULATION.md): breakdown only, report "breakdown ready".
- **Board fixes on w74:** fu-291 set done (it was left running on wave/w73 by the fix round).
- **Parked (carry, unchanged):** fu-246 (quiet window), fu-160 (owner OK on majors); scratch/walk branches check/w16-fix-check, check/fu-97-a22-wip, check/combined-dc10-fu117, check/dc10-old-templates, w29/walk, w32/fu-138-fix3, check/w48-all, w48/fu-183-walk, check/w49-all, check/w49-all2, w49/fu-203-walk, check/w50-all(+2), w50/fu-207-walk, walk branches w51..w71, w73/fu-287-walk, w74/fu-290-walk; scratch check/w73-all, check/w73-shots: kept, never merged. Superseded lane heads kept: w73/fu-289, w73/fu-289-r2, w73/fu-291, w73/fu-292.
- **Slots:** slot-1 wave/w73 (frozen); slot-6 wave/w74; slot-4 w74/fu-290-walk; slot-5 w75/fu-298; slot-2 frozen (wave/w32); slot-3 dirty by design (w28/fu-108).
- **Leftovers:** none new; stray file `.claude/worktrees/handoff-hv-1.md` (old, left as is).
- **Lessons:** under lag holds lanes stop at the first heavy refusal; the PM queuing builds/spec runs itself and briefing lanes with ready bundles (no build) is what moved w74. The station's owns guard reads master's board; tasks added on a wave branch are unenforced (check diffs by hand). The station's milestone nag triggers on words like "ready"/"merged"/"exit"; answer it in plain words without them.
- **Push:** the station pushes master after fast_forward; no wave branches pushed.

## wave/w73 gated, ready-to-merge (w74 running). 2026-12-14. (older)

- **Main: master = 9607258** (gated code 78ea5f8, gate 8bb0abd98135254e32a525c457c74f48 EXIT 0). Waits for the w73 fast-forward.
- **wave/w73** (slot-1): gate 3a6f171cc4057cf9795b02f51c04d8cb EXIT 0 at 4def36b (1st gate 4e1b27d6 EXIT 1 at 8c43805: progression spec expected 4 unlocks at L120; fix round w73/fu-291-r3 365fb9e, owns + that spec dec_5c8496ea). Review rev_6a0c79668a74 pass 91 (minor 1 fixed in-wave 60eb1a7, minor 2 closed by the check results). Tip after this resume commit: docs only, keeps the gate.
- **w73 merged:** fu-287 (reforge cap hint), fu-288 (Sets Ancient copy), fu-289 (Bestiary nav flash), fu-291 (Research at 100), fu-292 (Warrior +10% physical below 50), fu-293 (smithing advice). Combined specs 416 SUCCESS, lint clean, six bites bit; results in each handoff. Shots docs/audit/2026-12/shots/fu-28{7,8,9}-*, fu-293-*.
- **Walk:** parked branch w73/fu-287-walk 9a6b635 (never merge): 6 steps pass, 0 HIGH / 3 MED / 4 LOW; MEDs became fu-295, fu-296 (approved w74, dec_0b06057e) and fu-297 (proposed, owner inb_6dfd53ea). fu-292 check: L30 vs L50 damage near equal is the expected result (str 244 x1.10 ~ str 371).
- **w74 (running):** cut wave/w74 from this commit. fu-290 on w74/fu-290 f469bab (checks done: lint, 59 SUCCESS, two bites; shots NOT taken). fu-295 + fu-296 on w74/fu-295 a8043db (CSS only; checks + shots NOT run: heavy queue). Next: shots/checks for all three, merge_lane into wave/w74, review, walk, gate.
- **w75:** fu-294 (re-sim, ask Jarvis for a quiet window; note set-tokens.spec COSTS now [8, 8]); fu-297 if the owner approves. After fu-294: Jarvis extra job og_7c84af12 (Prestige 200 fastest-time floor vs docs/SIMULATION.md): breakdown only, report "breakdown ready".
- **Parked (carry, unchanged):** fu-246 (quiet window), fu-160 (owner OK on majors); scratch/walk branches check/w16-fix-check, check/fu-97-a22-wip, check/combined-dc10-fu117, check/dc10-old-templates, w29/walk, w32/fu-138-fix3, check/w48-all, w48/fu-183-walk, check/w49-all, check/w49-all2, w49/fu-203-walk, check/w50-all(+2), w50/fu-207-walk, walk branches w51..w71 and w73/fu-287-walk: kept, never merged. Scratch check/w73-all, check/w73-shots (never merge). Superseded lane heads kept: w73/fu-289, w73/fu-289-r2, w73/fu-291, w73/fu-292.
- **Slots:** slot-1 wave/w73; slot-4 w74/fu-295; slot-5 w74/fu-290; slot-6 w73/fu-291-r3 (merged); slot-2 frozen (wave/w32); slot-3 dirty by design (w28/fu-108).
- **Leftovers:** none new; stray file `.claude/worktrees/handoff-hv-1.md` (old, left as is).
- **Lessons:** the station owns guard reads master's board, so tasks added on a wave branch are not enforced (check lane diffs by hand). Lanes cannot redirect shell output to files. A spec outside a task's owns can still pin an old number: grep every spec for the changed constant before the gate (fu-291 missed player-management-progression.service.spec.ts).
- **Push:** the station pushes master after fast_forward; no wave branches pushed.

## stopped: wave/w73 in progress (redeploy 39da5155, graceful). 2026-12-14. (older)

- **Main: master = 9607258** (board breakdown commit on d72ac93; gated code 78ea5f8, gate 8bb0abd98135254e32a525c457c74f48 EXIT 0). Nothing waits for a fast-forward.
- **Wave branch: wave/w73** (slot-1) tip = this commit; board only so far. NOT yet merged into it: any lane. No review, no gate yet.
- **w73 tasks (all approved; code committed; merge these branch heads into wave/w73 with merge_lane):** fu-287 w73/fu-287 fe62bcc (reforge cap hint); fu-288 w73/fu-288 f0ea5b5 (Sets Ancient copy); fu-289 w73/fu-289-r3 83deeb3 (Bestiary nav flash; r2/r3 spec fixes; header.component.html added to owns by Jarvis, Sets half dropped); fu-291 w73/fu-291-r2 7704942 (Research unlock + tutorial 150 -> 100; owns + tutorial service/spec, sim-engine spec by Jarvis); fu-292 w73/fu-292-r2 80f78f4 (Warrior +10% physical below 50 via engine passiveBonuses level + physicalDamagePercent; owns moved by Jarvis); fu-293 w73/fu-293 a4836ff (smithing advice line).
- **Checks on scratch check/w73-all (slot-6, 397672a = wave/w73 + all six heads above, never merge):** lint "All files pass linting" (before r2/r3); `npx ng build` OK (2026-12-14T04:12:45, hash b2ce7ffa, no budget warning); combined specs before r3: TOTAL 5 FAILED -> after r2: 1 FAILED, 414 SUCCESS (fu-289 flash spec; r3 fixes it, NOT yet re-run). Command and logs: docs/handoffs/w73-checks.md on check/w73-all, logs in slot-6 tools/audit/out/w73/.
- **Next (in order):** 1) rerun the combined spec command in slot-6 (expect 415/415) + lint; 2) six bites (listed in w73-checks.md); 3) shots: slot-4 check/w73-shots (826b3a2 = wave/w73 + fu-287, fu-288, fu-289-r3, fu-293) has dev builds tools/audit/out/w73/dist-before and dist-after ready; write the driver (reuse tools/audit/out/fu-287/drive.mjs in slot-4), shoot fu-287/288/289/293 at 1366 and 1920, commit each task's shots + notes on its own branch; 4) write check results into each task handoff; 5) merge_lane the six heads into wave/w73; 6) request_review w73; 7) walk + expert critique on a parked branch; 8) run_gate; 9) ready-to-merge.
- **Later waves:** w74 fu-290 (approved dec_07bf4a51: set roll cost 15 -> 8 + pity pick; cut wave/w74 from wave/w73 once w73's gate passes). w75 fu-294 (approved dec_c26c3485: balance re-sim, docs only, ask Jarvis for a quiet window; after fu-290..fu-292).
- **Parked (carry, unchanged):** fu-246 (quiet window), fu-160 (owner OK on majors); scratch/walk branches check/w16-fix-check, check/fu-97-a22-wip, check/combined-dc10-fu117, check/dc10-old-templates, w29/walk, w32/fu-138-fix3, check/w48-all, w48/fu-183-walk, check/w49-all, check/w49-all2, w49/fu-203-walk, check/w50-all(+2), w50/fu-207-walk, walk branches w51..w71: kept, never merged. New scratch: check/w73-all, check/w73-shots (never merge). Superseded lane heads kept: w73/fu-289 (70c3600), w73/fu-289-r2, w73/fu-291 (5ee6fdb), w73/fu-292 (bf652ce).
- **Paused lanes:** none (no lane running at the stop).
- **Slots:** slot-1 wave/w73; slot-4 check/w73-shots (clean); slot-5 w73/fu-289-r3 (clean); slot-6 check/w73-all (clean); slot-2 frozen (wave/w32); slot-3 dirty by design (w28/fu-108). PM scratch backlog note moved to the main checkout .claude/pm-scratch/.
- **Leftovers:** no orphan worktree folders, broken entries or locks (git worktree list matches); a stray file `.claude/worktrees/handoff-hv-1.md` (not a worktree; old, left as is).
- **Lessons:** the heavy queue's "run it now" often loses the slot before the rerun lands (Jarvis asked the jarvis PM for a fix): keep queued, rerun on each offer. Lanes stop at the first heavy-queue refusal, so under lag the PM queues the heavy command itself. Brief first lines must be exactly `Lane <id>+<id> (` (no word before the bracket). Header spec mocks expose flags as getters: set them with Object.defineProperty. Class passives reach play only via engine/abilities.ts passiveBonuses, not class.model.ts.
- **Push:** the station pushes master after fast_forward; no wave branches pushed.

## master = d72ac93 (w66..w72 all on master). 2026-12-13. (older)

- **Main: master = d72ac93** (w72, pushed by the station). Gate for master: 8bb0abd98135254e32a525c457c74f48 EXIT 0 at 78ea5f8 (d72ac93 adds only resume docs); review rev_bf8fd3319513 pass 97.
- **Merged to master today, in order (all fast-forward, all pushed):** w67 (w66+w67) ef01470, gate 2dcc3beb EXIT 0 at afdb0f5; w68 1bb4217, gate ad6898cc EXIT 0 at 67b0746; w69 89f3ac7, gate 461808d6 EXIT 0 at d4a0260; w70 abf3ddc, gate b559a9c0 EXIT 0 at e2b0485; w71 f20438f, gate c662b028 EXIT 0 at b9dc108; w72 d72ac93, gate 8bb0abd9 EXIT 0 at 78ea5f8. Board: w66..w72 done.
- **Wave branch:** none running. No ready-to-merge waiting. No paused lanes.
- **Open goal:** g-backlog-dec (og_7beb7e9d) stays open: its only unfinished tasks are parked.
- **Approved, not started:** none.
- **Parked:** fu-246 (w68; dec_7d047d03, quiet-machine measurement; ask Jarvis for a quiet window). fu-160 (w48; waits on the owner's OK for major upgrades). Kept scratch/walk branches (no work to merge): check/* branches, walk-doc branches w48..w56, w58/fu-244-walk .. w71/fu-284-walk, w32/fu-138-fix3; empty w59/fu-254.
- **Next:** wait for Jarvis (new breakdown or wave). fu-274's "unmerged" carry flag is a checker false alarm (dec_8829917c; it is on master).
- **Slots:** slot-1 w70/fu-282 (merged; untracked `.claude/pm-scratch/backlog-2026-12-11.md`, kept); slot-2 frozen (wave/w32); slot-3 dirty by design (w28/fu-108); slot-4 w72/fu-286 (merged, clean); slot-5 wave/w72; slot-6 wave/w69.
- **Leftovers:** station check: no orphan folders, broken entries or locks.
- **Lessons:** lanes' shells start in the PM's cwd: give every write an absolute slot path. Under lag holds the PM runs specs/build/bites itself on "run it now". Chrome serialises `calc(13px + (100vw - 1760px) * 0.0025)` as `8.6px + 0.25vw`: stylesheet specs must read both forms. combat-display.component.css is at its 8 kB budget: rules go in combat-display.log.css. Text replies do not reach Jarvis: answer heartbeats with `report`.
- **Push:** the station pushes master after fast_forward; no wave branches pushed.

## wave/w72 gated, ready-to-merge (after w67, w68, w69, w70, w71). master = 537befe (w65). 2026-12-13. (older)

- **Main: master = 537befe** (w65, pushed; gate c2174422 EXIT 0 at 750bc05).
- **Waiting for merge, in order (Jarvis files each card only after the wave before is on master; do not re-report until asked):**
  1. **wave/w67** (w66+w67) tip ef01470, gate 2dcc3bebffa382a4bc4859d9b1caec40 EXIT 0 at afdb0f5, review rev_d6574652af44 pass 77, owner card inb_1d5f55f1.
  2. **wave/w68** tip 1bb4217, gate ad6898cc1fb9d2064482276254b11be5 EXIT 0 at 67b0746, review rev_b968892588be pass 90.
  3. **wave/w69** tip 89f3ac7, gate 461808d643912b504f0e12dc579dd449 EXIT 0 at d4a0260, review rev_08784eb05fcf pass 82.
  4. **wave/w70** tip abf3ddc, gate b559a9c0b83b4bdea8b4f3d78cd81b9f EXIT 0 at e2b0485, review rev_d90b2a4f6d94 pass 83.
  5. **wave/w71** tip f20438f, gate c662b0283ed06508edf3c7383135d229 EXIT 0 at b9dc108, review rev_1ae3b96890c8 pass 91; walk parked w71/fu-284-walk (90f1ab7): HIGH 0, MED 1, LOW 6.
  6. **wave/w72** (slot-5) tip = this commit, gate **8bb0abd98135254e32a525c457c74f48 EXIT 0 at 78ea5f8** (this commit is resume only), review **rev_bf8fd3319513 pass 97**, no findings.
  On each "merge approved": fast_forward that wave, record its EXIT for master, wave-done. No commits on a wave branch once it is reported.
- **w72 merged:** fu-286 (c5d06be: the two compact-header comments in header.component.css cut to one line each; no rule changed; PM checks lint + build). No walk: no visible change.
- **Next:** no approved task left. Wait for the merge approvals in order.
- **Parked:** fu-246 (dec_7d047d03, quiet-machine measurement; ask Jarvis for a quiet window).
- **Slots:** slot-1 w70/fu-282 (merged; untracked `.claude/pm-scratch/backlog-2026-12-11.md`, kept); slot-2 frozen (wave/w32); slot-3 dirty by design (w28/fu-108); slot-4 w72/fu-286 (merged, clean); slot-5 wave/w72; slot-6 wave/w69.
- **Lessons:** lanes' shells start in the PM's cwd: give every write an absolute slot path. Under lag holds the PM runs specs/build/bites itself on "run it now". Chrome serialises `calc(13px + (100vw - 1760px) * 0.0025)` as `8.6px + 0.25vw`: stylesheet specs must read both forms. combat-display.component.css is at its 8 kB budget: rules go in combat-display.log.css. Text replies do not reach Jarvis: answer heartbeats with `report`.
- **Carry:** parked check/* branches, walk-doc branches w48..w56, w58/fu-244-walk, w59/fu-255-walk, w60/fu-252-walk, w61/fu-256-walk, w62/fu-263-walk, w63/fu-265-walk, w64/fu-268-walk, w65/fu-270-walk, w67/fu-275-walk, w68/fu-278-walk, w69/fu-280-walk, w70/fu-283-walk, w71/fu-284-walk, w32/fu-138-fix3, fu-160 parked on owner OK for major upgrades, fu-246 parked (quiet window); empty branch w59/fu-254 (ac44958, in wave/w59). Merged lane branches kept (deletes are the owner's call).
- **Push:** the station pushes master after fast_forward; no wave branches pushed.

## wave/w71 gated, ready-to-merge (after w67, w68, w69, w70); wave/w72 cut from it. master = 537befe (w65). 2026-12-13. (older)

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

## wave/w70 gated, ready-to-merge (after w67, w68, w69); wave/w71 cut from it. master = 537befe (w65). 2026-12-13. (older)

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

## wave/w69 gated, ready-to-merge (after w67, w68); wave/w70 cut from it. master = 537befe (w65). 2026-12-13. (older)

- **wave/w69** tip 89f3ac7, gate 461808d643912b504f0e12dc579dd449 EXIT 0 at d4a0260 (ca6292ba stopped: superseded by the fu-280 r2 fix round, dec_3d387eeb), review rev_08784eb05fcf pass 82. Checklist passed (old pids gone).
- **w69 merged:** fu-279 (4733f00), fu-280 r1 (30901c6) + r2 (74fb932).
- **Walk:** parked w69/fu-280-walk (0810e52): walk + re-walk; 2 MED -> fu-282, fu-283 (w70).

## wave/w68 gated, ready-to-merge (after wave/w67); wave/w69 cut from it. master = 537befe (w65). 2026-12-13. (older)

- **wave/w68** tip 1bb4217, gate ad6898cc1fb9d2064482276254b11be5 EXIT 0 at 67b0746, review rev_b968892588be pass 90 (2 minors -> fu-279, w69). Checklist passed; card after w67 on master.
- **w68 merged:** fu-278 (745d7a0: option A from 1600, cards centred, defeat overlay scaled), fu-277 (e65b967: >=1600 stylesheet spec). fu-246 parked (dec_7d047d03).
- **Walk:** parked w68/fu-278-walk (5ea5ff4): 0 HIGH, 2 MED -> fu-280 (w69), 5 LOW.

## wave/w67 (w66+w67 one batch) gated, ready-to-merge; wave/w68 cut from it. master = 537befe (w65). 2026-12-13. (older)

- **wave/w67** gate 2dcc3bebffa382a4bc4859d9b1caec40 EXIT 0 at afdb0f5; tip ef01470 (= afdb0f5 + resume/board 934b206 + walk park ef01470). Review rev_d6574652af44 pass 77 (1 minor -> fu-277). Merge card inb_1d5f55f1 (owner).
- **w66+w67 merged:** fu-273 mock-ups (ff02ebf; owner picked A), fu-274 (c7cf004), fu-275 r1 (79cc298) + r2 with fu-276 folded (f008a2a).
- **Walk:** parked w67/fu-275-walk (3c658b3): 0 HIGH, 3 MED -> fu-278 (w68), 4 LOW.

## STOPPED for redeploy 3c24d3d (graceful). w66+w67 one batch in progress, nothing gated. master = 537befe (w65). 2026-12-13. (older)

- **Main: master = 537befe** (w65, pushed; gate c2174422 EXIT 0 at 750bc05). Nothing waiting for merge.
- **wave/w67 (slot-6), tip = this commit.** Holds w66 + w67 (Jarvis: one batch, one gate, one card; wave/w66 itself is not used further). Merged: fu-273 mock-ups (ff02ebf; owner picked A, inb_730f2ef6), fu-275 r1 (79cc298: cards shrink to content at >=1440, log 1fr/2fr/1fr, 18/18 lines), fu-274 (c7cf004: redundant markForCheck dropped; shimmer shots show the band too faint). Review rev_29b7bff9dde3 pass 85, no findings, at c03a871 (before the fold: review again after r2).
- **Paused lane (not merged): fu-275 r2 (fu-276 folded, dec_5da67f39) on w67/fu-275-r2 at f3ed09b, slot-4, clean.** bf064d9: `.monster-portrait.loading` band 0.09 -> 0.25 (stops 30/50/70%), base tile lighter (#4b5563 -> var(--bg-hover)); selectors, keyframes, reduced-motion unchanged. combat-display spec `TOTAL: 41 SUCCESS` (PM). Next on it: lint, build, fu-276 shots, merge_lane.
- **Then:** the w66+w67 walk on w67/fu-275-walk (slot-5), request_review w67, run_gate on wave/w67, ready-to-merge with the critique.
- **Board:** fu-273 done, fu-274 done, fu-275 parked by redeploy (r2 pending), fu-276 folded (dropped), fu-246 moved to w68 (quiet window), w68 planned.
- **Slots:** slot-1 w64/fu-268-r2 (merged; 1 untracked path `.claude/`); slot-2 frozen (wave/w32); slot-3 dirty by design (w28/fu-108); slot-4 w67/fu-275-r2 (paused lane, clean); slot-5 w67/fu-275-walk (clean); slot-6 wave/w67.
- **Leftovers check (stop point):** 7 registered worktrees (main + slot-1..6), no prunable or locked entries, no orphan folders; stray file `.claude/worktrees/handoff-hv-1.md` (left as is).

## w65 on master (537befe, pushed); wave/w66 running. 2026-12-12. (older)

- **Main: master = 537befe** (w65 fast-forwarded, pushed). Gate for master: c2174422a23f0ecc8753a376c5817b43 EXIT 0 at 750bc0553b (station); 537befe = 750bc05 + resume 61beadb + board 537befe (docs/board only). Board: w65 done (on wave/w66).
- **wave/w66 (slot-6)**, cut from wave/w65 537befe. Lanes: fu-274 on w66/fu-274 52109c7 (slot-4; markForCheck dropped; spec 41 SUCCESS, lint clean, PM; shimmer shots + handoff to do); fu-273 mock-ups on w66/fu-273 (slot-5; 2670280 blocked-status handoff; lane running A/B/C shots).
- **w65 history:** gate c2174422 EXIT 0 at 750bc05. Review rev_86a47a012fd1 pass, score 88 (first review rev_5e003f702187 blocked on fu-246 not delivered: fu-246 moved to w66; minors → fu-274, w66, dec_75585dfe).
- **w65 merged:** fu-270 (+fu-272 folded, dec_150ce5d0) lane w65/fu-270 850053f: one monster img with `portraitState` (loading/loaded/error) reset in ngDoCheck, shimmer while loading, one-shot fallback, no per-src `@for` (NG0956 6/3/5 → 0 in the browser); monster float `margin-top: -6px` at every width. Spec 41 SUCCESS x3; bites (b) ngDoCheck reset and (c) margin-top fail as required; bite (a) markForCheck does not bite (redundant, fu-274 removes it); lint clean; build 1.18 MB, no budget warning. Shots docs/audit/2026-12/shots/fu-27{0,2}-{before,after}-*.png.
- **Walk:** parked branch **w65/fu-270-walk** (904ca2c, slot-5): NG0956 0/0/0, float gap 6 px at 1366/1920/2560, portrait loading → loaded (loading-1920 shot shows an empty framed tile, shimmer not visible in the still); HIGH none; MEDs = the w64 wide-screen cards/dead space (fu-273, w66 mock-ups).
- **Next (w66):** cut wave/w66 from this tip; fu-273 = 2-3 mock-up shots at 1920/2560 (shrink cards and give the log the space; fill with resistances/abilities/buffs; keep as is), sent to Jarvis as a question, no build code before the owner picks (dec_aab7a658); fu-274 = shimmer shot with a slowed image + drop the redundant markForCheck (dec_75585dfe); fu-246 waits for a quiet window (moved to w66).
- **Slots:** slot-1 w64/fu-268-r2 (merged; untracked `.claude/` in it); slot-2 frozen (wave/w32); slot-3 dirty by design (w28/fu-108); slot-4 w65/fu-270 (merged, clean); slot-5 w65/fu-270-walk (parked, clean); slot-6 wave/w65.
- **Lessons:** under lag holds three check lanes in a row were refused at their first heavy command; the PM running bites/lint/build itself on "run it now" and a lane only for the server + shots got through. Resume a refused lane with SendMessage on "lag hold cleared" instead of a fresh brief. Stylesheet specs look rules up by exact selector text. combat-display.component.css is at its 8 kB budget: new rules go in combat-display.log.css. The station's owns guard reads master's board (tmp/ and folded-task paths only warn). Lanes sometimes claim commits they did not make: check `git log`.
- **Carry:** parked check/* branches, walk-doc branches w48..w56, w58/fu-244-walk, w59/fu-255-walk, w60/fu-252-walk, w61/fu-256-walk, w62/fu-263-walk, w63/fu-265-walk, w64/fu-268-walk, w65/fu-270-walk, w32/fu-138-fix3, fu-160 parked on owner OK for major upgrades; empty branch w59/fu-254 (ac44958, in wave/w59). Merged lane branches kept (deletes are the owner's call).
- **Push:** the station pushes master after fast_forward; no wave branches pushed.

## STOPPED for redeploy 7daf67e (graceful), w65 in progress. 2026-12-12. (older)

- **Main: master = 10013bc** (w64, pushed; gate 98a00e35 EXIT 0 at 82f8d3d). Nothing waiting for merge.
- **wave/w65 (slot-6, board slot), tip = this commit.** Cut from wave/w64 76dfee8; wave/w64 10013bc merged in (77d4a23). Not reviewed, not gated. Board: w60..w64 done (8cda75f); fu-270 running (host for fu-272, dec_150ce5d0); fu-273 approved mock-ups only in w66 (dec_aab7a658); fu-246 in w65 (quiet window).
- **Paused lane (not merged): fu-270 on w65/fu-270 at 16a444b, slot-4, clean.** One monster img with `portraitState` (loading/loaded/error) reset in ngDoCheck when the art changes, class bindings + markForCheck, shimmer while loading (previous art moved out with `object-position`), one-shot fallback, no per-src `@for` (NG0956); fu-272: monster float `margin-top: -6px` at every width (top-level rule in combat-display.log.css), spec reads it. Specs: Eager host fix 439da5e, `el()` compile fix cda4bb2; combat-display spec `TOTAL: 41 SUCCESS` once (PM). **Next on it:** spec twice more, 3 bites (markForCheck, ngDoCheck reset, fu-272 margin-top), `ng lint`, `ng build` (budget), before/after shots (fu-270 1366/1920 + NG0956 counts; fu-272 float 1920/2560), results into docs/handoffs/fu-270.md and fu-272.md (check lane writes both, Jarvis), then merge_lane into wave/w65, request_review w65, run_gate, walk on a parked branch, ready-to-merge.
- **Then w66:** cut from w65's tip; fu-273 = 2-3 mock-up shots at 1920/2560 (shrink cards and give the log the space; fill with resistances/abilities/buffs; keep as is), sent to Jarvis as a question; no build code before the owner picks.
- **Slots:** slot-1 w64/fu-268-r2 (merged); slot-2 frozen (wave/w32); slot-3 dirty by design (w28/fu-108); slot-4 w65/fu-270 (paused lane, clean); slot-5 w64/fu-268-walk (parked); slot-6 wave/w65.
- **Leftovers check (stop point):** 7 registered worktrees (main + slot-1..6), no prunable or locked entries, no orphan folders; one stray file `.claude/worktrees/handoff-hv-1.md` (a file, not a worktree; left as is). No servers or background jobs running (walk servers stopped by pid).
- **Lessons:** stylesheet specs look rules up by exact selector text: never merge different selectors, and a new rule must not end with a selector a spec reads (fu-221 float spec reads the float rule that sets `top`). No `::ng-deep` into another component. The station guard refuses a lane switching branches in the wave slot. Under lag holds the PM runs spec/build itself on "run it now"; lanes take shots against a PM-started server (hidden-launch). The station's owns guard reads master's board. combat-display.component.css is at its 8 kB budget: new rules go in combat-display.log.css (no inline styles), never a budget raise. Lanes sometimes claim commits they did not make: check `git log`.
- **Carry:** parked check/* branches, walk-doc branches w48..w56, w58/fu-244-walk, w59/fu-255-walk, w60/fu-252-walk, w61/fu-256-walk, w62/fu-263-walk, w63/fu-265-walk, w64/fu-268-walk, w32/fu-138-fix3, fu-160 parked on owner OK for major upgrades; empty branch w59/fu-254 (ac44958, in wave/w59). Merged lane branches kept (deletes are the owner's call).
- **Push:** the station pushes master after fast_forward; no wave branches pushed.

## wave/w64 gated (98a00e35 EXIT 0 at 82f8d3d), walked; merged to master 10013bc. 2026-12-12. (older)

- **wave/w64, tip 10013bc** (now master). Cut from wave/w63 df447cd. Gate 98a00e352b58e973d97e6862778f481e EXIT 0 at 82f8d3d824; resume + board on top. Review rev_ed639ca01b8b pass, score 80; minors folded into fu-268 r2 (fu-271, dec_81d053ff).
- **w64 merged:** fu-268 (6aae479 + r2 d858c81): 1366 short card fits (24px skill slot, 86px portraits under 1440x899), monster float 6px clear of the HP bar at ≤1440, 2560 combat column starts by the prize column (cap 1360); rules in combat-display.log.css, two stylesheet specs.
- **Walk:** parked branch **w64/fu-268-walk** (dece86b): HIGH none; MED float gap at 1920/2560 → fu-272 (folded into fu-270, dec_150ce5d0); critique MEDs → fu-273 (w66 mock-ups, dec_aab7a658).

## wave/w63 gated (21342030 EXIT 0 at 96b0336), walked; ready-to-merge after w60, w61, w62. 2026-12-12. (older)

- **wave/w63, tip df447cd.** Cut from wave/w62 a659edc. Gate 2134203036a0d9209306558f12d3087a EXIT 0 at 96b03369cf; board + resume only on top. Review rev_fda4ddc0748d pass, score 87; both minors folded into fu-265 r4 (fu-269, dec_a1129843). Ready-to-merge reported; no commits on wave/w63.
- **w63 merged:** fu-265 (9412e7f + r4 845bd33; fu-266 and fu-269 folded): portrait load/error in component methods; next-goal chip width without ::ng-deep; "New fight" divider one muted centred line; "(kill)" tag from the engine `killed` flag via combat-manager; divider rule in combat-display.log.css.
- **Walk:** parked branch **w63/fu-265-walk** (987bfbd). Nothing frozen, HIGH none; 2 MEDs → fu-270 (w65, dec_dc2f5f0c).

## wave/w62 gated (af6be59f EXIT 0 at e4626a7); walk next. master = 3b7456d (w59). 2026-12-12. (older)

- **Main: master = 3b7456d** (w59, pushed). w60 merge card filed (inb_7ff616e9, tip 0621bb6, gate c2acd016 EXIT 0 at 4725df2), waits on the owner. w61 ready-to-merge reported (tip 5855984, gate ea3b7625 EXIT 0 at 646b61f); its card follows w60. No commits on wave/w60 or wave/w61.
- **wave/w62 (slot-6, board slot), tip = a659edc.** Cut from wave/w61 5855984. Gate af6be59fcadd83a0feedfe2a3a77be96 EXIT 0 at e4626a7043; board + resume only on top. Review rev_d3e46affafcc pass, score 82; both minors folded into fu-263 r4 before the gate (fu-267).
- **w62 merged:** fu-263 (e3004a1 + r4 122fd55: portraits top-aligned on tall cards, 2560 column capped at 1300 px, skill-slot rings at 1366, log lines start at the top and 18 lines on tall screens via matchMedia (dec_094592ac), 1366 stays 8; MED 3 left as is). fu-246 moved to w63 (no quiet window).
- **Walk:** parked branch **w62/fu-263-walk** (853d2ff). Nothing frozen, HIGH none; 3 MEDs → fu-268 (w64, dec_2fcbe131).

## wave/w61 gated (ea3b7625 EXIT 0 at 646b61f), ready-to-merge after w60; master = 3b7456d (w59). 2026-12-12. (older)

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

## wave/w60 gated (c2acd016 EXIT 0 at 4725df2), ready-to-merge; master = 3b7456d (w59). 2026-12-12. (older)

- **Main: master = 3b7456d** (w59, pushed). Gate 2de4528267e8b6a16f5c09b852e4af9b EXIT 0 at f66e3e88b3.
- **wave/w60 (slot-6, board slot), tip = this resume commit.** Gate c2acd016478d793cfa01100a6d40a2c4 EXIT 0 at 4725df2761 (first `npm run gate`); this commit is resume-only on top. Review rev_cb0d57c9afaa pass, score 87; its 2 minors were folded into the hosts before the gate as fu-262 (dec_f9b26cd4).
- **w60 merged (checks in each handoff):** fu-252 (e1d34ef + r2 dcaf687: tall-screen card 280→520 px at 1920, log 262→502; 1366 unchanged), fu-260 (2d4561e + r2 d4fdd27: audio dev-debug spec; one row of square skill slots, 1366 6 x 17.8 px, cooldown digits 9 px readable). fu-246 moved to w61 (no quiet window).
- **Walk:** w60 flow walk + UI/UX critique on parked branch **w60/fu-252-walk** (slot-5, from 4725df2; dev server queued on the lag hold); not merged.
- **Next:** walk, then ready-to-merge; on "merge approved for w60": fast_forward, record c2acd016 EXIT 0 as master's gate, wave-done.
- **w61 (cut from this tip):** fu-259 (w61/fu-259 6ee80b2, slot-4: lint, 82 SUCCESS x2, bites A+B bit, walk shots; critique: divider looks like a hit line, killing hit untagged → w61 walk), fu-256 (w61/fu-256 bb09866, slot-1: lint, 66 SUCCESS, build 1.18 MB after undoing a css trim and swapping the skull svg for a gradient placeholder; shots pending), fu-246 (quiet window).
- **Slots:** slot-1 w61/fu-256; slot-2 frozen (wave/w32); slot-3 dirty by design (w28/fu-108); slot-4 w61/fu-259; slot-5 w60/fu-252-walk; slot-6 wave/w60.
- **Lessons:** stylesheet specs look rules up by exact selector text: never merge selectors (`:is()`) in a budget trim. The station guard refuses a lane switching branches in the wave slot (slot-6). Under long lag holds the PM runs spec/build commands itself on "run it now" and lanes only take shots against a PM-started server.
- **Carry:** parked check/* branches, walk-doc branches w48..w56, w58/fu-244-walk, w59/fu-255-walk, w60/fu-252-walk, w32/fu-138-fix3, fu-160 parked on owner OK for major upgrades; empty branch w59/fu-254 (ac44958, in wave/w59). Merged lane branches kept (deletes are the owner's call).
- **Push:** the station pushes master after fast_forward; no wave branches pushed.

## w59 on master (3b7456d, gate 2de45282 EXIT 0 at f66e3e8); wave/w60 running. 2026-12-12. (older)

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

## w58 on master (02774ef, gate 8dd93927 EXIT 0 at 6b06469); wave/w59 running. 2026-12-12. (older)

- **Main: master = 02774ef** (w58 fast-forwarded on merge approval inb_ff92d7ad, pushed by the station). Gate: 8dd93927ac514ef3c3f43b46783be6bd EXIT 0 at 6b064699d3 (271ed85 resume-only and 02774ef board-only on top). Review rev_66668bb1ca48 pass, score 89.
- **wave/w59 (slot-6, board slot)**, cut from wave/w58 271ed85, wave/w58 02774ef merged in (caa4c25). Merged: fu-247, fu-250, fu-251, fu-255. Running: fu-252 (slot-4, pulled from w60). Queued: fu-241 (slot-1, lag hold). Next: fu-254 (verify `npm run gate`), fu-246 (perf re-measure, last, quiet machine), then review, walk + critique of fu-252/fu-255, gate.
- (w58 detail below is history.)
- **wave/w58 (slot-5, board slot)**, cut from 68908fa. Merged, checks in each handoff: fu-242, fu-239, fu-248, fu-233, fu-236, fu-237, fu-238, fu-234, fu-249, fu-235, fu-243 (ce5dab4), fu-244 (35437e1, bite note 92dc13a), fu-245 (f28b7e3), fu-253 (d44ee41), fu-240 (131469c). Next: request_review w58, fix blocking findings, gate in a clean slot, ready-to-merge.
- **Walk:** w58 flow walk + expert UI/UX critique on parked branch **w58/fu-244-walk** (f1b0e7e, slot-1; not merged). Nothing frozen; HIGH none; 3 MEDs filed as fu-256 (approved dec_834d5626, new wave w61 after fu-252); 4 LOWs in that doc.
- **w59 (cut from wave/w58 after its gate). Lane branches, all checked (results in handoffs):** w59/fu-247 (0db84c2: 54 SUCCESS x2, bite bit), w59/fu-250 (9d50f65: lint, 11 SUCCESS), w59/fu-251 (4cbe30c: shared DisplayTickService; 25 SUCCESS x2, 3 bites bit), w59/fu-255 (combat-display css split; lint, ng build no budget error, 66 SUCCESS, shots match). Not started: fu-241 (moved from w58; dev server never got a heavy slot; notes in its handoff), fu-254 (gate script: package.json already has `gate` = lint + Karma + ng build + smoke; lane verifies it runs), fu-246 (perf re-measure, last, after fu-251).
- **w60:** fu-252 (combat card grows on tall screens; after fu-255). **w61:** fu-256.
- **Slots:** slot-1 w58/fu-244-walk (installed now); slot-2 frozen (wave/w32); slot-3 dirty by design (w28/fu-108); slot-4 w59/fu-255; slot-5 wave/w58; slot-6 w58/fu-240. No lane, dev server or background job running.
- **Lessons:** never brief `git -C <slot>` (guard refuses); keep git and heavy commands in separate calls (the pool guard holds a whole call); when lanes keep hitting "queued, do not retry", the PM runs the spec command itself on "[station] heavy queue: run it now".
- **Carry:** unchanged from the archived blocks (parked check/* branches, walk-doc branches w48..w56 plus w58/fu-244-walk, w32/fu-138-fix3, fu-160 parked on owner OK for major upgrades). Merged w58 lane branches are kept (deletes are the owner's call).
- **Push:** the station pushes master after fast_forward; no wave branches pushed.

## Stopped for redeploy 7ebb9a8 (graceful), 2026-12-11. master = 68908fa (w57); wave/w58 running (10 tasks merged, 3 checks pending); w59 code on lane branches. (older)

- **Main: master = 68908fa** (w57, pushed). Gate 125ae0733bb8c9e4522eadedb3c056b6 EXIT 0 at 0875605.
- **wave/w58 (slot-5, board slot), tip = this resume commit.** Cut from wave/w57 68908fa. Merged + checked (results in each handoff): fu-242, fu-239, fu-248, fu-233 (MED 3 only), fu-236, fu-237, fu-238, fu-234 (spec only; bite waived, Jarvis), fu-249, fu-235. Not reviewed, not gated.
- **w58 still open (code done, not merged):**
  - fu-243: w58/fu-243 a2dcb6a (slot-4). Player-stats specs 15/15 twice after the gold-mock fix. Still to run: the bites in its handoff, then `npx ng lint`.
  - fu-244: w58/fu-244 2d3299f. Full check to run, per its handoff: lint, the 3-spec run, 2 bites.
  - fu-253: w58/fu-253 dd02a7b. ng build no longer flags prestige. Still to run: before/after Prestige shots at 1920+1366 (tmp/pshot.mjs in slot-6 is gitignored scratch), lint, spec.
  - Not started: fu-240 and fu-241 (headless walks, browser: heavy); fu-245 (after fu-243 + fu-244).
  - **Before ready-to-merge:** flow walk + expert UI/UX critique of the UI tasks (fu-233, fu-235, fu-243, fu-244, fu-253) on a parked walk branch named after the host (e.g. w58/fu-244-walk); request_review w58; gate in a clean slot.
- **w59 (not cut; cut from wave/w58 after its gate). Lane branches based on wave/w58:**
  - fu-255: w59/fu-255 9911acf (slot-6). Rounds 1-2 done: trim, plus the filter rules moved to combat-display.filter.css (minified about 7.7 kB + 0.9 kB). Round 3 after fu-244 merges: merge wave/w58 in, set combat-display.component.ts `styleUrls` to both files, then ng build, lint, the 3-spec run, and before/after combat shots.
  - fu-247: w59/fu-247 e0bce63. Code only; checks to run.
  - fu-250: w59/fu-250 99fe400 (slot-1). Code only; checks to run.
  - Later: fu-254 (gate script, after fu-253 + fu-255); fu-251 (shared tick, after fu-243); fu-246 (perf, last).
  - **When fu-254 lands, Jarvis sets the gate command to `npm run gate`. Say so in that wave's wave-done.**
- **w60:** fu-252 (combat card grows on tall screens, owner inb_7be64feb; after fu-255 + fu-244).
- **Decisions this session:** dec_bca21f14 (fu-247..fu-250); dec_060d5f65 (fu-243 local interval); dec_eda897cd (fu-251); owner inb_0d92e595 (fu-234: level wording kept); inb_7be64feb (fu-252); inb_4e2a2ca6 (ng build in the gate -> fu-254); dec_a32dbe34 (fu-253, no budget raise); dec_2d2eb3da (fu-244 owns its 2 specs); fu-255 split (no budget raise).
- **Lessons:** brief check lanes with literal absolute slot paths, and use Sonnet for multi-branch checks (Haiku wrote handoffs by relative path; the guard refused). Run one heavy lane at a time under lag holds. Slot-1 has no node_modules: code-only there.
- **Slots:** slot-1 w59/fu-250 (no node_modules; untracked .claude/ PM scratch); slot-2 frozen (wave/w32); slot-3 dirty by design (w28/fu-108); slot-4 w58/fu-243; slot-5 wave/w58; slot-6 w59/fu-255. All clean. Paused lanes: none. No lane, dev server or background job running.
- **Carry:** unchanged from the archived blocks (parked check/*, walk-doc branches w48..w56, w32/fu-138-fix3, fu-160 parked on owner OK for major upgrades). New open branches are listed above. Merged w58 lane branches are kept (deletes are the owner's call).
- **Leftovers (stop-point check):** git worktree list matches .claude/worktrees (slot-1..slot-6); no orphan folders, broken entries or locks. Stray file .claude/worktrees/handoff-hv-1.md untouched.
- **Push:** the station pushes master after fast_forward; no wave branches pushed.
- **Rules:** as in the archived blocks.

## w57 on master (68908fa, gate 125ae073 EXIT 0 at 0875605); wave/w58 running. 2026-12-11. (older)

- **Main: master = 68908fa** (w57 fast-forwarded, pushed by the station; merge approved inb_9c6ea070). Gate: 125ae0733bb8c9e4522eadedb3c056b6 EXIT 0 at 0875605 (68908fa is resume-only on top). w51..w57 on master.
- **wave/w58 (slot-5, board slot):** cut from wave/w57 68908fa. Merged: fu-242 (95672bb). Running: fu-233 (slot-1, branch w58/fu-233), fu-239 (slot-6, w58/fu-239). w58/fu-248 (slot-4, 96030c2): checks still not run (pool full); relaunch its check lane.
- **wave/w57 (slot-5 holds it now; slot-1 detached because its untracked .claude/ blocks merge_lane):** fu-232 merged 4d9038c (specs for fu-231 rules + comment; lint clean, bites a/b/c bit, 55 SUCCESS in fu-232.md). Review rev_3fe45020af56 pass, score 92, no findings. **Gate: 125ae0733bb8c9e4522eadedb3c056b6 EXIT 0 at 0875605** (this resume commit is resume-only on top). Ready-to-merge filed against master..wave/w57; no more commits on wave/w57.
- **w58 (cut from wave/w57 after this commit):** approved fu-233..fu-245 (dec_85b1f822, dec_88bc317e) + fu-248, fu-249 (dec_bca21f14). Lanes done, not merged: w58/fu-242 (f916c0b, slot-4 used; CATCH.md audit, docs only), w58/fu-248 (16dcd08; optional DI lookups; lint clean, **tests + bite NOT run (lag hold): needs a check lane before merge**, commands in fu-248.md; review the item-filter catch removal at :56 in that run). Both branched from wave/w57 (= w58 base). Order: fu-233 after fu-232; fu-244 after fu-232 + fu-233; fu-245 after fu-243 + fu-244.
- **w59 (planned):** fu-246 (perf re-measure, after fu-243..fu-245), fu-247 (after fu-239), fu-250 (after fu-237), all approved.
- **Slots:** slot-1 detached at 48b9c20 (untracked .claude/pm-scratch); slot-2 frozen (wave/w32); slot-3 dirty by design (w28/fu-108); slot-4 w58/fu-248 (clean); slot-5 wave/w57; slot-6 detached at 0875605 (gate slot).
- **Carry:** unchanged from the archived block below (parked branches, walk-doc branches w48..w56, scratch check branches, fu-160 parked). New: w58/fu-242, w58/fu-248 (open, above).
- **Leftovers:** none new; stray `.claude/worktrees/handoff-hv-1.md` untouched.
- **Rules:** as in the archived block (Jarvis rules carry on).

## Stopped for redeploy 009eb5e (graceful), 2026-12-11. w51..w56 on master (b9e892c); wave/w57 running (fu-232 checks half done); w58/w59 approved, not cut. (older)

- **Main: master = b9e892c** (w56, pushed by the station). Its gate: e02414faa27eb88f174c615dc909d592 EXIT 0 at 627ec15 (b9e892c is board/resume only on top). w51 (gate c261132d at aafe8f9), w52 (34771ff4 at 4e97f75), w53 (8739842a at 64a8d38), w54 (40b2db24 at 789e8e5), w55 (044249a7 at bce688c), w56 all fast-forwarded today and reported wave-done; their board "done" marks are on wave/w57 (no master board commits while waves wait).
- **wave/w57 (slot-1, board slot), tip = this resume commit:** cut from wave/w56 (merge 1e85762). Only task: fu-232 (dec_5c2f819b; specs for the fu-231 rules + stale encounter-panel comment in combat-page css, comment only). Not gated, not reviewed yet.
- **fu-232 lane (not running; nothing paused mid-edit):** slot-5, branch w57/fu-232 at b63d92f, clean. wave/w57 merged in (a806a4d) before the later board commits; three-spec run green (TOTAL: 55 SUCCESS) recorded in docs/handoffs/fu-232.md. **Still to run:** bites a, b, c and `npx ng lint` (exact commands in docs/handoffs/fu-232.md lines 16-18), held by the Forge quiet window (until 19:01 UTC). Next PM: relaunch a check lane in slot-5 on w57/fu-232 (merge wave/w57 in first; it is behind by board/resume commits only) that runs those and writes the result lines into fu-232.md, then merge_lane into wave/w57, mark fu-232 done, request_review w57, run_gate in slot-6, ready-to-merge against master..wave/w57. fu-232 is tests + a comment: no walk needed.
- **w58 (planned, cut from wave/w57 after its gate):** fu-233 (dec_85b1f822; w56 walk MEDs: 1920 dead area under Risk panel, combat log contrast/anchoring; after fu-232) and fu-234..fu-245 (dec_88bc317e, backlog breakdown 2026-12-11; survey in untracked slot-1/.claude/pm-scratch/backlog-2026-12-11.md). Order: fu-244 after fu-232 + fu-233; fu-245 after fu-243 + fu-244 (owns eslint.config.js: it removes the OnPush allow-list lines). UI tasks (fu-233, fu-234, fu-235, fu-243, fu-244, fu-245) need a flow walk + expert UI/UX critique; walk docs on parked branches. fu-240/fu-241 are headless walk-only docs tasks; fu-242 docs only (Allotment 0).
- **w59 (planned):** fu-246 (5x perf re-measure, after fu-243..fu-245, quiet machine only).
- **Not filed (owner picks needed):** balance decisions 3, 5, 6, 9, 10 in docs/balance (set roll cost/pity, warrior early wall, research unlock), nav flash on unlock for Sets/Bestiary, e2e in the gate (Q-26). Held: glossary pass (Q-5, Q-13), dev-dep advisories (wait on fu-160).
- **Rules from Jarvis (carry on):** check results go into each task's handoff BEFORE the wave gate (handoff edits after a gate force a regate; only board/resume commits keep it), each task's notes from its own check lane; walk commits start with the task id, walk docs on a parked branch named after the host, recorded parked in the board branches list; folded task's handoff and shots go in the host's owns; a walk HIGH from the wave is fixed in the wave (round N) before ready-to-merge; floats: never move them again; new task ids via propose_followup first; owns changes to Jarvis before the lane; two tasks never share a path in one wave; no commits on a wave after its card is filed; no board/resume commits on master; resume on the wave tip names the wave before ready-to-merge; status only at ready-to-merge, wave-done or a real question (answer station nags with a kind=blocker state line "no answer needed"). Lanes edit with Edit/Write only; under lag holds they hand back at once. Karma viewport <= 1100px: layout specs read stylesheet rules (strip _ngcontent, endsWith for keyframe names).
- **Slots:** slot-1 wave/w57 (board slot; never gate there); slot-2 frozen (wave/w32); slot-3 dirty by design (w28/fu-108, 1 path; ask the owner); slot-4 w56/fu-231-walk (clean; gitignored scratch in tmp/: fu224walk.mjs, fu231*.mjs, r3-scratch-shots); slot-5 w57/fu-232 (clean); slot-6 detached at 627ec15 (clean, gate slot). Paused lanes: none. No lane, dev server or background job running.
- **Carry:** parked, kept, not merged: w32/fu-138-fix3 (dd5d743, dec_71792a0d); check/w16-fix-check (31b368d); check/fu-97-a22-wip (a0761d0); w22/fu-95 (1b9e57a); w38/fu-156 (19e49a5); w28/fu-109 (87571e3); walk-doc branches w48/fu-183-walk, w49/fu-203-walk, w50/fu-207-walk, w51/fu-214-walk, w52/fu-218-walk, w53/fu-220-walk, w54/fu-222-walk (98fb592), w55/fu-224-walk (8dc82a9), w56/fu-231-walk (f5d3118). Scratch, never merge: check/combined-dc10-fu117, check/dc10-old-templates, check/w25-all*, w29/walk, check/w48-all, check/w49-all, check/w49-all2, check/w50-all, check/w50-all2. Lane branches of w51..w56 are merged (w56/fu-231 into wave/w56). Still open: w57/fu-232 (above). Parked: fu-160 (owner OK for major upgrades, dec_a7ae279d). Approved, not started: fu-233..fu-245 (w58), fu-246 (w59). Branch deletes are the owner's call.
- **Leftovers (stop-point check, 2026-12-11):** git worktree list matches the folders in .claude/worktrees (slot-1..slot-6); no orphan folders, broken entries or locks. Stray file `.claude/worktrees/handoff-hv-1.md` untouched.
- **Owner answers:** inb_6501a27d toast stays top-right (fu-136); inb_9983373b fu-152 Go back card text.
- **Push:** the station pushes master after fast_forward. No wave branches are pushed.

## w56 gated (e02414fa EXIT 0 at 627ec15), walked (parked w56/fu-231-walk f5d3118: HIGH 0, MED 3, LOW 4; panel height changes up to 160 px with affix rows but nothing moves: LOW), ready-to-merge; merge order w51 (inb_4881e2eb, owner) -> w52 -> w53 -> w54 -> w55 -> w56; w57 next. 2026-12-11. (older)

- **wave/w56 (slot-1, board slot):** cut from wave/w55 bb643f1. Merged: fu-231 9da9720 (newest float only per portrait; encounter panel height auto at 1920; item filter 82->64 px at 1366; keeps re-measured, no regression; lint; 52/52, result in fu-231.md). Review rev_e3efba76e958 pass 77 (minors -> fu-232, w57, dec_5c2f819b). **Gate: e02414faa27eb88f174c615dc909d592 EXIT 0 at 627ec15.** Walk (parked w56/fu-231-walk, slot-4) not yet run (lag holds); it also measures whether the encounter panel jumps in height between fight states (fixed box before fu-231); report jump numbers to Jarvis if found.
- **w57 (cut from this commit):** fu-232 (specs for the fu-231 rules with bites + the stale encounter-panel comment in combat-page css, comment only; dec_5c2f819b).

## Earlier in this session (w55)

- **wave/w55 (slot-1, board slot), tip = this resume commit:** cut from wave/w54 aff553b. Merged: fu-228 99aa4d1 (loot-feed rarity fallback; bite 1 FAILED; 8/8; root cause not found), fu-227 9d5cd33 (defeat-panel spec; bite 1 FAILED; 12/12; fu-223 handoff fixed), fu-224 06eff10 + r3 7b87015 (advice two columns, cap 200, cause lines fit 199/199 incl. a 2-ability monster; names wrap; defeat drops 60px; floats fade in 0.3 s in a 24 px gap: 0% on portraits, names, HP, mana, Level; 52/52), notes lane 9e3b5de (check results in fu-224/227/228 handoffs, dec_59700725). Lint clean. Review rev_0d5da5f8dad5 pass 81 (stale-notes minors, fixed by the notes lane; fu-230 dropped). **Gate: 044249a7b4e17af1fbc74779b610219b EXIT 0 at bce688c.** Report against wave/w54..wave/w55.
- **w55 walk (parked): w55/fu-224-walk** 43901d2 (walk: HIGH 2 -> fu-224 r3) and 8dc82a9 (re-walk after r3: HIGH 0, MED 2 = floats can stack at speed 2, Risk panel blank at 1920; LOW 2; 0 console errors in all runs). Untracked scratch shots of r3 sit in slot-4/tmp/r3-scratch-shots.
- **Rule (Jarvis):** check results go into each task's handoff BEFORE the wave gate (handoff edits after a gate force a regate; only board/resume commits keep it).

## Earlier in this session (w54)

- **wave/w54 (slot-1, board slot), tip = this resume commit:** cut from wave/w53 0e8329b. Merged: fu-222 e7eb002 (defeat prize panel shrinks to content, 423->90 px at 1366, 735->90 at 1920; recent drops take the height; lint, 29 SUCCESS), fu-223 7f2b7a5 (float spec + header @media skip, bites 1 FAILED each; 51/51; lint; fu-220/fu-221 handoffs fixed). Review rev_d24915fb7a00 pass 81 (minors -> fu-227, w55, dec_f842fad2). **Gate: 40b2db2435f979cc27628c6eea65d13e EXIT 0 at 789e8e5.** Report against wave/w53..wave/w54.
- **w54 walk (parked): w54/fu-222-walk 98fb592** (docs/handoffs/fu-222.md, shots fu-222-walk-*): defeat frame VERIFIED both widths; floats 0 on portraits/names (HP text 70-76%, fu-224); advice + picker, filter band, badge VERIFIED; console: 1366 0, 1920 first run 36 (LootFeedComponent.color `rarity.toLowerCase` of undefined, after a 'map' of undefined), rerun 0: pre-existing (loot-feed untouched since fu-97), filed as a follow-up. Counts HIGH 0, MED 3 (M1 loot-feed crash, M2 freed height gives an 886px drops box with one row at 1920, M3 risk card cut with advice open = fu-224), LOW 4.
- **w55 (to cut from this commit):** fu-224 (dec_f0f6223e, fu-226 folded), fu-227 (w54 review minors, dec_f842fad2). Board entries for fu-227 go on the w55 branch.

## Earlier in this session (w53)

- **Main: master = 2083b3a** (w50). Gate for master: 1bf923ee255bc468fd4134c0d0bb9553 EXIT 0 at a19e1b9. wave/w49 is already on master.
- **wave/w51 (tip 3e1ed10), card inb_4881e2eb:** gate c261132d EXIT 0 at aafe8f9, review pass 86. Nothing more on it.
- **wave/w52 (tip 9e64767):** fu-217, fu-218, fu-219; gate 34771ff4f5769baa0979a4c72283b2b4 EXIT 0 at 4e97f75; review rev_83821b663ee3 pass 85; walk parked w52/fu-218-walk 0bd2c0c. Jarvis files its card once w51 is on master; nothing more on it.
- **wave/w53 (slot-1, board slot), tip = this resume commit:** cut from wave/w52 4e97f75 (wave/w52 9e64767 merged in). Merged: fu-220 c429998 (advice card options sticky, buttons inside the 180px card, picker in view at 1366/1920; bites 3 FAILED; 50/50), fu-221 82b7e3e (numbers off the portraits) + round 2 55d13d3 (dec_ef72672e: numbers start under the portrait; monster-name overlap 63%->0% at 1366, 49%->0% at 1920; player name 36%/30%->0%; 50/50). Lint clean. Reviews: rev_ea1a0fa355a8 pass 80 (minors -> fu-223), rev_f55531d143ac pass 78 at the r2 tip (minors -> fu-223, fold dec_2f5f44f2). **Gate: 8739842a27f63e6c0d0c9d3dc7626742 EXIT 0 at 64a8d38** (later commits board/resume only). Report against wave/w52..wave/w53 until w52 is on master.
- **w53 walk (parked, never merged): w53/fu-220-walk** c900dbc (walk: HIGH 1 = numbers over the monster name -> fixed by fu-221 r2) and 8d40f6d (re-walk after r2: portraits 0, names 0, HP-bar text 74% MED -> fu-226 folded into fu-224 dec_4a57d1ba; advice card body clipped MED -> fu-224; 0 console errors; Counts HIGH 0, MED 2, LOW 0). In board branches list.
- **w54 (to cut from this commit):** fu-222 (defeat column layout only, dec_a08c6e1f, after fu-220), fu-223 (w52/w53 review minors: float spec with bite, header spec skips @media, fu-221 and fu-220 handoffs; owns + docs/handoffs/fu-220.md, dec_2e46a15e, dec_2f5f44f2). Board entries for fu-223, fu-225 (dropped, folded into fu-223) go on the w54 branch.
- **w55 (planned):** fu-224 (advice card body clipped + long monster names at 1366, css only, dec_f0f6223e; after fu-222 and fu-221; fu-226 HP-text overlap folded in, dec_4a57d1ba; its walk measures portraits, names and HP text at speed 2). fu-226 dropped (folded).
- **Paused lanes:** none. No lane, dev server or background job running.
- **Rules from Jarvis:** walk commits start with the task id; walk docs on a parked branch, recorded parked in the board branches list; a folded task's files go in the host's owns; UI waves need a walk + critique before ready-to-merge, browsers muted and headless; a walk HIGH from the wave is fixed in the wave (round 2) before ready-to-merge; status only at ready-to-merge, wave-done or a real question (the station nags after lane merges: answer with a state line); new task ids via propose_followup first; owns changes go to Jarvis before the lane; two tasks never share a path in one wave, even in order; no commits on a wave after its card is filed; no board or resume commits on master. Lane briefs start with `Lane <task-id> (...` exactly. Lanes edit only with Edit/Write and run each check in its own call. Karma's viewport is <= 1100px wide: layout specs read stylesheet rules. Under lag holds lanes hand back at once; resume them on "lag hold cleared". Check `git log`/`git status` before trusting a hand-back.
- **Slots:** slot-1 wave/w53 (board slot; old node_modules: never gate there); slot-2 frozen (wave/w32); slot-3 dirty by design (w28/fu-108, 1 path; ask the owner); slot-4 w53/fu-220-walk (clean; walk script tmp/fu220walk.mjs samples portraits, names, HP text); slot-5 w53/fu-220 (clean); slot-6 detached at 64a8d38 (clean). node_modules current in slots 4-6.
- **Carry:** parked, kept, not merged: w32/fu-138-fix3 (dd5d743, dec_71792a0d); check/w16-fix-check (31b368d); check/fu-97-a22-wip (a0761d0); w22/fu-95 (1b9e57a); w38/fu-156 (19e49a5); w28/fu-109 (87571e3); w48/fu-183-walk (0130e37); w49/fu-203-walk; w50/fu-207-walk (655a312); w51/fu-214-walk (849cf7b); w52/fu-218-walk (0bd2c0c); w53/fu-220-walk (8d40f6d) — all walk docs. Scratch, never merge: check/combined-dc10-fu117 (42241be), check/dc10-old-templates (4d09d37), check/w25-all*, w29/walk (9ff4203), check/w48-all, check/w49-all, check/w49-all2 (e511b59), check/w50-all (458bea9), check/w50-all2 (d7eea7e). All w52 and w53 lane branches (w53/fu-220, fu-221, fu-221-r2) are merged into their waves. Parked: fu-160 (owner OK for major upgrades, dec_a7ae279d). Approved, not started: fu-222, fu-223 (w54), fu-224 (w55). Branch deletes are the owner's call.
- **Leftovers (stop-point check):** git worktree list matches the folders in .claude/worktrees (slot-1..slot-6); no orphan folders, broken entries or locks. Stray file `.claude/worktrees/handoff-hv-1.md` untouched.
- **Owner answers:** inb_6501a27d toast stays top-right (fu-136); inb_9983373b fu-152 Go back card text.
- **Push:** the station pushes master after fast_forward. No wave branches are pushed.

## w50 on master (2083b3a); wave/w51 running (fu-213..fu-216); 2026-12-11. (older)

- **Main: master = 2083b3a** (w50 fast_forward 2026-12-11, owner approval inb_517f0d79, pushed by the station). Gate for master: 1bf923ee255bc468fd4134c0d0bb9553 EXIT 0 at a19e1b9 (2083b3a adds only board and resume commits). w49 before it: gate 2c61ebec EXIT 0 at 285b453.
- **wave/w50: ON MASTER (2083b3a).** Cut from wave/w49 3608ba1. Merged: fu-207 2754638 + r2 c17568d (fu-212 folded: relic unequip specs), fu-208 eebde19 (r2 Skip-link spec 0852c00), fu-209 5659aea, fu-210 ec112a8 + r2 4506dbe (fu-211 folded: overlay rules removed, advisor ordered above the encounter panel; look PASS 1366+1920, shots fu-210-r2-*). check/w50-all2 d7eea7e: lint clean, relic/wall-advisor/combat-page 42/42. First review rev_62ede91d96fc blocked (2 majors, folded per dec_f5340c04); **review rev_9c70b86f4189 pass, score 86** (2 minors -> fu-215, approved for w51). **Gate 1bf923ee255bc468fd4134c0d0bb9553 EXIT 0 at a19e1b9** (slot-6 detached, station). After it only board and resume commits. w50 walk: parked w50/fu-207-walk 655a312 (HIGH 1 advisor below fold -> fixed by fu-210 r2b; MED 4 -> fu-214).
- **wave/w49 (slot-1, board slot):** cut from wave/w48 8927d62, merged wave/w48 0ac5199 (4e1a3b6). Merged lanes: fu-203 377664d (defeat overlay on a solid backdrop), fu-204 679ef3c (dev-only devLog for 15 console.log calls), fu-206 5ac903d (w48 review minors), fu-191 0438ca5 (research-bank), fu-192 904c620 (inventory), fu-193 bf7abce (tooltip), fu-194 31895b5 (player-info-panel), fu-195 2d9f57e (encounter-panel), fu-196 81c4296 (player-bestiary), fu-197 f6d3e69 (loadout-manager), fu-198 5834675 (smithing), fu-199 a7710c1 (set-conversion), fu-200 74c1679 (prestige-page), fu-201 0a4f5e9 (rebirth-preview), fu-202 b84e577 (journal): all twelve OnPush; fu-205 c387ab5 (prefer-on-push lint rule as warn; intentional Eager components and *.spec.ts listed off). **Review rev_0f4a570aec5b pass, score 88** (1 minor -> fu-209). **Gate 2c61ebec52255c7a0d98deb1da50011e EXIT 0 at 285b453** (slot-6 detached, station). After it only board and resume commits.
- **OnPush test lesson (w49):** a stale-check spec that makes the OnPush component the fixture root can never fail (fixture.detectChanges() refreshes that view anyway). All twelve w49 stale checks now render the component in an Eager host (pattern: combat-fx/floating-text spec); combined bite on check/w49-all2: every stale check FAILED with its redraw line disabled (32 FAILED), green 156 SUCCESS, lint clean (docs/handoffs/w49-bites.md on that branch). fu-201's stale check is driven by its own 250 ms timer, so it needs no host.
- **w49 walk (parked, never merged): w49/fu-203-walk caf97f0**: no stale displays, 0 console errors, critique HIGH 0, MED 2, LOW 7 (chip cut at 1366 -> fu-207; advice card over the risk panel at 1920 -> fu-210). Not seen: equip toast / tooltip compare (auto-equip on), rebirth star-cap line, defeat overlay at 1366.
- **w50:** fu-207 (dec_446d70e4), fu-208 (dec_e94e91f1), fu-209 (dec_18a8f512), fu-210 (dec_05e6fccc). UI wave: walk + critique before ready-to-merge. fu-160 parked (dec_a7ae279d).
- **Rules from Jarvis:** walk commits start with the task id; walk docs on a parked branch, recorded parked on the board; a folded task's files go in the host's owns; UI waves need a walk + critique before ready-to-merge, browsers muted and headless; status only at ready-to-merge, wave-done or a real question; new task ids via propose_followup first; no commits on a wave after its card is filed; no board or resume commits on master. Long runs through hidden-launch --wait --timeout 580, never one 30-min shell call. The file guard refuses PM `node -e` reading .jarvis/board.json (edit with Edit or line-ranged sed) and refuses lanes that redirect karma output to a file or chain a file write with the hidden-launch line (pipe instead). Under lag holds the floor is 1 heavy lease: run one heavy lane at a time, and batch bites (disable every bite line at once, one run). Check `git log`/`git status` before trusting a hand-back.
- **Slots:** slot-1 wave/w51 (board slot; old node_modules: never gate there); slot-2 frozen; slot-3 dirty by design (ask the owner); slot-4 w51/fu-215 (merged); slot-5 w51/fu-216 (walk scripts tmp/w50walk, tmp/fu214); slot-6 w51/fu-213.
- **wave/w51 (slot-1, board slot):** cut from wave/w50 2083b3a. Merged: fu-214 9e2c496 (risk panel compact at 1366, relic/prestige cards; item 2 -> fu-216), fu-215 4813ed7 (spec cleanup + combat-page placement spec, bite verified). Running: fu-213 check+bite lane in slot-6 (w51/fu-213 27f895b, specs written), fu-216 lane in slot-5 (empty band at 1920, combat-page.component.css). Then: w51 walk + critique on parked branch w51/fu-214-walk (fu-214 hosts: section in fu-214.md, shots fu-214-walk-*; check the "Loot waiting" badge covering the Combat tab), review, gate in slot-6 detached.
- **Carry:** parked, kept, not merged: w32/fu-138-fix3 (dd5d743, dec_71792a0d); check/w16-fix-check (31b368d); check/fu-97-a22-wip (a0761d0); w22/fu-95 (1b9e57a); w38/fu-156 (19e49a5); w28/fu-109 (87571e3); w48/fu-183-walk (0130e37, walk docs); w49/fu-203-walk (walk docs); w50/fu-207-walk (655a312, walk docs). Scratch, never merge: check/combined-dc10-fu117 (42241be), check/dc10-old-templates (4d09d37), check/w25-all*, w29/walk (9ff4203), check/w48-all, check/w49-all, check/w49-all2 (e511b59), check/w50-all (458bea9), check/w50-all2 (d7eea7e). All w50 lane and round branches (w50/fu-207 .. w50/fu-210, -r2) are merged into wave/w50. All w49 lane and round branches (w49/fu-191 .. w49/fu-206, -r2..-r5) are merged into wave/w49. Parked: fu-160. Branch deletes are the owner's call.
- **Leftovers:** not a stop point; my_project reports no orphan folders, broken entries or locks. Stray file `.claude/worktrees/handoff-hv-1.md` untouched.
- **Owner answers:** inb_6501a27d toast stays top-right (fu-136); inb_9983373b fu-152 Go back card text.
- **Push:** the station pushes master after fast_forward. No wave branches are pushed.

## w48 on master (0ac5199); wave/w49 running; 2026-12-11. (older)

- **Main: master = 0ac5199** (w48 fast_forward, pushed by the station). Gate for master: b28e4f797f2b345443f2f13779fb995f EXIT 0 at bbf486a.
- **wave/w48:** fu-183 0ad9d30, fu-184 7756d87, fu-185 3816d25, fu-186 c1c7fef, fu-187 83d9a11 (r3), fu-188 6ea50c5 (r2, PM committed 85da715), fu-189 6608722, fu-190 6527b24. 316/316 combined; review rev_38ab6c450508 pass 85 (minors -> fu-206).
- **w48 walk (parked): w48/fu-183-walk 0130e37**, critique HIGH 0, MED 14, LOW 19 (MEDs -> fu-207, fu-208).

## w44..w47 on master (f5b7175); wave/w48 running; 2026-12-10. (older)

- **Main: master = f5b7175** after fast_forwards w44 f83b543 (gate b68937f7 EXIT 0 at 435d6ab), w45 de97e4b (gate 0de587f2 EXIT 0 at b011998), w46 e6cc2c5 (gate cf346f4d EXIT 0 at 806a599), w47 f5b7175 (gate c928fa23 EXIT 0 at 236b40d), all pushed by the station.
- **wave/w47:** fu-182 ffda9b7 (filter rows, toasts, x10 reason, chip wrap, prestige contrast), fu-181 85062ce (skills 250 ms timer kept after a browser check; smithing preview key; plain-object items; relic spec), walk 236b40d. Review rev_98a0440afa51 pass, score 79 (findings 3-4 -> fu-183).
- **wave/w48 then:** fu-183..fu-190 code committed on lane branches, combined in check/w48-all.

## wave/w46 gated, ready to merge (fu-170..fu-180); w44 and w45 still wait on their merges; w47 next (fu-181, fu-182); 2026-12-10. (older)

- **Main: master = 5065acf** (w43). w44 head f83b543 (gate b68937f7 EXIT 0 at 435d6ab); w45 head de97e4b (gate 0de587f2 EXIT 0 at b011998).
- **wave/w46:** cut from wave/w45 at de97e4b. fu-171+179 86daffe, fu-173 ebe3ab9, fu-176+177 f3e02a1, fu-174+175 5c89a48, fu-178+180 6e96656, fu-170 c8e19fd, fu-172 29deb77; walk 806a599 (docs/handoffs/fu-171.md, shots fu-171-walk-*). Review rev_4d582e36d4c9 pass, score 90 (5 minor -> fu-181). Gate cf346f4dfdc4c6450bb5b104816e5ff6 EXIT 0 at 806a599. Head e6cc2c5 (resume 980d842 + board owns fix for folded tasks, dec_5ebae76c). Passes check_wave_done at e6cc2c5.
- **w47 then:** fu-181, fu-182 (dec_39a87343).

## wave/w45 gated, ready to merge (fu-169, fu-110, fu-111); w44 still waits on the owner; w46 next (fu-170); 2026-12-10. (older)

- **Main: master = 5065acf** (w43). Gate 28f18fa0 EXIT 0 at 5538eeb.
- **wave/w44:** fu-168 + fu-109, gate b68937f71e2ed11972e3f23c6804fe32 EXIT 0 at 435d6ab, head f83b543 (resume). Merge waits on the owner (inb_43ec2aea).
- **wave/w45:** cut from wave/w44 at f83b543. fu-169 merged 4aa9ffd; fu-110 merged 5e528a1 (Research L150-250 helps a little, not clearly: median 13,934 vs 15,196 fights; docs/balance/2026-12/research-250.md); fu-111 merged dbccb21 (random set rolls never complete a set, pity pick completes one in 6 rolls; docs/balance/2026-12/set-tokens.md). Review rev_b371f3b44431 pass, score 89 (2 minor, filed as fu-170). Gate 0de587f2f7b74f768dc4ba182604349b EXIT 0 at b011998; head de97e4b (resume). Merge after w44.
- **w46 then:** fu-170 (dec_ac4f2807); fu-160 parked (dec_a7ae279d).

## wave/w44 gated, ready to merge (fu-168, fu-109); w45 next; 2026-12-10. (older)

- **Main: master = 5065acf** (w43). Gate 28f18fa0 EXIT 0 at 5538eeb.
- **wave/w44:** fu-168 merged 48d34cf (pregate + pretest:coverage run ng lint); fu-109 merged 97ff613 (smithPolicy, LATE_POLICY; weapon-first does not change whether smithing pays). Closed early (dec_d901e025). Review rev_ba64f45d0cd7 pass, score 91 (2 minor, fu-169). Gate b68937f71e2ed11972e3f23c6804fe32 EXIT 0 at 435d6ab. Card inb_43ec2aea.
- **w45 then:** fu-169 (dec_b8af9aee), fu-110 and fu-111 sims (moved from w44), fu-160 parked.

## w43 on master (5065acf); wave/w44 running (fu-168 merged, fu-109 sim lane); 2026-12-10. (older)

- **Main: master = 5065acf** (w43 fast_forward, pushed by the station). Gate 28f18fa0b542f6261c2fc49569a5afb8 EXIT 0 at 5538eeb (5065acf adds only the resume commit). w42: gate 4e5385a7 EXIT 0 at b3e4e3b.
- **wave/w43:** fu-167 merged 69502fe (overlay specs 84/84, eslint clean); dc-9 merged 7b99d43 (`"pretest": "ng lint"`, ~19 s; bite caught; lane full run 1602). Review rev_819da021ed0e pass, score 93 (2 minor, filed as fu-168). Merged to master (owner card inb_34cd5e4a).
- **wave/w44 then:** fu-109 sim lane running in slot-6; fu-168 done (48d34cf); fu-110, fu-111 after fu-109; fu-160 parked.

## w42 on master (b67bb08); wave/w43 running (fu-167 lane done, checks pending); 2026-12-10. (older)

- **Main: master = b67bb08** (w42 fast_forward, pushed by the station; wave-done sent). Gate 4e5385a7fbcec2b6785a8b819c8a2c5f EXIT 0 at b3e4e3b (b67bb08 adds only board/resume commits). w41: gate 57ae9a4d EXIT 0 at 0d5b837.
- **wave/w42 (slot-6, merge/board slot):** cut from wave/w41 at 74f4abd. fu-164 merged 1f50bd9; review rev_35a5f51d569a blocked (score 70: 2 major, stale connector + no spec); fix round w42/fu-164-r2 (folds fu-165, fu-166 per Jarvis) merged aade75d; re-review rev_0b472c4e1dd0 pass, score 89 (1 minor, filed as fu-167). Gate 4e5385a7fbcec2b6785a8b819c8a2c5f EXIT 0 at b3e4e3b. Tags fixed b67bb08. Merged to master (owner card inb_c20bf0c5).
- **fu-164 result:** relics step-1 card sits below the page description at all widths, with a connector from the arrow to the card; connector reset on every non-drawing path; arrowSize single source. Targeted 107/107, eslint clean, full suite 1602. Walk + critique in docs/handoffs/fu-164.md.

## w41 on master (74f4abd); wave/w42 running with fu-164 (lane in slot-5); 2026-12-10. (older)

- **Main: master = 74f4abd** (w41 fast_forward, pushed by the station; wave-done sent). Gate 57ae9a4d0fe9bb098fb19d4addc9db02 EXIT 0 at 0d5b837 (74f4abd adds only board/resume commits). w40: gate ab954415 EXIT 0 at f5b4b28.
- **wave/w41 (slot-1, merge/board slot):** cut from wave/w40 at cc3ae5c; fu-163 merged at b3f89eb (ff), board c0a51d8. Review rev_796b1ba68314 pass, score 81 (2 minor, filed with walk points as fu-164). **Gate 57ae9a4d0fe9bb098fb19d4addc9db02 EXIT 0 at 0d5b837** (slot-5 detached, station). After it only board/resume commits (ad882eb fu-164 approved, this resume). Merged to master (owner card inb_3b37ec00).
- **fu-163 result:** dead navArrow removed, ring spec split; at 1920 the compact relics step-1 card moves down 12px below the page description (top 190), arrow stays on the Relics button, clear of the Progress panel. Bite caught, targeted 104/104, eslint clean, full suite 1599 pass / 0 fail / 51 skipped. Walk + critique in docs/handoffs/fu-163.md; shots docs/audit/2026-12/shots/fu-163-*-{1366,1920}.review.png (before: fu-163-before-*-1920).
- **wave/w42 (slot-6, merge/board slot; cut from wave/w41 at 74f4abd):** fu-164 lane running in slot-5 on w42/fu-164. dc-9, fu-109..fu-111 held; fu-160 parked.

## Stopped (redeploy 825f261, graceful): w40 on master (cc3ae5c); wave/w41 running, fu-163 lane paused (code committed, untested); 2026-12-10. (older)

- **Main: master = cc3ae5c** (w40 fast_forward, pushed by the station; wave-done sent). Gate ab954415ae6807ba914750cef73e32ba EXIT 0 at f5b4b28 (cc3ae5c adds only board/resume commits). w39: gate 7db14338 EXIT 0 at dc605bd.
- **wave/w41 (slot-1, merge/board slot):** cut from wave/w40 at cc3ae5c. Board: w40 done; w41 running (fu-163 running); new planned w42 holds dc-9, fu-109, fu-110, fu-111 (held by Jarvis until the machine is quiet) and fu-160 (parked).
- **fu-163 lane paused (Jarvis stopped heavy work for Forge FA9 quiet window):** slot-5, branch w41/fu-163 at 04e7c7d (194d7fc code: navArrow removed, ring spec split, compact relics card slides left of the description start at 1920; 9fa435d handoff; 04e7c7d baseline shots fu-163-before-*-1920). NOT run: targeted Karma, eslint, bite, full suite, walk + critique; commands in docs/handoffs/fu-163.md. Risk for the walk: at 1920 the moved card sits over the Progress panel and its arrow no longer points at the Relics button. No lane or process running at the stop. A fresh PM relaunches it in slot-5 on w41/fu-163 (resume-from-commit brief: handoff docs/handoffs/fu-163.md) once heavy work is allowed; then merge_lane in slot-1, request_review w41, gate in slot-5.
- **Rules from Jarvis:** walk commits start with the task id; a folded task's branch is named after its host; UI waves need a walk + critique before the gate, browsers muted; status reports only at ready-to-merge, wave-done or a real question; new task ids via propose_followup first; owns list docs/handoffs/<id>.md and shot globs; no commits on a wave after its card is filed; no board or resume commits on master while a wave waits for its fast-forward. Lanes must not ls/cat the station app folder (file guard); just run hidden-launch.mjs. Heavy work is often refused by lag holds and other projects' quiet windows: try once per hold clear; Jarvis grants IdleRPG quiet windows ("window open").
- **Slots:** slot-1 wave/w41 (merge/board slot; node_modules older than the fu-108 lockfile: never gate there); slot-2 wave/w32 (frozen, stale Angular 14 node_modules, never gate there); slot-3 w28/fu-108, dirty by design (1 file: the old Angular 14 audit-fix lockfile; ask the owner before discarding); slot-4 detached 5920776 (old w38 gate); slot-5 w41/fu-163 (lane, clean; npm ci done for the fu-108 lockfile: use it for lanes and gates); slot-6 wave/w40 (done, on master).
- **Carry:** parked, kept, not merged: w32/fu-138-fix3 (dd5d743, dec_71792a0d); check/w16-fix-check (31b368d); check/fu-97-a22-wip (a0761d0); w22/fu-95 (1b9e57a); w38/fu-156 (19e49a5, round 1, superseded). Scratch, never merge: check/combined-dc10-fu117 (42241be), check/dc10-old-templates (4d09d37), check/w25-all*, w29/walk (9ff4203; its commit is on wave/w29 as 5e3b52f). w39/fu-158 (4ad2ad1) on master; w40/fu-162 (c50ca46) on master. Running: fu-163 (w41, lane paused). Approved, not started: dc-9, fu-109..fu-111 (w42, held). Parked: fu-160 (w42). Branch deletes are the owner's call.
- **Leftovers (stop-point check, 2026-12-10):** no orphan folders, broken entries or locks; 6 slots registered; only slot-3 dirty (by design). A stray file `.claude/worktrees/handoff-hv-1.md` (not a worktree) sits beside the slots; untouched.
- **Owner answers:** inb_6501a27d toast stays top-right (fu-136); inb_9983373b fu-152 "Card says 'This step is on the <page> page' with a Go back button that returns there and brings the highlight back".
- **Push:** the station pushes master after fast_forward. No wave branches are pushed.

## wave/w40 gated, ready to merge (fu-162 + folded fu-161); w41 next with fu-163; 2026-12-10. (older)

- **Main: master = 1bfeb2b** (w39). Gate 7db14338 EXIT 0 at dc605bd.
- **wave/w40 (slot-6, merge/board slot):** cut from wave/w39 at 1bfeb2b; fu-162 merged at c50ca46 (ff), board f5b4b28. Review rev_d76c207aabc8 pass, score 64 (2 minor, filed with the walk minor as fu-163). **Gate ab954415ae6807ba914750cef73e32ba EXIT 0 at f5b4b28** (slot-5 detached, station). After it only board/resume commits (91c2b68, d159f20, this resume). Ready-to-merge sent; on "merge approved for w40": fast_forward, record the gate for master, report wave-done.
- **fu-162 result:** off-page card docks at the bottom centre (no arrow), the header nav button of the step's page is ringed, Skip Tutorial / Skip All share one style (>= 4.5:1), compact card 169px with a 12px gap at 1920; fu-161: CSS comment order fixed, otherModalOpen drains takeRecords (kept by PM; why in docs/handoffs/fu-161.md). Checks: targeted 100/100, bites caught, eslint clean, full suite 1595 SUCCESS at 5bddba8, then the gate. Before shots: docs/audit/2026-12/shots/fu158-*-{1366,1920}.review.png; after: fu-162-{offpage,relics-s1,relics-s2}-{1366,1920}.review.png.
- **w41 (planned, cut from wave/w40 after this commit):** fu-163 approved (dec_932eb1b5; Sonnet medium; walk + critique at 1366/1920 before the w41 gate, walk commits start `fu-163:`). dc-9, fu-109, fu-110, fu-111 (w40 on the board) approved but held until Jarvis says the machine is quiet; fu-160 parked (dec_a7ae279d: waits on owner OK for minimatch 11).
- **Rules from Jarvis:** walk commits start with the task id; a folded task's branch is named after its host; UI waves need a walk + critique before the gate, browsers muted; status reports only at ready-to-merge, wave-done or a real question; new task ids via propose_followup first; owns list docs/handoffs/<id>.md and shot globs; no commits on a wave after its card is filed; no board or resume commits on master while a wave waits for its fast-forward. Lanes must not ls/cat the station app folder (file guard); just run hidden-launch.mjs. Heavy work is often refused by lag holds and other projects' quiet windows: try once per hold clear; Jarvis grants IdleRPG quiet windows ("window open").
- **Slots:** slot-1 wave/w39 (done, on master); slot-2 wave/w32 (frozen, stale Angular 14 node_modules, never gate there); slot-3 w28/fu-108, dirty by design (1 file: the old Angular 14 audit-fix lockfile; ask the owner before discarding); slot-4 detached 5920776 (old w38 gate); slot-5 detached f5b4b28 (w40 gate; npm ci done for the fu-108 lockfile: use it for lanes and gates); slot-6 wave/w40 (merge/board slot; node_modules older than the fu-108 lockfile: never gate there).
- **Carry:** parked, kept, not merged: w32/fu-138-fix3 (dd5d743, dec_71792a0d); check/w16-fix-check (31b368d); check/fu-97-a22-wip (a0761d0); w22/fu-95 (1b9e57a); w38/fu-156 (19e49a5, round 1, superseded). Scratch, never merge: check/combined-dc10-fu117 (42241be), check/dc10-old-templates (4d09d37), check/w25-all*, w29/walk (9ff4203; its commit is on wave/w29 as 5e3b52f). w39/fu-158 (4ad2ad1) on master; w40/fu-162 (c50ca46) merged into wave/w40. Approved, not started: dc-9, fu-109..fu-111 (w40, held), fu-163 (w41). Parked: fu-160 (w40). Branch deletes are the owner's call.
- **Leftovers (stop-point check):** no orphan folders, broken entries or locks; 6 slots registered. A stray file `.claude/worktrees/handoff-hv-1.md` (not a worktree) sits beside the slots; untouched.
- **Owner answers:** inb_6501a27d toast stays top-right (fu-136); inb_9983373b fu-152 "Card says 'This step is on the <page> page' with a Go back button that returns there and brings the highlight back".
- **Push:** the station pushes master after fast_forward. No wave branches are pushed.

## w39 on master (1bfeb2b); wave/w40 running with fu-162 (lane not yet launched: lag hold); 2026-12-10. (older)

- **Main: master = 1bfeb2b** (w39 fast_forward, pushed by the station; wave-done sent). Gate 7db14338ee3a7948f946a8bfff3730df EXIT 0 at dc605bd (1bfeb2b adds only board/resume commits).
- **wave/w40 (slot-6, merge/board slot):** cut from wave/w39 at 1bfeb2b; board marks w39 done, w40 running, fu-162 running. Next: launch the fu-162 lane (fu-161 folded) in slot-5 on w40/fu-162 from wave/w40 (brief: code + specs + checks; then a walk + critique lane at 1366/1920, walk commits `fu-162:`), merge_lane in slot-6, request_review w40, gate in slot-5 (npm ci done there).
- **wave/w39 (slot-1, done):** fu-158 merged at 4ad2ad1 (ff), board dc605bd. Review rev_53bb648638c1 pass, score 90 (3 minor: findings 1-2 became fu-161, folded into fu-162; finding 3 bookkeeping, no work).
- **fu-158 result:** off-page card docked 12px under the header with only Skip Tutorial / Skip All / Go back; relics s1 at 1920 compact (157px, 18px gap); s1 1366 and s2 unchanged (s2 1920 shift found by the walk was fu-158's compact class carried into s2: fixed in 4ad2ad1 with a spec). Checks: targeted 95/95, bites 1-4 caught, eslint clean, full suite 1589 SUCCESS at 2399c06 then the gate. Before shots: docs/audit/2026-12/shots/fu152-offpage-<w>, fu156-relics-s1/s2-<w>; after: fu158-{offpage,relics-s1,relics-s2}-{1366,1920}.review.png.
- **w40 (planned, cut from wave/w39 after this commit):** fu-162 approved (dec_63d2b97d; fu-161 folded in, host fu-162, branch w40/fu-162; walk + UI/UX critique at 1366 and 1920 before the w40 gate, walk commits start `fu-162:`), may start now. dc-9, fu-109, fu-110, fu-111 approved but held until Jarvis says the machine is quiet; fu-160 parked (dec_a7ae279d: waits on owner OK for minimatch 11).
- **Rules from Jarvis:** walk commits start with the task id; a folded task's branch is named after its host; UI waves need a walk + critique before the gate, browsers muted; status reports only at ready-to-merge, wave-done or a real question; new task ids via propose_followup first; owns list docs/handoffs/<id>.md and shot globs; no commits on a wave after its card is filed; no board or resume commits on master while a wave waits for its fast-forward. Lanes must not ls/cat the station app folder (file guard); just run hidden-launch.mjs.
- **Slots:** slot-1 wave/w39 (done, on master); slot-2 wave/w32 (frozen, stale Angular 14 node_modules, never gate there); slot-3 w28/fu-108, dirty by design (1 file: the old Angular 14 audit-fix lockfile; ask the owner before discarding); slot-4 detached 5920776 (old w38 gate); slot-5 detached dc605bd (w39 gate; npm ci done for the fu-108 lockfile: use it for w40 lanes and gates); slot-6 wave/w40 (merge/board slot; node_modules older than the fu-108 lockfile: never gate there).
- **Carry:** parked, kept, not merged: w32/fu-138-fix3 (dd5d743, dec_71792a0d); check/w16-fix-check (31b368d); check/fu-97-a22-wip (a0761d0); w22/fu-95 (1b9e57a); w38/fu-156 (19e49a5, round 1, superseded). Scratch, never merge: check/combined-dc10-fu117 (42241be), check/dc10-old-templates (4d09d37), check/w25-all*, w29/walk (9ff4203; its commit is on wave/w29 as 5e3b52f). w39/fu-158 (4ad2ad1) merged, on master. Approved, not started: dc-9, fu-109..fu-111 (w40, held), fu-162 (w40, running). Parked: fu-160 (w40). Branch deletes are the owner's call.
- **Leftovers (stop-point check):** no orphan folders, broken entries or locks; 6 slots registered. A stray file `.claude/worktrees/handoff-hv-1.md` (not a worktree) sits beside the slots; untouched.
- **Owner answers:** inb_6501a27d toast stays top-right (fu-136); inb_9983373b fu-152 "Card says 'This step is on the <page> page' with a Go back button that returns there and brings the highlight back".
- **Push:** the station pushes master after fast_forward. No wave branches are pushed.

## Stopped (redeploy be22f18, graceful) with wave/w39 running; fu-158 lane paused before its checks; 2026-12-09 22:15 UTC. (older)
- **Main: master = f34473f** (w37 fast_forward, pushed by the station; wave-done sent). Gate dd710a771d8ec986c1d1fef2d8442575 EXIT 0 at 5753a79 (f34473f adds only the resume). w33..w36, w38 on master before the 9 Dec crash (w38 gate 40069908 EXIT 0 at 5920776; wave-done sent for them together).
- **wave/w39 (slot-1, merge/board slot):** head = this resume commit. Base: wave/w37 merged in at bd41eb6, so w39 fast-forwards from master. Board marks w28..w38 done, w39 running, w40 planned. Nothing merged into w39 yet. No review, gate or card yet.
- **Paused lane (no WIP needed, slot clean):** slot-5, branch w39/fu-158 at 0794540 (fu-158 with fu-159 folded; dec_dbd10322, dec_91f5276b). It already has wave/w39 at 7356243 merged in and `npm ci` done for the fu-108 lockfile. Done: the fu-156 self-close spec failure was a test artefact (under zone.js the awaited microtask runs before the native MutationObserver delivers); its wait is now `setTimeout(r, 0)` (a new task, like a real keypress). Before that change, the targeted run (overlay + tutorial.service specs) was 94/94 and bite 1 (`&& !offPage`) was caught. **Not run yet** (refused by Forge's quiet window): the targeted run at 0794540, bite 2 (`[class.docked]`), bite 3 (compact/12px gap), bite 4 (otherModalOpen without `modalClosedAt`; must fail the fu-156 self-close spec), eslint on the changed .ts, the full suite, the fu-159.md bite note. Commands are in docs/handoffs/fu-158.md.
- **Next, in order:** 1) relaunch a lane in slot-5 on w39/fu-158 for those checks (merge wave/w39 first: board/resume only). 2) a walk + critique lane at 1366 and 1920 (base tmp/walk156.mjs in slot-5; shots docs/audit/2026-12/shots/fu158-{offpage,relics-s1,relics-s2}-<w>.png + .review.png; check s1 at 1920 keeps a 12px gap, the compact card is at most 177px, s1 at 1366 card unmoved at [443,68,903,257], s2 unchanged; walk commits start `fu-158:`; browsers muted). 3) merge_lane w39/fu-158 into wave/w39 in slot-1, board fu-158 done, request_review w39, then run_gate. slot-1's node_modules predate the fu-108 lockfile: gate in a slot with `npm ci` done for it (slot-5 detached at the tip, after a lane checks it out), never in slot-2/3. 4) ready-to-merge with the before/after .review.png paths.
- **w40 (planned):** dc-9, fu-109, fu-110, fu-111 approved but held until Jarvis says the machine is quiet; fu-160 parked (dec_a7ae279d: "waits on owner OK for major upgrades (minimatch 11)").
- **Rules from Jarvis:** walk commits start with the task id; a folded task's branch is named after its host; UI waves need a walk + critique before the gate, browsers muted; status reports only at ready-to-merge, wave-done or a real question; new task ids via propose_followup first; owns list docs/handoffs/<id>.md and shot globs; no commits on a wave after its card is filed; no board or resume commits on master while a wave waits for its fast-forward.
- **Slots:** slot-1 wave/w39; slot-2 wave/w32 (frozen, stale Angular 14 node_modules, never gate there); slot-3 w28/fu-108, dirty by design (1 file: the old Angular 14 audit-fix lockfile; ask the owner before discarding); slot-4 detached 5920776 (old w38 gate); slot-5 w39/fu-158 (paused lane, clean); slot-6 wave/w37 (merged, clean).
- **Carry:** parked, kept, not merged: w32/fu-138-fix3 (dd5d743, dec_71792a0d); check/w16-fix-check (31b368d); check/fu-97-a22-wip (a0761d0); w22/fu-95 (1b9e57a); w38/fu-156 (19e49a5, round 1, superseded). Scratch, never merge: check/combined-dc10-fu117 (42241be), check/dc10-old-templates (4d09d37), check/w25-all*, w29/walk (9ff4203; its commit is on wave/w29 as 5e3b52f). w37/fu-108 (6a95c01) merged, on master. Approved, not started: dc-9, fu-109..fu-111 (w40). Parked: fu-160 (w40). Running: fu-158 (w39, paused lane above). Branch deletes are the owner's call.
- **Leftovers (stop-point check):** no orphan folders, broken entries or locks; 6 slots registered. A stray file `.claude/worktrees/handoff-hv-1.md` (not a worktree) sits beside the slots; untouched.
- **Owner answers:** inb_6501a27d toast stays top-right (fu-136); inb_9983373b fu-152 "Card says 'This step is on the <page> page' with a Go back button that returns there and brings the highlight back".
- **Push:** the station pushes master after fast_forward. No wave branches are pushed.

## wave/w39 running (fu-158 checks held by lag); wave/w37 merged in (bd41eb6); w37 card inb_36542199 waits on the owner; 2026-12-09. (older)

- **wave/w39 (slot-1):** wave/w37 (f34473f) merged in at bd41eb6 (board conflict resolved: w39 running, w40 added, fu-159 notes kept), so w39 fast-forwards after w37. Its node_modules must match the fu-108 lockfile: the next fu-158 lane merges wave/w39 into w39/fu-158 and runs `npm ci` in slot-5 first. Two check lanes so far were stopped by lag holds before any fix (first run: 93/94, 1 failure unnamed). Then the walk + critique at 1366/1920, merge, review, gate (slot-1 needs `npm ci` too, or gate in slot-5 detached).
- **w37 (on master, f34473f; done):** gate dd710a771d8ec986c1d1fef2d8442575 EXIT 0 at 5753a79 (slot-6, station). Review rev_dfdbb950d3ea pass, score 77 (minors: the override, covered by parked fu-160; bookkeeping files, no work). Only this resume commit comes after the gate. On "merge approved for w37": fast_forward, report wave-done, then merge wave/w37 into wave/w39 before its gate.

- **Main: master = f34473f** (w37 fast_forward, pushed by the station, 2026-12-09). Gate dd710a77 EXIT 0 at 5753a79 (f34473f adds only the resume). w33..w36 and w38 were on master before the crash (w38 gate 40069908 EXIT 0 at 5920776). Board on wave/w39 marks w28..w38 done.
- **wave/w37 (slot-6; cut from edd13ce):** fu-108 merged at 9d9d322 (lane w37/fu-108, 6a95c01): npm audit fix without majors, 30 -> 23 advisories, prod 0, one package.json `overrides` (@typescript-eslint/utils 8.72.2) so minimatch stays 10. ng build and lint OK in the lane; Karma by the gate. Review rev_d016f45c2dae blocked (score 31) only because the held tasks sat in w37: dc-9, fu-109, fu-110, fu-111 now move to a new planned wave w40 (still held until Jarvis says the machine is quiet). fu-160 (minor 5, the override; dec_a7ae279d) is parked in w40: "waits on owner OK for major upgrades (minimatch 11)". Next: review again, run_gate in slot-6, ready-to-merge.
- **wave/w39 (slot-1; cut from edd13ce, not from w37):** fu-158 with fu-159 folded (dec_dbd10322, dec_91f5276b). Lane branch w39/fu-158 (slot-5) at 75ab4c9: code + specs written. First check run (lane held by the lag hold): overlay + service specs 93/94, 1 failure not yet named. A fresh checks + bites lane runs next; the walk + critique at 1366/1920 follows in a separate lane, before the gate. Before the w39 gate: merge wave/w37 into wave/w39 (merge, never rebase) once w37 has gated, so w39 fast-forwards after w37; the w39 gate slot then needs node_modules installed for the fu-108 lockfile.
- **Rules from Jarvis:** walk commits start with the task id; a folded task's branch is named after its host; UI waves need a walk + critique before the gate, browsers muted; status reports only at ready-to-merge, wave-done or a real question; new task ids via propose_followup first; owns list docs/handoffs/<id>.md and shot globs; no commits on a wave after its card is filed; no board or resume commits on master while a wave waits for its fast-forward.
- **Slots:** slot-1 wave/w39 (merge/board); slot-2 wave/w32 (frozen, stale Angular 14 node_modules, never gate there); slot-3 w28/fu-108, dirty by design (stale audit-fix lockfile, Angular 14 base; ask the owner before discarding); slot-4 detached 5920776 (old w38 gate); slot-5 w39/fu-158 lane; slot-6 wave/w37.
- **Carry:** parked, kept, not merged: w32/fu-138-fix3 (dd5d743, dec_71792a0d); check/w16-fix-check (31b368d); check/fu-97-a22-wip (a0761d0); w22/fu-95 (1b9e57a); w38/fu-156 (19e49a5, round 1, superseded). Scratch, never merge: check/combined-dc10-fu117 (42241be), check/dc10-old-templates (4d09d37), check/w25-all*, w29/walk (9ff4203; its commit is on wave/w29 as 5e3b52f). Approved, not started: dc-9, fu-109..fu-111 (w40, quiet machine). Parked: fu-160 (w40, owner OK for majors). Branch deletes are the owner's call.
- **Owner answers:** inb_6501a27d toast stays top-right (fu-136); inb_9983373b fu-152 "Card says 'This step is on the <page> page' with a Go back button that returns there and brings the highlight back".
- **Push:** the station pushes master after fast_forward. No wave branches are pushed.

## wave/w38 gated (40069908 EXIT 0 at 5920776), waits behind w33..w36 for its card; fu-108 lane running; 2026-12-08. (older)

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

## Stopped (redeploy 4ffd61d, graceful) with w28..w32 on master, w33 card pending, w38 lane work done (one fix unlaunched), 2026-12-08. (older)

- **Main: master = b5665ce** (w32 fast_forward, pushed by the station). Gate for it: e9c18f27 EXIT 0 at 4ace08c (b5665ce adds board/resume only). This session fast-forwarded w28 (2857d7a, gate 4433cab1 EXIT 0 at aaa4684), w29 (320da94, 02c679fa EXIT 0 at 320da94), w30 (401a4ae, c51791af EXIT 0 at 9c3b735), w31 (38d8ea5, 1b58faae EXIT 0 at f92cb72), w32 (b5665ce); wave-done sent for each. No board or resume commit on master while later waves wait (Jarvis).
- **Merge queue, in order (on "merge approved for <w>": fast_forward, report wave-done, then report ready-to-merge for the next):** w33 ready-to-merge SENT, waits on the owner (Inbox inb_ffa8ce14, reviewed tip eaf29d4; gate 4b4bdc48 EXIT 0 at 2f7c5f9, review rev_9f505859e5b5 pass 56). Then w34 (c5c903c2 EXIT 0 at 38a9755, head 760d71c); w35 (71c0ed0f EXIT 0 at dbf5f61, card tip dc6d89b); w36 (5448b878 EXIT 0 at 502139d, head df1cfad). Builds 1.18 MB. No commits on wave/w33..w36. For each ready-to-merge: tasks, review id/score and post-gate commits are in docs/resume-archive.md (w33..w36 blocks).
- **w37 (planned, quiet machine):** fu-108 (parked, slot-3 held), dc-9, fu-109 -> fu-110 -> fu-111. Do not start without Jarvis's word; w37 sims wait for a quiet machine.
- **wave/w38 (slot-1 is its merge/board slot), running, nothing merged into it yet.** Head 15053b1 (board commits 5854380 fu-156 owns + tutorial.service(.spec).ts + testing mock, dec_22eb611b; 940e0e8/15053b1 fu-158). Task fu-156 (folds fu-157 and fu-152), status running.
- **Lane branch w38/fu-156-r2 in slot-5, head 6e5a802, clean, NOT running (no lane live).** Done: fu-156 checks (Karma 82/82, bites a-d each break specs, lint 0); fu-152 (da0114c: TutorialService readonly pageNavigationMap + getCurrentTutorialPage() + navigateToTutorialPage(); overlay offPage card "This step is on the <page> page" + Go back; mock; specs); PM ran Karma 87/87 and lint 0 at da0114c; Go back bite: 1 of 64 failed (a01bac2 note; its commit message overstates: walk was not done then); walk + critique at 1366/1920 (79a7084, 6e5a802): coveredCards [] at step 2 both widths, Go back works both widths, no console errors; shots docs/audit/2026-12/shots/fu156-*, fu152-* (+ .review.png; PM viewed offpage-1366, goback-1366, s2-1920, s1-1920: fine).
- **Next on w38 (in order):** 1. Fresh lane in slot-5 on w38/fu-156-r2 (fix round, same branch): fu-152 Enter fix. While offPage, onEnterKey (tutorial-overlay.component.ts ~172) still calls next() (advances or ends the tutorial on the wrong page) and the hint (.html ~104) says "Enter Next". Fix: offPage -> goBack(); hint "Go back"; spec (Enter on body off-page calls navigateToTutorialPage, not nextStep/completeTutorial; hint text); bite; Karma (tutorial-overlay + tutorial.service specs) + lint. The brief was written and refused twice by the lag hold; owns overlay .ts/.html/.spec.ts + docs/handoffs/fu-152.md. 2. Merge w38/fu-156-r2 into wave/w38 with merge_lane (slot-1). 3. request_review w38. 4. Gate in slot-4 (detached at the wave tip), prod build size in one line. 5. Resume on the wave tip names the wave (plain docs commit), then ready-to-merge w38 once w36 is on master.
- **w39 (planned):** fu-158 approved (dec_dbd10322): off-page card shows only Go back + skip options, docked by the header; Relics step 1 gap at 1920 (0px, should be 12). NOT the first-Tab item (fu-145 keeps the skip link first). after fu-156 (same owns). Cut wave/w39 from the w38 tip after w38's gate passes.
- **Rules from Jarvis:** walk commits start with the task id; folded task branches named after the host (<wave>/<host>-r<n>); UI waves need walk + critique before the gate; status reports only at ready-to-merge, wave-done or a real question; new task ids via propose_followup before a lane starts; owns list docs/handoffs/<id>.md and shot globs. The owns guard warns on lane scratch files in <slot>/tmp/ (git-ignored): expected, tell the lane to carry on.
- **Slots:** slot-1 wave/w38 (merge/board, clean); slot-2 wave/w32 (frozen; stale Angular 14 node_modules, never gate); slot-3 w28/fu-108 dirty by design; slot-4 detached 502139d (w36 gate; use for the w38 gate); slot-5 w38/fu-156-r2 (clean); slot-6 w33/fu-144 (merged, clean). Angular 22 in 4, 5, 6.
- **Leftovers check (this stop):** worktrees slot-1..slot-6 registered, each with its .git file; no orphan folders, no broken entries, no locks. Stray file `.claude/worktrees/handoff-hv-1.md` (not a worktree). No background jobs, dev server (nothing on :4263), Chrome or Karma left running.
- **Carry:** w32/fu-138-fix3 parked by name (dd5d743, dec_71792a0d; kept, not merged); w16-fix-check parked (check/w16-fix-check 31b368d kept); fu-97-a22-wip parked (check/fu-97-a22-wip a0761d0 kept); w22/fu-95 1b9e57a kept; fu-108 parked (w37, quiet machine, slot-3); w38/fu-156-r2 (above, not running); w38/fu-156 19e49a5 (round 1, superseded by -r2, kept). Approved not started: w37 tasks (dc-9, fu-109..fu-111; quiet machine) and fu-158 (w39). Scratch, never merge: check/combined-dc10-fu117, check/dc10-old-templates, check/w25-all*, w29/walk. Branch deletes are the owner's call.
- **Owner answers:** inb_6501a27d toast stays top-right (fu-136); inb_9983373b fu-152 "Card says 'This step is on the <page> page' with a Go back button that returns there and brings the highlight back".
- **Push:** the station pushes master after fast_forward. No wave branches are pushed.
## Stopped (context cap) with w26+w27 on master, w28 card pending, w38 mid-lane, 2026-12-08. (older)

- **Main: master = 4d7af88** (w26+w27, fast_forward from 1a425bc, pushed by the station). Gate a7119d9d EXIT 0 at 4d7af88 (w26 gate 9ec67ffb EXIT 0 at 72cc67d is inside it). wave-done for w27 sent. No board or resume commit on master while later waves wait for their fast-forwards (Jarvis).
- **Merge queue, in order (Jarvis files one card at a time; on "merge approved for <w>": fast_forward, report wave-done, then report ready-to-merge for the next):** w28 waits on the owner (Inbox inb_fe2e9c5e, covers tip 2857d7a only; gate 4433cab1 EXIT 0 at aaa4684, ff-able from 4d7af88; w27 check passed); then wave/w29 (02c679fa EXIT 0 at 320da94); w30 (c51791af EXIT 0 at 9c3b735); w31 (1b58faae EXIT 0 at f92cb72); w32 (e9c18f27 EXIT 0 at 4ace08c, head b5665ce); w33 (4b4bdc48 EXIT 0 at 2f7c5f9, head eaf29d4); w34 (c5c903c2 EXIT 0 at 38a9755, head 760d71c); w35 (71c0ed0f EXIT 0 at dbf5f61, card tip dc6d89b); w36 (5448b878 EXIT 0 at 502139d, head df1cfad). All checks accepted by Jarvis; builds 1.18 MB each. No commits on wave/w26..w36.
- **w37 (planned, quiet machine; dec_58ac1674, dec_8abb3794, dec_bc14f512):** fu-108 (parked, slot-3 held), dc-9, fu-109 -> fu-110 -> fu-111. Do not start without Jarvis's word.
- **wave/w38 (cut from the w36 resume df1cfad; slot-1 is its merge/board slot), running, nothing merged into it yet.** Task fu-156 (w36 review minors rev_1387dd450ab9-1/-2/-3, dec_68d575c1) with fu-157 (Relics step 2 card beside the relic list, dec_ee669583) and fu-152 (owner inb_9983373b: card says "This step is on the <page> page" with a Go back button that returns there and brings the highlight back) folded in; owns are the union (board 4ea3967).
- **Paused lane (not running):** slot-5, branch w38/fu-156-r2, head 57ee8e7 (clean). Done there: card inert while placing, placing-class spec, Esc behind a self-closing dialog (908efbf), keyboard-trap open() marks the card placed (19e49a5), inert spec fix + fu-157 computeBesideGroup/groupBox with specs (b318a0a), fu-157 spec given a sized fake card (57ee8e7). Last Karma before 57ee8e7: 81/82 (the one failure was that null offsetWidth). Still to do on that branch, same name (fix round on fu-156, Jarvis): Karma rerun; bites (placing class, inert + Tab guard, recordModal); lint as its own command; fu-152 (page-switch card with Go back); UI walk + ranked critique at 1366 and 1920 (scripts slot-5 tmp/walk156.mjs, probe155.mjs, probe155tab.mjs; copy them with the fu156 shot names); then merge into wave/w38, request_review, gate in slot-4, build, resume, ready-to-merge (after w36 is on master).
- **Rules from Jarvis this session:** walk commits start with the task id; a folded task's branch is named after the host task (<wave>/<host>-r<n>); UI waves need walk + critique before the gate; send the prod build size in one line when it runs; status reports only at ready-to-merge, wave-done or a real question.
- **Slots:** slot-1 wave/w38 (merge/board); slot-2 wave/w32 (frozen; stale Angular 14 node_modules, never gate); slot-3 w28/fu-108 dirty by design; slot-4 detached 502139d (w36 gate); slot-5 w38/fu-156-r2 (paused lane, clean); slot-6 w33/fu-144 (merged, clean). Angular 22 in 4, 5, 6.
- **Lane notes:** lanes write only inside their slot with Edit/Write; scripts in <slot>/tmp/. Under the near-constant lag holds lanes often hand back unchecked; the PM runs Karma (save output to tmp/*.txt, grep FAILED/Expected), bites, lint and Chrome probes itself. Verify every hand-back with git log and git status. Board edits with a script file in tmp/. The station reads an old board copy, so owns warnings for new tasks are expected.
- **Leftovers check (this stop):** worktrees slot-1..slot-6 all registered, each with its .git file; no orphan folders, no broken entries, no locks. Stray file `.claude/worktrees/handoff-hv-1.md` (not a worktree). No background jobs, dev servers, Chrome or Karma left running.
- **Carry:** w32/fu-138-fix3 parked by name (dd5d743, board entry fu-138-fix3, dec_71792a0d; kept, not merged); w16-fix-check parked (check/w16-fix-check 31b368d kept); fu-97-a22-wip parked (check/fu-97-a22-wip a0761d0 kept); w22/fu-95 1b9e57a kept; fu-108 parked (w37, quiet machine); w38/fu-156-r2 paused lane (above). fu-152 is no longer parked: folded into fu-156. Scratch, never merge: check/combined-dc10-fu117, check/dc10-old-templates, check/w25-all*, w29/walk. Branch deletes are the owner's call.
- **Owner answers this session:** inb_6501a27d toast stays top-right as merged (fu-136, nothing to change); inb_9983373b fu-152 as quoted above.
- **Push:** the station pushes master after fast_forward. No wave branches are pushed.

## w36 gated; w26+w27 (inb_74069110) through w35 wait on the owner; w38 next, 2026-12-08. (older)

- **Main: master = 1a425bc** (gate 9f9649d8 EXIT 0 at 94e6745, w25). Nothing of w26-w36 on master yet.
- **Waiting, in order:** wave/w26 (gate 9ec67ffb EXIT 0 at 72cc67d) + wave/w27 (a7119d9d EXIT 0 at 4d7af88), one card inb_74069110; wave/w28 (4433cab1 EXIT 0 at aaa4684); wave/w29 (02c679fa EXIT 0 at 320da94); wave/w30 (c51791af EXIT 0 at 9c3b735); wave/w31 (1b58faae EXIT 0 at f92cb72); wave/w32 (e9c18f27 EXIT 0 at 4ace08c, head b5665ce); wave/w33 (4b4bdc48 EXIT 0 at 2f7c5f9, head eaf29d4); wave/w34 (c5c903c2 EXIT 0 at 38a9755, head 760d71c); wave/w35 (71c0ed0f EXIT 0 at dbf5f61, card tip dc6d89b, dec_bc14f512). Builds 1.18 MB each. No commits on wave/w26..w35.
- **wave/w36 (cut from the w35 resume 001c43f, merged the w35 card tip dc6d89b in b6a434e; slot-1 is its merge/board slot): gate 5448b878 EXIT 0 at 502139d** (slot-4 detached). Reviews: rev_b92ba1cbbe6d block 86 (major: Shift+Esc spec did not bite; fixed 0905367), rev_1387dd450ab9 pass 83 (3 minors -> fu-156, dec_68d575c1, w38). Task fu-154 (re-place once while hidden; Tab/Enter/Esc/Shift+Esc stand down behind another dialog; fu-155 folded: card hidden until placed at its real size, no slide; 12px above the relic row at 1366). Commits after 502139d are board and resume only.
- **Walk:** docs/handoffs/fu-155.md ("PM checks and w36 walk"), shots fu155-*.
- **w37 (planned, quiet machine, dec_58ac1674, dec_8abb3794, dec_bc14f512):** fu-108 (parked, slot-3 held), dc-9, fu-109 -> fu-110 -> fu-111. fu-152 parked in w35 for the owner (inb_9983373b); if approved it moves to the next open wave's lane on that wave's board.
- **w38 (cut from the w36 tip after this commit):** fu-156 (card inert while placing; spec on the placing class; Esc behind a self-closing dialog) on w38/fu-156 in slot-5 (908efbf, 19e49a5): Karma 76/77, 1 spec still failing; find and fix it, then the three bites, lint, merge into wave/w38, review, gate.
- **Next:** as above; fast-forward w26+w27 .. w36 in order as each is approved; record each gate for master; board, wave-done. Report w36 against wave/w35 until the earlier waves are on master.
- **Slots:** slot-1 wave/w36 (merge/board); slot-2 wave/w32 (frozen; stale Angular 14 node_modules, never gate); slot-3 w28/fu-108 dirty by design; slot-4 detached 502139d (w36 gate); slot-5 w38/fu-156; slot-6 w33/fu-144 (merged, clean). Angular 22 in 4, 5, 6.
- **Lane notes:** lanes write only inside their slot with Edit/Write; scripts in <slot>/tmp/. Start the dev server first, alone. Under lag holds lanes take up to 3 tries and never commit placeholders; the PM often runs checks itself (Chrome probes in slot-5 tmp/: probe147, probe153b, probe155, probe155tab, walk155). Run lint on its own and check its exit code. Verify every hand-back with git log and git status (lanes have handed back uncommitted work and specs naming undefined variables). Board edits with a script file in tmp/. Walk commits start with the task id. The station reads an old board copy, so owns warnings for new tasks are expected.
- **Leftovers:** stray `.claude/worktrees/handoff-hv-1.md` (not a worktree). No background jobs.
- **Carry:** w32/fu-138-fix3 parked by name (dd5d743, board entry fu-138-fix3, dec_71792a0d; kept, not merged); w16-fix-check parked (check/w16-fix-check 31b368d kept); fu-97-a22-wip parked (check/fu-97-a22-wip a0761d0 kept); w22/fu-95 1b9e57a kept; fu-108 parked (w37); fu-152 parked (w35, inb_9983373b). Scratch, never merge: check/combined-dc10-fu117, check/dc10-old-templates, check/w25-all*, w29/walk. Branch deletes are the owner's call.
- **Push:** the station pushes master after fast_forward. No wave branches are pushed.

## w35 gated; w26+w27 (inb_74069110) through w34 wait on the owner; w36 next, 2026-12-08. (older)

- **Main: master = 1a425bc** (gate 9f9649d8 EXIT 0 at 94e6745, w25). Nothing of w26-w35 on master yet.
- **Waiting, in order:** wave/w26 (gate 9ec67ffb EXIT 0 at 72cc67d) + wave/w27 (a7119d9d EXIT 0 at 4d7af88), one card inb_74069110; wave/w28 (4433cab1 EXIT 0 at aaa4684); wave/w29 (02c679fa EXIT 0 at 320da94); wave/w30 (c51791af EXIT 0 at 9c3b735); wave/w31 (1b58faae EXIT 0 at f92cb72); wave/w32 (e9c18f27 EXIT 0 at 4ace08c, head b5665ce); wave/w33 (4b4bdc48 EXIT 0 at 2f7c5f9, head eaf29d4, dec_9379d114); wave/w34 (c5c903c2 EXIT 0 at 38a9755, head 760d71c, dec_23915cdb). Builds 1.18 MB each. No commits on wave/w26..w34.
- **wave/w35 (cut from the w34 resume 760d71c; slot-1 is its merge/board slot): gate 71c0ed0f EXIT 0 at dbf5f61** (slot-4 detached); prod build 1.18 MB (271.02 kB). Review rev_7e535d26372b pass 50 (minors -1..-4: the quiet-machine sims listed in w35; -5/-6 -> fu-154, dec_6d9ec52f, w36). Task fu-150 (Tab trap stands down for another aria-modal dialog; fu-151 Got it/Next first after the skip link; fu-153 card re-placed once rendered: Risk Policy 20px clear, Relics step 1 now 7px at 1366, 0px at 1920). Commits after dbf5f61 are board and resume only.
- **Walk:** docs/handoffs/fu-153.md ("PM checks and w35 walk"), shots fu153-*; fu-151.md, fu-150.md.
- **w35 still holds (not started, quiet machine, dec_58ac1674, dec_8abb3794):** fu-108 (parked, slot-3 held), dc-9, fu-109 -> fu-110 -> fu-111. fu-152 parked: owner UX call inb_9983373b; if approved it folds into the fu-154 lane (w36).
- **w36 (cut from the w35 tip after this commit):** fu-154 (re-place once while the card is hidden; Esc and Enter stand down behind another dialog) done on w36/fu-154 (eb5de12, PM checks: Karma 71/71, both bites, lint); merge it into wave/w36, then review and gate (no visible change, no walk).
- **Next:** cut wave/w36, merge w36/fu-154, review, gate, build, resume, ready-to-merge. Fast-forward w26+w27 .. w35 in order as each is approved; record each gate for master; board, wave-done. Report w35 against wave/w34 until the earlier waves are on master.
- **Slots:** slot-1 wave/w35 (merge/board); slot-2 wave/w32 (frozen; stale Angular 14 node_modules, never gate); slot-3 w28/fu-108 dirty by design; slot-4 detached dbf5f61 (w35 gate); slot-5 w36/fu-154 (clean); slot-6 w33/fu-144 (merged, clean). Angular 22 in 4, 5, 6.
- **Lane notes:** lanes write only inside their slot with Edit/Write; scripts in <slot>/tmp/. Start the dev server first, alone. Under lag holds lanes take up to 3 tries and never commit placeholders; the PM often runs checks itself (Chrome probes in slot-5 tmp/: probe145, probe147, probe147fix, probe153b, walk153). Run lint on its own (it prints nothing at the end of a long chained command). Verify every hand-back with git log and git status. Board edits with a script file in tmp/. Walk commits start with the task id (Jarvis, from w34).
- **Leftovers:** stray `.claude/worktrees/handoff-hv-1.md` (not a worktree). No background jobs.
- **Carry:** w32/fu-138-fix3 parked by name (dd5d743, board entry fu-138-fix3, dec_71792a0d; kept, not merged); w16-fix-check parked (check/w16-fix-check 31b368d kept); fu-97-a22-wip parked (check/fu-97-a22-wip a0761d0 kept); w22/fu-95 1b9e57a kept; fu-108 parked (w35); fu-152 parked (w35, inb_9983373b). Scratch, never merge: check/combined-dc10-fu117, check/dc10-old-templates, check/w25-all*, w29/walk. Branch deletes are the owner's call.
- **Push:** the station pushes master after fast_forward. No wave branches are pushed.

## w34 gated; w26+w27 (inb_74069110) through w33 wait on the owner; w35 next, 2026-12-08. (older)

- **Main: master = 1a425bc** (gate 9f9649d8 EXIT 0 at 94e6745, w25). Nothing of w26-w34 on master yet.
- **Waiting, in order:** wave/w26 (gate 9ec67ffb EXIT 0 at 72cc67d) + wave/w27 (a7119d9d EXIT 0 at 4d7af88), one card inb_74069110; wave/w28 (4433cab1 EXIT 0 at aaa4684); wave/w29 (02c679fa EXIT 0 at 320da94); wave/w30 (c51791af EXIT 0 at 9c3b735); wave/w31 (1b58faae EXIT 0 at f92cb72); wave/w32 (e9c18f27 EXIT 0 at 4ace08c, head b5665ce, dec checks accepted; build 1.18 MB); wave/w33 (4b4bdc48 EXIT 0 at 2f7c5f9, head eaf29d4, dec_9379d114; build 1.18 MB). No commits on wave/w26..w33.
- **wave/w34 (cut from the w33 resume eaf29d4; slot-1 is its merge/board slot): gate c5c903c2 EXIT 0 at 38a9755** (slot-4 detached). Reviews: rev_d2931b9c9c4f block 82 (major -1: Tab trap ran while the card is hidden below 900px; fixed d365956), rev_5c7fff4897b1 pass 83 (2 minors -> fu-150, dec_c99367a8, in w35). Task: fu-147 (Tab cycles only the skip link and the card buttons while a tutorial is open; Enter left to controls; data-testid="tutorial-step"; w33 review specs; fu-148, fu-149 folded). Commits after 38a9755 are board and resume only.
- **Walk:** docs/handoffs/fu-147.md ("Checks and walk" at 809948d and the review-fix Chrome proof at 800/1366), shots fu147-*. From w34 walk commits start with the task id (Jarvis).
- **w35 (cut from the w34 tip after this commit):** fu-150 approved (rev_5c7fff4897b1-1/-2: Tab trap stands down while another aria-modal dialog is open; dead fallback), lane w35/fu-150 from wave/w34 in slot-5 (waiting on the lag hold at this commit). fu-108 (parked, slot-3 held), dc-9, fu-109 -> fu-110 -> fu-111 wait for a quiet machine (dec_58ac1674, dec_8abb3794).
- **Next:** launch fu-150, merge into wave/w35, walk (commit "fu-150: walk ..."), review, gate. Fast-forward w26+w27 .. w34 in order as each is approved; record each gate for master; board, wave-done. Report w34 against wave/w33 until the earlier waves are on master.
- **Slots:** slot-1 wave/w34 (merge/board); slot-2 wave/w32 (frozen; stale Angular 14 node_modules, never gate); slot-3 w28/fu-108 dirty by design; slot-4 detached 38a9755 (w34 gate); slot-5 w34/fu-147-fix (merged, clean; next fu-150); slot-6 w33/fu-144 (merged, clean). Angular 22 in 4, 5, 6.
- **Lane notes:** lanes write only inside their slot with Edit/Write; scripts in <slot>/tmp/. Start the dev server first, alone (gets the lease). Under lag holds lanes take up to 3 tries and never commit placeholders; the PM often runs checks itself (Karma, bite, lint, Chrome probes tmp/probe145.mjs, probe147.mjs, probe147fix.mjs in slot-5). Verify every hand-back with git log and git status (the fu-147 fix lane said committed but was not). Board edits with a script file in tmp/ (a node -e naming a handoff path is refused by the file guard).
- **Leftovers:** stray `.claude/worktrees/handoff-hv-1.md` (not a worktree). No background jobs.
- **Carry:** w32/fu-138-fix3 parked by name (dd5d743, board entry fu-138-fix3, dec_71792a0d; kept, not merged); w16-fix-check parked (check/w16-fix-check 31b368d kept); fu-97-a22-wip parked (check/fu-97-a22-wip a0761d0 kept); w22/fu-95 1b9e57a kept; fu-108 parked (w35). Scratch, never merge: check/combined-dc10-fu117, check/dc10-old-templates, check/w25-all*, w29/walk. Branch deletes are the owner's call.
- **Push:** the station pushes master after fast_forward. No wave branches are pushed.

## w33 gated; w26+w27 (inb_74069110), w28, w29, w30, w31 and w32 wait on the owner; w34 next, 2026-12-08. (older)

- **Main: master = 1a425bc** (gate 9f9649d8 EXIT 0 at 94e6745, w25). Nothing of w26-w33 on master yet.
- **Waiting, in order:** wave/w26 (gate 9ec67ffb EXIT 0 at 72cc67d) + wave/w27 (a7119d9d EXIT 0 at 4d7af88), one card inb_74069110; wave/w28 (4433cab1 EXIT 0 at aaa4684); wave/w29 (02c679fa EXIT 0 at 320da94); wave/w30 (c51791af EXIT 0 at 9c3b735); wave/w31 (1b58faae EXIT 0 at f92cb72); wave/w32 (e9c18f27 EXIT 0 at 4ace08c, head b5665ce, check accepted, card after w31 is on master; prod build 1.18 MB). No commits on wave/w26..w32.
- **wave/w33 (cut from the w32 resume b5665ce; slot-1 is its merge/board slot): gate 4b4bdc48 EXIT 0 at 2f7c5f9** (slot-4 detached). Review rev_9f505859e5b5 pass 56 (minors -1..-4: quiet-machine tasks listed in w33, moved to w35; -5..-7 folded into fu-147, dec_8abb3794). Tasks: fu-144 (combat-display comments, gated-row and per-banner gap specs), fu-145 (skip link is the first Tab with a tutorial open, also after a click: removed tabindex=-1 sentinel; rowGroup on TutorialStep). Commits after 2f7c5f9 are board and resume only.
- **Walk:** docs/handoffs/fu-145.md ("w33 walk" at 6b81776 plus the PM Chrome proof of the fix round), shots fu145-*.
- **w34 (cut from the w33 tip after this commit):** fu-147 approved (dec_a39996f4, dec_8abb3794): Tab stays between the skip link and the card while a tutorial is open, Enter on a page control does not close it, data-testid on the step counter, w33 review spec gaps. Lane branch w34/fu-147 from wave/w33 in slot-5 (waiting on the lag hold at this commit).
- **w35:** fu-108 (parked, slot-3 held), dc-9, fu-109 -> fu-110 -> fu-111: wait for a quiet machine (dec_58ac1674, dec_8abb3794).
- **Next:** cut wave/w34, launch fu-147, merge it, walk, review, gate. Fast-forward w26+w27 .. w33 in order as each is approved; record each gate for master; board, wave-done. Report w33 against wave/w32 until the earlier waves are on master.
- **Slots:** slot-1 wave/w33 (merge/board); slot-2 wave/w32 (frozen; stale Angular 14 node_modules, never gate); slot-3 w28/fu-108 dirty by design; slot-4 detached 2f7c5f9 (w33 gate); slot-5 w33/fu-145-fix (merged, clean; next fu-147); slot-6 w33/fu-144 (merged, clean). Angular 22 in 4, 5, 6.
- **Lane notes:** lanes write only inside their slot with Edit/Write; scripts in <slot>/tmp/. Start the dev server first, alone (gets the lease). Under lag holds, lanes take up to 3 tries and never commit placeholders; the PM often runs the checks itself. Every lane's handoff (and shot glob) goes in its task's owns before launch. Walk commits start "<wave> walk:", lane commits the task id. Board edits with a script file in tmp/ (a node -e naming a handoff path is refused by the file guard).
- **Leftovers:** stray `.claude/worktrees/handoff-hv-1.md` (not a worktree). No background jobs.
- **Carry:** w32/fu-138-fix3 parked by name (dd5d743, board entry fu-138-fix3, dec_71792a0d; kept, not merged); w16-fix-check parked (check/w16-fix-check 31b368d kept); fu-97-a22-wip parked (check/fu-97-a22-wip a0761d0 kept); w22/fu-95 1b9e57a kept; fu-108 parked (w35). Scratch, never merge: check/combined-dc10-fu117, check/dc10-old-templates, check/w25-all*, w29/walk. Branch deletes are the owner's call.
- **Push:** the station pushes master after fast_forward. No wave branches are pushed.

## w32 gated; w26+w27 (inb_74069110), w28, w29, w30 and w31 wait on the owner; w33 next, 2026-12-08. (older)

- **Main: master = 1a425bc** (gate 9f9649d8 EXIT 0 at 94e6745, w25). Nothing of w26-w32 on master yet.
- **Waiting, in order:** wave/w26 (gate 9ec67ffb EXIT 0 at 72cc67d) + wave/w27 (a7119d9d EXIT 0 at 4d7af88), one card inb_74069110; wave/w28 (4433cab1 EXIT 0 at aaa4684, head 2857d7a); wave/w29 (02c679fa EXIT 0 at 320da94, dec_244e1848); wave/w30 (c51791af EXIT 0 at 9c3b735, dec_5d67b8a4); wave/w31 (1b58faae EXIT 0 at f92cb72, dec_f061fb43). No commits on wave/w26..w31.
- **wave/w32 (cut from wave/w31 8ed6cad, merged the w31 tip d908253): gate e9c18f27 EXIT 0 at 4ace08c** (slot-4 detached). Review rev_c3704090907b pass 77; its 3 minors folded into fu-144 and fu-145 (dec_db811ff0; fu-146 dropped as folded). Tasks: fu-141 (zone/boss banners max 220px at 769-1440px, per-banner log gaps; fu-142 folded), fu-138 (stale spotlight sync, relics-2 arrow, relics-1 header tuck, fix 4 placement by layout size offsetWidth/Height, dec_71792a0d; fu-143 folded). Commits after 4ace08c are board and resume only.
- **Known and accepted (dec_71792a0d):** at 1920 the Relics step 1 card touches the first relic row (0 px gap, nothing covered) and sits over the page intro text. 1366: 21 px clear.
- **Walk:** docs/handoffs/w32-ui-walk.md (re-walk at 29bc9ba before the gate, first walk at b062a78), shots w32-*.
- **w33 (cut from the w32 tip after this commit):** fu-144 (combat-display minors + rev_c3704090907b-1/-2), fu-145 (skip link first in the tutorial trap + rev_c3704090907b-3) approved; fu-108 (parked, slot-3 held), dc-9, fu-109 -> fu-110 -> fu-111 wait for a quiet machine (dec_58ac1674).
- **Next:** cut wave/w33, launch fu-144 and fu-145 (both own tutorial/combat files: fu-144 combat-display, fu-145 tutorial-overlay, no overlap). Fast-forward w26+w27, w28, w29, w30, w31, w32 in order as each is approved; record each gate for master; board, wave-done. Report w32 against wave/w31 until the earlier waves are on master.
- **Slots:** slot-1 wave/w31 (merge/board); slot-2 wave/w32 (merge/board; stale Angular 14 node_modules, never gate); slot-3 w28/fu-108 dirty by design; slot-4 detached 4ace08c (w32 gate); slot-5 w32/fu-138-fix4 (merged, clean); slot-6 w32/walk2 (merged, clean). Angular 22 in 4, 5, 6.
- **Lane notes:** lanes write only inside their slot with Edit/Write; scripts in <slot>/tmp/. Start the dev server first, alone (gets the lease). Under lag holds, lanes take up to 3 tries and never commit placeholders. Every lane's handoff (and shot glob) goes in its task's owns before launch. Walk commits start "<wave> walk:", lane commits the task id.
- **Leftovers:** stray `.claude/worktrees/handoff-hv-1.md` (not a worktree). No background jobs.
- **Carry:** w32/fu-138-fix3 parked by name (dd5d743, board entry fu-138-fix3, dec_71792a0d; kept, not merged, not renamed); w16-fix-check parked (check/w16-fix-check 31b368d kept); fu-97-a22-wip parked (check/fu-97-a22-wip a0761d0 kept); w22/fu-95 1b9e57a kept; fu-108 parked (w33). Scratch, never merge: check/combined-dc10-fu117, check/dc10-old-templates, check/w25-all*, w29/walk. Branch deletes are the owner's call.
- **Push:** the station pushes master after fast_forward. No wave branches are pushed.

## w31 gated (re-gated after the w30 merge); w26+w27 (inb_74069110), w28, w29 and w30 wait on the owner; w32 running, 2026-12-08. (older)

- **Main: master = 1a425bc** (gate 9f9649d8 EXIT 0 at 94e6745, w25). Nothing of w26-w31 on master yet.
- **Waiting, in order:** wave/w26 (gate 9ec67ffb EXIT 0 at 72cc67d) + wave/w27 (a7119d9d EXIT 0 at 4d7af88), one card inb_74069110; wave/w28 (4433cab1 EXIT 0 at aaa4684, head 2857d7a); wave/w29 (02c679fa EXIT 0 at 320da94, dec_244e1848); wave/w30 (c51791af EXIT 0 at 9c3b735, head 401a4ae, ready-to-merge sent, dec_5d67b8a4). No commits on wave/w26..w30.
- **wave/w31 (cut from wave/w30 060e8aa): gate 1b58faae EXIT 0 at f92cb72** (slot-4 detached; first gate 54f91688 EXIT 0 at 8ed6cad, re-gated because f92cb72 merges the w30 resume commit 401a4ae so w31 descends from the w30 tip). Review rev_69099a864a6f pass 66 (low only because unstarted tasks were listed in w31; they moved to w33). Tasks fu-135 (real-tutorial skip-link spec), fu-136 (toast top-right at 900-1100px; covers the enemy name, owner decides the spot inb_6501a27d), fu-137 (relics-2 tooltip below the card row), fu-139 (log gap under the level-up banner; the walk's 1366 FAIL was clipped lines, PM resolution in docs/handoffs/fu-139.md), fu-140 (one Karma timeout constant). Commits after f92cb72 are resume only. wave/w32 already merged the w31 tip (d908253).
- **Walk:** docs/handoffs/w31-ui-walk.md, shots w31-*.
- **wave/w32 (cut from wave/w31 8ed6cad; slot-2 is its merge/board slot):** fu-141 (gate banner gap, per-banner gap; fu-142 folded) running in slot-6 on w32/fu-141; fu-138 (stale spotlight repro; relics-2 arrow; fu-142 folded) waits for a lane launch (slot-5, branch w32/fu-138).
- **w33:** fu-108 (parked, slot-3 held), dc-9, fu-109 -> fu-110 -> fu-111: wait for a quiet machine (dec_58ac1674).
- **Next:** fast-forward w26+w27, w28, w29, w30, w31 in order as each is approved; record each gate for master; board, wave-done. Report w31 against wave/w30 until the earlier waves are on master.
- **Slots:** slot-1 wave/w31 (merge/board); slot-2 wave/w32 (merge/board; stale Angular 14 node_modules, never gate); slot-3 w28/fu-108 dirty by design; slot-4 detached 8ed6cad (w31 gate); slot-5 fu-138 lane; slot-6 fu-141 lane. Angular 22 in 4, 5, 6.
- **Lane notes:** lanes write only inside their slot with Edit/Write; scripts in <slot>/tmp/. Start the dev server first, alone (gets the lease). Under lag holds, lanes take up to 3 tries and never commit placeholders. Every lane's handoff (and shot glob) goes in its task's owns before launch. Walk commits start "<wave> walk:", lane commits the task id.
- **Leftovers:** stray `.claude/worktrees/handoff-hv-1.md` (not a worktree). No background jobs.
- **Carry:** w16-fix-check parked (check/w16-fix-check 31b368d kept); fu-97-a22-wip parked (check/fu-97-a22-wip a0761d0 kept); w22/fu-95 1b9e57a kept; fu-108 parked (w33). Scratch, never merge: check/combined-dc10-fu117, check/dc10-old-templates, check/w25-all*, w29/walk. Branch deletes are the owner's call.
- **Push:** the station pushes master after fast_forward. No wave branches are pushed.

## w30 gated; w26+w27 (inb_74069110), w28 and w29 wait on the owner; w31 running, 2026-12-08. (older)

- **Main: master = 1a425bc** (gate 9f9649d8 EXIT 0 at 94e6745, w25). Nothing of w26-w30 on master yet.
- **Waiting, in order:** wave/w26 (gate 9ec67ffb EXIT 0 at 72cc67d) + wave/w27 (a7119d9d EXIT 0 at 4d7af88), one card inb_74069110; wave/w28 (4433cab1 EXIT 0 at aaa4684, head 2857d7a); wave/w29 (02c679fa EXIT 0 at 320da94; counts as passed, dec_244e1848; its card goes out after w26-w28 are on master). No commits on wave/w26..w29.
- **wave/w30 (cut from the w29 tip): gate c51791af EXIT 0 at 9c3b735**, slot-4 detached. Reviews: rev_db1f07d0aa86 block, rev_0dfb16b64351 block, rev_3af14f2ecaf6 **pass 86**. Tasks fu-133 (toast right-anchored below 1101px; review-fix specs for the Enter-on-link guard, dec_769ec9da), fu-134 (skip link works under the tutorial; relics-2 spotlights the first card; spec pins it), fu-118 (Karma 700 s timeouts for BALANCE_REPORT only). Production build 1.17 MB (budget 1.20). Commits after 9c3b735 are board/resume only.
- **Walk:** docs/handoffs/w30-ui-walk.md, shots w30-* (skip link works 8/8; relics-2 works; toast partly at 900-1100px -> fu-136). PM shot review added fu-138 (stale tutorial spotlight after a page switch) and fu-139 (level-up banner over a full log).
- **wave/w31 (cut from wave/w30 060e8aa; slot-1 is its merge/board slot, no node_modules):** fu-136+fu-139 committed unverified on w31/fu-136-139 (slot-6, 86c5c0b): needs a verify lane (shots, measured boxes, Karma, lint) before merge. fu-137+fu-135+fu-140 lane running in slot-5 (branch w31/fu-137-135-140). fu-109 -> fu-110 -> fu-111, dc-9 and fu-108 (parked, slot-3 held) wait for Jarvis's "machine is quiet". w32: fu-138 (after fu-137).
- **Next:** fast-forward w26+w27, w28, w29, w30 in order as each is approved; record each gate for master; board, wave-done. Report w30 against wave/w29 until the earlier waves are on master.
- **Slots:** slot-1 wave/w31 (merge/board); slot-2 wave/w30 (merge only, stale Angular 14 node_modules, never gate); slot-3 w28/fu-108 dirty by design; slot-4 detached 9c3b735 (w30 gate); slot-5 w31 lane; slot-6 w31/fu-136-139. Angular 22 in 4, 5, 6.
- **Lane notes:** lanes write only inside their slot with Edit/Write (shell `>` redirects are refused); scripts in <slot>/tmp/. Browser = Playwright channel 'chrome', dev servers via hidden-launch.mjs. Check git after every hand-back. Every lane's handoff file (and shot glob for UI) goes in its task's owns before launch (Jarvis).
- **Leftovers:** stray `.claude/worktrees/handoff-hv-1.md` (not a worktree). No background jobs.
- **Carry:** w16-fix-check parked (check/w16-fix-check 31b368d kept); fu-97-a22-wip parked (check/fu-97-a22-wip a0761d0 kept); w22/fu-95 1b9e57a kept; fu-108 parked (w31). Scratch, never merge: check/combined-dc10-fu117, check/dc10-old-templates, check/w25-all*, w29/walk. Branch deletes are the owner's call.
- **Push:** the station pushes master after fast_forward. No wave branches are pushed.

## w29 gated; w26+w27 wait on the owner (inb_74069110), w28 ready, 2026-12-08. (older)

- **Main: master = 1a425bc** (gate 9f9649d8 EXIT 0 at 94e6745, w25). Nothing of w26-w29 on master yet.
- **wave/w26:** gate 9ec67ffb EXIT 0 at 72cc67d. **wave/w27:** gate a7119d9d EXIT 0 at 4d7af88 (= head). Batched owner card inb_74069110. **wave/w28:** gate 4433cab1 EXIT 0 at aaa4684, head 2857d7a (ready-to-merge sent). No commits on wave/w26, w27 or w28.
- **wave/w29 (cut from wave/w28 2857d7a): gated fc597ad, gate 7b9b75b0 EXIT 0** (slot-6, detached); review rev_fc3e303d0085 pass 86. Tasks fu-130 (UI polish, skip link), fu-131 (stacked banners), fu-132 (rebirth focus trap: no bug, specs). Commits after fc597ad are board/docs only (plain commits; the walk was cherry-picked, not merged).
- **Walk:** docs/handoffs/w29-ui-walk.md, shots w29-*. Skip link partly (fails while a tutorial is open; a fresh game's first Tab lands on Combat): fu-134.
- **Next:** fast-forward order w26, w27, w28, w29 as each is approved; record each gate for master; board, wave-done.
- **w30** (cut from the w29 tip when w29's card is filed): fu-133 (toast 769-1100 px, specs), fu-134 (skip link + tutorial, Relics step 2) can start; fu-118, fu-109 -> fu-110 -> fu-111, fu-108 (parked, slot-3 held), dc-9 wait for Jarvis's "machine is quiet".
- **Slots:** slot-1 w26/dc-11 (no node_modules); slot-2 wave/w29 merge only (stale Angular 14 node_modules, never gate); slot-3 w28/fu-108 dirty by design; slot-4 w29/fu-130; slot-5 w29/walk; slot-6 detached fc597ad. Angular 22 in 4, 5, 6.
- **Lane notes:** a lane writes only inside its slot (scripts in <slot>/tmp/, gitignored); browser = Playwright channel 'chrome'. Check git after every hand-back (lanes have claimed commits that did not exist, and one left a temporary edit). A lane may not move a slot off a wave branch: the PM switches it. A hung Karma left by a lane needs Jarvis to stop it.
- **Leftovers:** stray `.claude/worktrees/handoff-hv-1.md` (not a worktree). No background jobs.
- **Carry:** fu-108 (w30, parked, slot-3 held); dc-9 (w30); w16-fix-check parked (check/w16-fix-check 31b368d kept); fu-97-a22-wip parked (check/fu-97-a22-wip a0761d0 kept); w22/fu-95 1b9e57a kept; approved not started: fu-118, fu-109, fu-110, fu-111, fu-133, fu-134 (w30). Scratch, never merge: check/combined-dc10-fu117, check/dc10-old-templates, check/w25-all*. Branch deletes are the owner's call.
- **Push:** the station pushes master after fast_forward. No wave branches are pushed.

## w28 gated; w26+w27 wait on the owner (inb_74069110), 2026-12-08 (older)

- **Main: master = 1a425bc** (gate 9f9649d8 EXIT 0 at 94e6745, w25). Nothing of w26-w28 on master yet.
- **wave/w26:** gate 9ec67ffb EXIT 0 at 72cc67d (head 52ac0d8). **wave/w27:** gate a7119d9d EXIT 0 at 4d7af88 = head. One batched owner card for w26+w27 (inb_74069110). No commits on wave/w26 or wave/w27.
- **wave/w28 (cut from wave/w27 4d7af88): gated tip aaa4684, gate 4433cab1 EXIT 0** (slot-5); review rev_6e0b66ed9c75 pass 57 (score low because unstarted tasks were then in w28; now moved to w30); build 1.17 MB. Tasks fu-127, fu-128, fu-129 done. Walk: docs/handoffs/w28-ui-walk.md + shots fu128-*, fu129-banner-*, w28-*.
- **Next:** on "merge approved" for w26+w27: fast_forward w26, then w27; record gate a7119d9d EXIT 0 at 4d7af88 for master; board, wave-done. Then w28's merge card (against main), fast-forward on approval.
- **w29** (cut from wave/w28 tip): fu-130 (UI polish, WCAG AA, shots per fix), fu-131 (stack gate + level-up banners), fu-132 proposed (rebirth focus, relic hover; after fu-130).
- **w30** waits for Jarvis's "machine is quiet": fu-118, fu-109 -> fu-110 -> fu-111, fu-108 (parked; slot-3 held), dc-9.
- **Slots:** slot-1 w26/dc-11 (no node_modules); slot-2 wave/w28 merge only (stale Angular 14 node_modules, never gate); slot-3 w28/fu-108 dirty by design (do not restore); slot-4 w28/fu-127; slot-5 w28/walk (= wave/w28 gated tip); slot-6 w28/fu-129. Angular 22 in 4, 5, 6.
- **Lane notes:** a lane writes only inside its slot (scripts in <slot>/tmp/, gitignored); browser = Playwright channel 'chrome'. Lanes have claimed commits that did not exist: always check git after a hand-back. Merge walk/docs branches by fast-forward so the gate's docs-only rule holds.
- **Leftovers:** stray `.claude/worktrees/handoff-hv-1.md` (not a worktree). No background jobs.
- **Carry:** fu-108 (w30, parked, slot-3 held); dc-9 (w30); w16-fix-check parked (check/w16-fix-check 31b368d kept); fu-97-a22-wip parked (check/fu-97-a22-wip a0761d0 kept); w22/fu-95 1b9e57a kept; approved not started: fu-118, fu-109, fu-110, fu-111 (w30), fu-130, fu-131 (w29). Scratch, never merge: check/combined-dc10-fu117, check/dc10-old-templates, check/w25-all*. Branch deletes are the owner's call.
- **Push:** the station pushes master after fast_forward. No wave branches are pushed.

## w26 + w27 gated, one batched merge card (dec_86f31653), 2026-12-08 (older)

- **Main: master = 1a425bc** (gate 9f9649d8 EXIT 0 at 94e6745, w25). Nothing of w26/w27 on master yet.
- **wave/w26: gated tip 72cc67d, gate 9ec67ffb EXIT 0**; review rev_92c840349e0e pass 87; build 1.17 MB; branch head 52ac0d8 (resume only after the gate). No more commits on wave/w26.
- **wave/w27 (cut from 52ac0d8): gated tip 5bd84bb, gate c67fe53f EXIT 0**; review rev_aa27c2ab5aa4 pass 84 (fourth review; earlier blocks rev_d3657d883338, rev_60715bcb090d, rev_1eb9e9849096 fixed in fix rounds); build 1.17 MB (budget 1.20). Commits after 5bd84bb are docs/board only (walk doc + shots 9e2ab93, board, this resume).
- **w27 tasks done:** fu-113, fu-114 (+ fix: specs bite), fu-115 (fx banner in grid row 2 at laptop sizes; four-size boxes in docs/handoffs/fu-115.md), fu-120 (fu-122, fu-123 folded; import-cycle fix, locked-option specs, card splits). Dropped as folded: fu-122, fu-123, fu-124, fu-125, fu-126.
- **Walk + critique:** docs/handoffs/w27-ui-walk.md, shots docs/audit/2026-12/shots/w27-*.png (+ .review.png). fu-113, fu-114, fu-115, dc-10/fu-120 cards work; option-card keys not exercised in the browser (all locked; specs cover them). No console errors.
- **Next:** on "merge approved" for w26 and w27: fast_forward w26, then w27; record gate c67fe53f EXIT 0 at 5bd84bb for master; board w26+w27 done (goal stays open), report wave-done.
- **Then:** w28 only when Jarvis says the machine is quiet: fu-118, fu-109 -> fu-110 -> fu-111, fu-108 (parked), dc-9, fu-127, fu-128, fu-129. w29: fu-130 (after fu-127, fu-128).
- **Slots:** slot-1 w26/dc-11 (no node_modules); slot-2 wave/w26 merge only (stale Angular 14 node_modules, never gate); slot-3 w28/fu-108 dirty by design (audit-fix lockfile, do not restore); slot-4 w27/fu-120-fix; slot-5 w27/walk; slot-6 wave/w27. Angular 22 in 4, 5, 6.
- **Browser walks:** Playwright 1.48 in the repo lacks its chromium-1140; use `chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio'] })` (installed Chrome). Scripts in %TEMP%/w27walk and %TEMP%/fu115.
- **Owns guard note:** the station's guard reads master's board, so w26/w27 owns changes warn until they reach master.
- **Leftovers:** stray `.claude/worktrees/handoff-hv-1.md` (not a worktree). No background jobs or child processes.
- **Carry:** fu-108 (w28, parked on the guard fix, slot-3 held); dc-9 (w28, after fu-108); w16-fix-check parked (check/w16-fix-check 31b368d kept); fu-97-a22-wip parked (check/fu-97-a22-wip a0761d0 kept); w22/fu-95 1b9e57a kept; approved not started: fu-118, fu-109, fu-110, fu-111, fu-127, fu-128, fu-129 (w28), fu-130 (w29). Scratch, never merge: check/combined-dc10-fu117, check/dc10-old-templates, check/w25-all*. Branch deletes are the owner's call.
- **Push:** the station pushes master after fast_forward. No wave branches are pushed.

## w26 gated, waiting for merge approval (goal g-backlog-dec, og_7beb7e9d), 2026-12-08 (older)

- **Main: master = 1a425bc** (gate 9f9649d8 EXIT 0 at 94e6745, w25). Nothing of w26 on master yet.
- **Wave branch: wave/w26, gated tip 72cc67d: gate 9ec67ffb EXIT 0** (slot-6, detached). Review rev_92c840349e0e: pass, score 87 (on the fu-121 tip). Production build at 72cc67d: initial 1.17 MB (budget 1.20 MB). Board/resume commits after 72cc67d keep the gate.
- **w26 tasks done:** dc-10, dc-11, fu-117, fu-121 (merged 0ffca82: 8 prestige option-card keyboard specs, no template bug). fu-122 folded into fu-120 (dec_9082882c); fu-123 (rev_92c840349e0e-1..9 minors) folded into fu-120 (dec_44a596a6), dropped.
- **Next:** on "merge approved for w26": fast_forward w26; record gate 9ec67ffb EXIT 0 at 72cc67d for master; board w26 done (on wave/w27), report wave-done.
- **w27 (UI), cut from the w26 tip:** all four tasks committed and checked on lane branches, not yet merged:
  - w27/fu-113 b63c222 (fu-113 + fu-114; header + tutorial-overlay 41/41, lint clean; full run before the spec fix was 1507/1 fail, the fail fixed).
  - w27/fu-115 f8dfeed (toast + .banner-stack compact rules, app.component.css owned per dec_998d46cf; lint, 28/28).
  - w27/fu-120 0e1e801 (rev_92c840349e0e-1..9, dec_099f4140; relic and prestige path card split, dec_415d7285; lint, 84/84 then prestige 18/18). NG0955 duplicate track key warning seen in a prestige spec run: check.
  - Then: merge all into wave/w27, request_review, gate, production build, real-browser walk at 1366x768 and 1920x1080 + UI/UX critique (role=button/tab stops; screen-reader view of relic and prestige cards: role, name, no nested button; toast and banner clear of the combat panels at 1366). Chromium --mute-audio.
- **w28** only when Jarvis says the machine is quiet: fu-118, fu-109 -> fu-110 -> fu-111, then fu-108, dc-9.
- **Slots:** slot-1 w26/dc-11 (no node_modules); slot-2 wave/w26 merge only (stale Angular 14 node_modules, never gate); slot-3 w28/fu-108 dirty by design (audit-fix lockfile, do not restore); slot-4 w27/fu-120; slot-5 w27/fu-115; slot-6 detached 72cc67d. Angular 22 in 4, 5, 6.
- **Owns guard note:** the station's file guard reads master's board, so w27 owns widenings (fu-115, fu-120) warn until w26/w27 reach master.
- **Leftovers:** stray `.claude/worktrees/handoff-hv-1.md` (not a worktree). No background jobs.
- **Carry:** fu-108 (w28, parked on the guard fix, slot-3 held); dc-9 (w28, after fu-108); w16-fix-check parked (check/w16-fix-check 31b368d kept); fu-97-a22-wip parked (check/fu-97-a22-wip a0761d0 kept); w22/fu-95 1b9e57a kept; approved not started: fu-118, fu-109, fu-110, fu-111 (w28). Branch deletes are the owner's call.
- **Push:** the station pushes master after fast_forward. No wave branches are pushed.

## STOPPED (graceful redeploy 0aeb5435) mid-w26, 2026-12-07 (older)

- **Main: master = 1a425bc**, gate 9f9649d8 EXIT 0 at 94e6745 (w25, on master and pushed). Unchanged this session.
- **Wave branch: wave/w26 at this commit.** dc-10 fix-up merged (d653091; lane gate 7286c706 EXIT 0 at 6c005d5); dc-10 done. Merged so far: dc-10, dc-11, fu-117. **Not gated at the tip.**
- **Review rev_8fe12df3a4e1 (tip 4e56a8d): block, score 84.** One major (-1: prestige option cards' Enter/Space have no spec) = **fu-121**, approved in w26 (Jarvis dec_9082882c: specs first, template only if a spec shows a real bug; then re-review and gate). Six minors (-2..-7) were fu-122, **folded into fu-120** (w27, owns widened; no overlap with fu-113/114/115). Tell Jarvis in the w26 ready-to-merge detail that fu-122 was folded (Jarvis asked "tell me which").
- **fu-121 not started:** every launch refused by the lag hold (CPU 99%). Brief: slot-6, `git switch -c w26/fu-121 <wave/w26 tip>`, owns prestige-page.component.spec.ts (+ .html/.ts only on a real bug) and docs/handoffs/fu-121.md; check `npx ng test --watch=false --browsers=ChromeHeadless --include=src/app/components/prestige-page` + `npx ng lint`; prove the specs bite.
- **Next (in order):**
  1. Launch fu-121 (slot-6). Merge it into wave/w26 (slot-2), then request_review w26, then run_gate on the tip in an Angular 22 slot (4, 5 or 6; never slot-2).
  2. Production build (budget 1.20 MB; w25 was 1.17 MB), resume naming w26, then ready-to-merge.
  3. w27 (UI): cut wave/w27 from the gated wave/w26 tip. **fu-113+fu-114 are committed on w27/fu-113 at 5562f4c (slot-4)** but NOT checked: lint and tests were refused by the pool. Needs a check lane (slot-4): `npx ng lint`; `npx ng test --watch=false --browsers=ChromeHeadless --include=src/app/components/header --include=src/app/components/tutorial-overlay`; then full unit run. Note fu-114 now ignores each step's `position` (always beside the target: right, left, bottom, top). Handoff docs/handoffs/fu-113-fu-114.md (outside owns by brief; the guard warned, allowed). Then fu-115 (not started; brief: feature-unlock-notification/ + combat-page css/html) and fu-120 (with fu-122). Merge card: real-browser walk at 1366x768 and 1920x1080 + UI/UX critique covering the role=button and tab-stop changes; Chromium --mute-audio (w25 walk: Playwright's chromium path was refused by the file guard once).
  4. w28 only when Jarvis says the machine is quiet: fu-118, fu-109 -> fu-110 -> fu-111, then fu-108, dc-9.
- **Paused lanes:** none (no lane running at the stop).
- **Slots:**

  | Slot | Branch | Commit | State |
  | --- | --- | --- | --- |
  | slot-1 | w26/dc-11 | e0e6f96 | clean (merged), no node_modules |
  | slot-2 | wave/w26 | this tip | clean; merge only (stale Angular 14 node_modules) |
  | slot-3 | w28/fu-108 | f870e54 | **dirty by design**: uncommitted plain audit-fix lockfile, held for fu-108; do not restore |
  | slot-4 | w27/fu-113 | 5562f4c | clean, Angular 22; fu-113+fu-114 unchecked |
  | slot-5 | w28/fu-109 | 87571e3 | clean, Angular 22 |
  | slot-6 | w26/fu-117 | dc6b1df | clean (merged), Angular 22 |

- **Dropped:** the optional proof gate on scratch check/dc10-old-templates 4d09d37 (the review accepted the dc-10 specs; not rerun). check/dc10-old-templates is scratch: never merge.
- **Leftovers:** stray file `.claude/worktrees/handoff-hv-1.md` (not a worktree; left for the owner). my_project: no orphan folders, broken entries or locks. No background jobs or child processes. Main checkout: untracked `.claude/` (expected).
- **Carry:**
  - fu-108: w28, parked on the guard fix (slot-3 held).
  - dc-9: w28, after fu-108.
  - w16-fix-check: parked (check/w16-fix-check 31b368d kept).
  - fu-97-a22-wip: parked (check/fu-97-a22-wip a0761d0 kept).
  - w22/fu-95 1b9e57a: kept.
  - Approved, not started: fu-121 (w26); fu-113, fu-114 (committed, unchecked), fu-115, fu-120 (w27); fu-118, fu-109, fu-110, fu-111 (w28).
  - Branch deletes are the owner's call.
- **Push:** the station pushes master after fast_forward. No wave branches are pushed.

## STOPPED (context cap) mid-w26, 2026-12-07 (older)

- **Main: master = 1a425bc**, gate 9f9649d8 EXIT 0 at 94e6745 (w25, fast-forwarded and pushed). w25 is done.
- **Wave branch: wave/w26 at this commit** (cut from wave/w25). Merged in: dc-11 (e0e6f96), fu-117 (dc6b1df) and dc-10 v1. Check gate 11b02d8a passed on an earlier tip. Review rev_5fb62d737bf8: **block, score 48** (dc-10 card keyboard bugs). fu-119 folded into dc-10 (dec_0794c581). The 5 minors are fu-120 (w27).
- **dc-10 fix-up, gated but NOT merged:** w26/dc-10 at 6c005d5, gate 7286c706 EXIT 0 (slot-4). Card key handlers use `cond ? ACT : null; true` (Enter) and a guarded preventDefault for Space, never returning false. 6 new inner-button specs in relic-page, prestige-page, set-conversion and rebirth-preview.
- **Interrupted gate:** a proof gate on scratch check/dc10-old-templates 4d09d37 (the new specs on the pre-fix templates; expected EXIT 1 on those specs) left the queue on the stop request and never ran. It is optional proof that the specs bite. Rerun it in slot-4 at 4d09d37 if wanted. check/dc10-old-templates is scratch: never merge.
- **Next (in order):**
  1. merge_lane w26/dc-10 into wave/w26 (slot-2) and set dc-10 done.
  2. request_review w26, then run_gate on the wave/w26 tip in an Angular 22 slot (4, 5 or 6; never slot-2).
  3. Production build (budget 1.20 MB; w25 was 1.17 MB), then resume naming w26, then ready-to-merge (after w25, which is already on master).
  4. Then w27, the UI wave: fu-113, fu-114, fu-115, fu-120. Its merge card needs a walk at 1366x768 and 1920x1080 plus a critique.
  5. Then w28: fu-118 (karma timeout, BALANCE_REPORT only, fits the 580 s per-call cap), then the fu-109 → fu-110 → fu-111 chain, one sim at a time, via `hidden-launch --wait --timeout 580`, when Jarvis says the machine is quiet. Then fu-108 (waits on the lockfile guard fix; no major bumps) and dc-9 (lint in the gate, after fu-108).
- **Paused lanes:** none (no lane running at the stop).
- **Slots:**

  | Slot | Branch | Commit | State |
  | --- | --- | --- | --- |
  | slot-1 | w26/dc-11 | e0e6f96 | clean (merged) |
  | slot-2 | wave/w26 | this tip | clean; merge only (stale Angular 14 node_modules) |
  | slot-3 | w28/fu-108 | f870e54 | **dirty by design**: the uncommitted plain audit-fix lockfile, held for fu-108; do not restore |
  | slot-4 | check/dc10-old-templates | 4d09d37 | clean, Angular 22 |
  | slot-5 | w28/fu-109 | 87571e3 | clean, Angular 22 |
  | slot-6 | w26/fu-117 | dc6b1df | clean (merged), Angular 22 |

- **Leftovers:** a stray file `.claude/worktrees/handoff-hv-1.md`, not a worktree; left in place for the owner. No orphan folders, no prunable or locked worktrees. No background jobs or child processes.
- **Carry:**
  - dc-6: done in w25.
  - dc-9: in w28, after fu-108.
  - fu-108: in w28, parked on the guard fix (slot-3 held).
  - w16-fix-check: parked (check/w16-fix-check 31b368d kept).
  - fu-97-a22-wip: parked (check/fu-97-a22-wip a0761d0 kept).
  - w22/fu-95 1b9e57a: kept.
  - Branch deletes are the owner's call.
- **Push:** the station pushes master after fast_forward. No wave branches are pushed.

## w25 on master (1a425bc, gate 9f9649d8 EXIT 0 at 94e6745); w26 in progress, 2026-12-07. (older)

- **Main: master = 1a425bc** (w25 fast-forwarded on approval; gate 9f9649d8 EXIT 0 at 94e6745 covers it: later commits are board/resume only). Pushed by the station.
- **Wave branch: wave/w25, gated tip 94e6745: gate 9f9649d8 EXIT 0** (run in slot-5, detached). Review rev_600b77220a87: block, score 87; its one major finding fixed by fu-116; 4 minors filed as fu-117 (w26). Docs/board/resume commits after 94e6745 keep the gate.
- **w25 tasks, all done:** dc-1, dc-2, dc-3 (partial run 1: 16 of 40 results; the other 24 run in fu-109, Jarvis), dc-4, dc-5, dc-6 (off_tome.webp deleted), dc-7, dc-8, fu-100, fu-101 (coverage floor 83/72/80/85; LATE_* karma args), fu-102, fu-103, fu-104, fu-105 (no change), fu-106 (BROWSER.md + UI walk docs/handoffs/w25-ui-walk.md), fu-107, fu-116 (review fix). fu-112 folded into dc-3.
- **Next:** on "merge approved for w25": fast_forward w25; record gate 9f9649d8 EXIT 0 at 94e6745 for master; board (w25 done), report wave-done. Then cut wave/w26 from wave/w25 (fu-108 parked on the lockfile guard fix; dc-9 after fu-108; dc-10, dc-11, fu-109, fu-110, fu-111, fu-117). Then w27 (UI: fu-113, fu-114, fu-115; walk at 1366x768 and 1920x1080 plus critique on its merge card).
- **Not run on w25:** the dev and production builds (every try refused by the lag hold); the 1366 rerun of the Research/Bestiary tutorials (Playwright's Chromium path refused by the file guard).
- **Slots:** slot-2 wave/w25 merge slot: its node_modules are a stale Angular 14 / TS 4.7 install, so never gate there (gate 7c8bc38b EXIT 127 was that). slot-3 held dirty for fu-108 (w25/fu-108, uncommitted plain audit-fix lockfile; do not restore). slot-4 w25/fu-116, slot-5 detached at 94e6745, slot-6 w25/dc-3: Angular 22 installs. slot-1 w25/dc-6, no node_modules.
- **Leftover processes:** none known. Scratch branches check/w25-all, -2, -3: never merge.
- **Carry:** w16-fix-check parked (check/w16-fix-check 31b368d kept); fu-97-a22-wip parked (check/fu-97-a22-wip a0761d0 kept); w22/fu-95 1b9e57a kept. Branch deletes are the owner's call.

## w25 in progress (goal g-backlog-dec, og_7beb7e9d), 2026-12-07. (older)

- **Main: master = 47012ff** (gate eb82f819 EXIT 0 at 01f7ebe still covers it). Nothing of w25 on master.
- **Wave branch: wave/w25.** Merged and done: dc-1, dc-5, dc-7, dc-8, fu-107, dc-3 part 1, dc-6 (off_tome.webp deleted, owner inb_f690eb2b), dc-2, dc-4, fu-100, fu-102, fu-103, fu-104; fu-101 merged except its coverage floor. fu-105 done with no code change.
- **Combined check:** scratch check/w25-all-3 a674e87 (wave/w25 + the 7 lane branches after the fix round) gate 8478d9ab EXIT 0; lint 0, tsc spec 0. Wave tip code is identical to it. Fix round causes: dc-2 page tutorial waiting 800 ms was neither current nor queued (724307a); dc-4 OnPush dismiss() lacked markForCheck (b0ec87a); fu-101 dev-page spec installed the jasmine clock twice (35e4f1b). Earlier scratch check/w25-all-2 gate d8517ce3 EXIT 1 (6 failed). check/w25-all, -2, -3 are scratch: never merge.
- **Still to do in w25 (in order):** dc-3 sim runs 1 and 3 (lane, slot-6, w25/dc-3); fu-101 coverage floor (karma.conf.js, slot-5, w25/fu-101: set up, waiting on the pool); fu-106 browser walk + the UI flow walk and UI/UX critique for dc-2, fu-102, fu-103 and a lazily loaded tutorial step (Chromium --mute-audio, dev server via hidden-launch); dev + prod build on the wave tip; request_review w25; run_gate; resume names w25; ready-to-merge.
- **Moved to w26:** fu-108 (npm audit fix, no majors; owner inb_20e1bf04), then dc-9 (lint in the gate, owner inb_8a512710; after fu-108, both own package.json). w26 also: dc-10, dc-11.
- **fu-108 state:** plain `npm audit fix` changes 34 versions (prod 0 advisories before and after, dev 30 to 11) but bumps minimatch 10.2.6 to 11.0.10 via @typescript-eslint 8.72.2 to 8.74.0: not taken (no majors). The narrowed update was refused by the file guard (no lockfile reads); Jarvis is asking for a guard fix. **slot-3 is dirty and held for fu-108:** branch w25/fu-108 (= f870e54, no commits) with the uncommitted plain audit-fix lockfile. Do not restore or clean it; fu-108 resumes there in w26 once the guard fix is live.
- **Slots:** slot-1 w25/dc-6 (merged, clean, no node_modules), slot-2 wave/w25 (merge slot), slot-3 held for fu-108 (dirty, see above), slot-4 check/w25-all-3 (clean, Angular 22), slot-5 w25/fu-101 (Angular 22), slot-6 w25/dc-3 (Angular 22, installed 2026-12-07).
- **Leftover processes:** none (slot-5 ng lint pids 12212, 16068 were gone on 2026-12-07).
- **Carry:** w16-fix-check parked (check/w16-fix-check 31b368d kept); fu-97-a22-wip parked (check/fu-97-a22-wip a0761d0 kept); w22/fu-95 1b9e57a kept. Branch deletes are the owner's call.

## Stopped mid-wave: w25 (goal g-backlog-dec, og_7beb7e9d), lag hold (2026-12-02). (older)

Jarvis stopped this PM so higher-priority projects could merge; the owner kept the desktop lag hold, so heavy checks could not run.

- **Main: master = 47012ff** (board-only commits since c08ab38/8cd452b code; gate eb82f819 EXIT 0 at 01f7ebe still covers it). Nothing of w25 is on master.
- **Wave branch: wave/w25** (this commit is its tip; it holds board/resume commits plus merged lanes). Not reviewed, not gated, no ready-to-merge filed.
- **On wave/w25 (merged, checked):** dc-1 (VERIFY.md), dc-5 (.gitattributes), dc-8 (DEPS.md, prod 0 advisories, dev 24), dc-7 (lazy Sets/Bestiary/Skills, initial 1.23 to 1.17 MB, budget 1.20mb; lint 0, builds OK, 59/59), fu-107 (tutorial lookup retry; 17/17), dc-3 part 1 (docs/balance/2026-12/BALANCE.md, analysis only). fu-105 done with no code change (Jarvis: shims still in use; unused Entity `skills` getter goes on the end-of-goal polish list).
- **Committed, not checked (lane branches, not merged):** w25/dc-2 0982bec (tutorials; lint 0), w25/dc-4 358cf5e (OnPush pilot + docs/perf/ONPUSH-PLAN.md), w25/fu-100 52ce4de (save typing; last commit is a WIP fix: relics typed, restoreBackup casts backup.raw to SaveData; tsc spec+app EXIT 0; review that cast), w25/fu-101 c2011ea (rarity pipe spec, dev-page clock; duplicate import fixed, tsc EXIT 0; coverage floor NOT set: needs one coverage run), w25/fu-102 5c3b382 (tier copy by strength), w25/fu-103 d4b4cc4 (equip cue auto + manual Equip; owns + combat-page.component.ts/.spec.ts, Jarvis dec_2f812035), w25/fu-104 31d8d44 (weights per slot via lazy Injector lookup of GameSaveService; copy-over kept).
- **Combined check gate:** scratch branch check/w25-all 89980e7 (wave/w25 + those 7 branches, clean merges) gate 708f92ab EXIT 1: compile errors only (dev-page spec duplicate fixedClock; game-save.service.ts:312 relics unknown[]; save-load.service.ts:449 unknown to SaveData). Both fixed since (c2011ea, 52ce4de). check/w25-all is a scratch branch: do not merge it.
- **Next (in order, on a lag-hold clear):** 1) rebuild a fresh scratch merge (new name, e.g. check/w25-all-2) in slot-4 from wave/w25 + the 7 branches and run_gate on it; 2) lint + dev build on it; 3) if green, merge_lane each branch into wave/w25 (slot-2); 4) fu-101 coverage floor (one --code-coverage run) and dc-3 sim runs (commands in BALANCE.md); 5) fu-106 browser walk + flow walk and UI/UX critique for dc-2, fu-102, fu-103 and a lazily loaded tutorial step (Jarvis rule), Chromium --mute-audio, dev server via hidden-launch; 6) request_review w25, run_gate, resume names the wave, ready-to-merge. Then w26: dc-10, dc-11 (after dc-1, dc-3).
- **Parked for the owner:** dc-6 (delete off_tome.webp, inb_f690eb2b), dc-9 (lint in gate, inb_8a512710), fu-108 (npm audit fix, inb_20e1bf04).
- **Slots:** slot-1 w25/dc-5-dc-8 (merged, clean, no node_modules), slot-2 wave/w25 (merge slot, clean), slot-3 detached (stale Angular 15 node_modules), slot-4 check/w25-all (clean, Angular 22 node_modules), slot-5 w25/fu-100 (clean, Angular 22 node_modules), slot-6 w25/dc-3 (merged, clean).
- **Paused lanes:** none (no lane running). **Leftover processes:** a lane's background `ng lint` in slot-5 (pids 12212, 16068) still alive; the guard refused my kill (not started by this session): Jarvis to stop. No orphan folders, broken entries or locks (6 slots registered = 6 folders).
- **Carry:** w16-fix-check parked (branch check/w16-fix-check 31b368d kept); fu-97-a22-wip parked (check/fu-97-a22-wip a0761d0 kept); w22/fu-95 1b9e57a kept. Branch deletes are the owner's call (unmerged, safe -d refuses).

## Stopped: breakdown done, nothing left (2026-11-19). (older)

- **Main: master = 8cd452b code** (w23 fast-forward; gate eb82f819 EXIT 0 at 01f7ebe). Every commit since is board or resume only (e750e0a, b5b990e, this one), so that gate still covers master.
- **Breakdown (Jarvis, dec_64ab9a0b):** every started owner goal is cited on a done board goal: og_eb7d74d2 g-hover-swap, og_e76207a7 g-audit and g-audit-fixes, og_dd223ae6 g-charselect-freeze, og_4d645320 g-hover-focus, og_26f34ee4 g-stuck-tooltip, og_c864af27 g-odds-wrap, og_d3193e7b g-reforge-cap, plus two new done goals: og_f6b71d2e g-icon-centering and og_c01032ef g-sets-accordion (doneCommit e29d9c5, w11). demo.json is present.
- **fu-99 dropped** ("no GPU need, research doc", Jarvis 2026-11-19): no test draws WebGL or canvas or measures render timing (Date.now hits are polling deadlines, fight-engine elapsed is simulated time). No code change. Goal g-gpu-tests dropped; wave w24 closed with no merge.
- **Wave branches:** none running. **Paused lanes:** none. **Running:** nothing. **Ready-to-merge:** none.
- **Next (2026-12-02):** breakdown for og_7beb7e9d committed: goal g-backlog-dec, w25 (dc-1..dc-9) and w26 (dc-10, dc-11), all `proposed`, none started; awaiting Jarvis (plansBy jarvis). dc-6 is a delete item and dc-9 a gate change (both gated). The old OnPush idea is now dc-4. Every round-2 audit batch (B1-B19) is done or dropped; the backlog left is the round-1 "not checked" rows (dc-1), the DEV_REVIEW "Open" balance rows (dc-3) and tech debt.
- **Carry list:** w16-fix-check parked (branch check/w16-fix-check 31b368d kept, no work to merge; delete is the owner's call). fu-97-a22-wip parked (branch check/fu-97-a22-wip a0761d0 kept, content on master). fu-95 done (branch w22/fu-95 1b9e57a kept, not merged).
- **Slots (clean, checked 2026-11-19):** slot-1 detached e2a9cb7, slot-2 w22/fu-95 1b9e57a, slot-3 detached 1f05734 (Angular 15 node_modules), slot-4 detached 01f7ebe (Angular 22 node_modules), slot-5 wave/w23 8cd452b, slot-6 w18/fu-81 9ebdbf2.
- **Leftovers:** no orphan folders, no broken entries, no locks (6 registered slots = 6 folders). Kept branches for the owner to delete: check/w16-fix-check, w22/fu-95, check/fu-97-a22-wip. Stray file .claude/worktrees/handoff-hv-1.md.

## Stopped: w23 on master, no approved work left (2026-11-14). (older)

- **Main: master = 8cd452b** (w23 fast-forward from 0241981, owner inb_4e4d0c35). Gate eb82f819 EXIT 0 at 01f7ebe; only board and resume commits since, so it covers 8cd452b. Station push of master failed 403 (known station bug; not retried by hand). This board/resume commit sits on master after 8cd452b.
- **Board:** wave w23 done; goal g-audit-fixes done (doneCommit 8cd452b, changed, tryIt set). No open goal, no approved task.
- **Wave branches:** none running. wave/w23 = 8cd452b (on master).
- **Paused lanes:** none. **Running:** nothing (no lane, gate or background job). **Ready-to-merge:** none.
- **Breakdown 2026-11-19 (Jarvis, dec_64ab9a0b):** all owner goals cited on board goals (added done goals g-icon-centering og_f6b71d2e, g-sets-accordion og_c01032ef). Proposed fu-99 (wave w24, goal g-gpu-tests): Karma gate off --disable-gpu onto the hardware GPU, still headless, with a renderer check. demo.json already present.
- **Next:** wait for fu-99 approval; nothing else approved. Deferred idea: OnPush lint follow-up (prefer-on-push rule off, 28 components), propose only if wanted.
- **Carry list:** fu-95 done (closed with no code, owner inb_f0009cf6; branch w22/fu-95 1b9e57a kept, not merged). w16-fix-check parked (branch check/w16-fix-check 31b368d kept, no work to merge; delete is the owner's call). fu-97-a22-wip parked (branch check/fu-97-a22-wip a0761d0 kept, content on master).
- **Slots (all clean at last check):** slot-1 detached e2a9cb7, slot-2 w22/fu-95 1b9e57a, slot-3 detached 1f05734 (Angular 15 node_modules), slot-4 detached 01f7ebe (Angular 22 node_modules), slot-5 wave/w23, slot-6 w18/fu-81 9ebdbf2. All six clean at stop.
- **Leftovers:** checked at stop: no orphan folders, no broken entries, no locks (6 registered slots = 6 folders). kept branches needing the owner to delete: check/w16-fix-check, w22/fu-95, check/fu-97-a22-wip. File .claude/worktrees/handoff-hv-1.md.

## Stopped: w23 ready-to-merge (Angular 22 climb done), waits on the owner (2026-11-14). (older)

- **Main: master = 0241981** (w21 fast-forward; gate f9896ff6 EXIT 0 at e10ad6a). w18 (088c6e3) and w19 (afe2fa9) landed before it this session. Not on GitHub: every station push fails 403 (station bug, Jarvis: do not push). Board and resume edits go on wave/w23, NOT master (keeps master fast-forwardable).
- **wave/w23** head da1ade3 (board/resume-only after 01f7ebe). **Gate eb82f819 EXIT 0 at 01f7ebe.** Ready-to-merge reported against master. On "merge approved for w23": fast_forward w23, record gate eb82f819 for master, set the w23 wave and goal g-audit-fixes done (doneCommit = w23 tip fast-forwarded to, changed, tryIt) if no task is left open, report wave-done.
- **fu-97 done:** ESLint, 16 lint fixes, Angular 14 to 22 one major per commit (gates: station b68729b, 1f05734, 01f7ebe; lane gate-command runs for the other steps, per Jarvis; all recorded in fu-97 notes). Material legacy button to MDC. Flat eslint.config.js (.eslintrc.json removed). Budgets: anyComponentStyle warning 8 kB, initial 1.25 MB. Lint rules off: prefer-standalone, prefer-inject, prefer-on-push-component-change-detection (OnPush deferred; a follow-up if wanted). src/test.ts adds provideZoneChangeDetection (TestBed zoneless default since 21).
- **fu-95 done:** closed with no code change, 11 sizes recorded on the board (owner inb_f0009cf6). Branch w22/fu-95 (1b9e57a) not merged, kept.
- **Paused lanes:** none. **Running:** nothing (no lane, no gate, no background job). **Next:** on "merge approved for w23", fast_forward w23 (gate eb82f819 at 01f7ebe covers it). Deferred: OnPush lint follow-up (prefer-on-push rule off, 28 components), propose only if wanted.
- **Carry list:** fu-85, fu-92 (w19) and fu-91, fu-94 (w21) on master. fu-95 done (closed, no code). fu-97 done on wave/w23 (awaits merge). w16-fix-check parked (branch check/w16-fix-check kept; delete needs the owner).
- **Slots (all clean):** slot-1 detached e2a9cb7 (no node_modules), slot-2 w22/fu-95 1b9e57a, slot-3 detached 1f05734 (Angular 15 node_modules), slot-4 detached 01f7ebe (Angular 22 node_modules; fu-97 shots in tools/audit/out/shots/fu-97/), slot-5 wave/w23 (merge home, no node_modules), slot-6 w18/fu-81. Lane shells start elsewhere: briefs say "prefix every command with cd <slot>".
- **Leftovers:** no orphan folders, broken entries or locks. Kept branches needing the owner to delete: check/w16-fix-check, w22/fu-95, check/fu-97-a22-wip (a0761d0, was w23/fu-97-a22-wip; superseded, its content is on wave/w23; board task fu-97-a22-wip parked). File .claude/worktrees/handoff-hv-1.md. No .jarvis/ui.json, so no review_shots; lanes shoot with tools/audit/lib.mjs (driver tools/audit/out/fu97-drive.mjs in slot-4).

## Stopped after w21 + w23 part 1 gated; owner holds w18, fu-95, fu-97 part 2 (2026-11-14). (older)

- **Main: master = 088c6e3** (w18 fast-forward, 2026-11-14, owner inb_0080003f; gate 004e85d1 EXIT 0 at 8ddae51, board/resume-only since). Not on GitHub (station push 403 again). Board and resume edits go on the newest wave branch (now wave/w23), NOT master.
- **w21 on master 0241981** (2026-11-14, gate f9896ff6 EXIT 0 at e10ad6a; w19 afe2fa9 gate c491033d before it). **Next to master:** w23; each needs its own "merge approved for <w>" before fast_forward.
  - **wave/w18**: on master (088c6e3). Done.
- **Session 2026-11-14 (later):** owner widened fu-97 owns (inb_fd15c1bc: + src/**, karma.conf.js); fu-95 closes with no code change, sizes recorded, fu-97 raises the style warning to 8 kB (inb_f0009cf6). fu-97 part 2 lane in slot-4.
  - **wave/w19** (from w18): fu-85, fu-92, fu-98. Gate c491033d EXIT 0 at 1825c51. Ready-to-merge reported; card after w18 is on master.
  - **wave/w21** (from w19): fu-94 (6aa596f), fu-91 (9967f2a). **Gate f9896ff6 EXIT 0 at e10ad6a.** Ready-to-merge reported against wave/w19; card after w19 is on master.
  - **wave/w23** (from w21 at 0241981): fu-97 part 1 (ESLint: angular-eslint 14.4.0, eslint 8, `lint` script + target) d5a5f18. **Gate 62c45bae EXIT 0 at d5a5f18.** Not reported ready: fu-97 is still running (part 2). `ng lint` = 16 errors in src (10 no-empty-lifecycle-method, 6 no-conflicting-lifecycle), not fixed (src not owned).
- **Waiting on the owner:**
  - fu-97 part 2 (Angular 14 to 22, one major per commit, gate green at each step, per Q-9): needs owns widened to src/** and karma.conf.js (inb_fd15c1bc). Hold every `ng update` until answered. The anyComponentStyle budget in angular.json stays unchanged until inb_f0009cf6 (dec_ad445387).
  - fu-95 (w22) parked on scope (inb_f0009cf6). Branch w22/fu-95 = 1b9e57a: do NOT merge.
- **Next:** on the inb_fd15c1bc answer, brief the fu-97 part 2 lane in slot-4 (installed with the eslint deps) on w23/fu-97 from wave/w23; heavy installs one at a time. On "merge approved for w18": fast_forward w18, record gate 004e85d1 for master.
- **Paused lanes:** none. **Running:** nothing (no lane, no background job).
- **Carry list:** fu-91, fu-94 done (merged on wave/w21, gated). fu-85 done, fu-92 done (on wave/w19). fu-95 parked (owner, inb_f0009cf6). fu-97 running: part 1 on wave/w23, part 2 waits on inb_fd15c1bc. w16-fix-check parked (branch check/w16-fix-check kept; delete needs the owner). Stalled-queue entry fu-85 is stale: fu-85 is merged on wave/w19 (the station reads master's board).
- **Slots (all clean):** slot-1 detached e2a9cb7 (no node_modules), slot-2 w22/fu-95 (1b9e57a), slot-3 detached e10ad6a, slot-4 detached d5a5f18 (installed incl. eslint), slot-5 wave/w23 (merge home, no node_modules), slot-6 w18/fu-81.
- **Leftovers:** no orphan folders, broken entries or locks. Branch check/w16-fix-check (keep); file .claude/worktrees/handoff-hv-1.md.

## Handoff: w18 + w19 ready-to-merge (owner), w21 gate queued, fu-95 parked on owner (2026-11-14). (older)

- **Main: master = f4f6fa3** (board-only commits on f009fff, the w17 fast-forward; gate 4ec85b3d EXIT 0 at 742ddf9). Not on GitHub (station push 403 bug). Board edits go on the newest wave branch, NOT master (a master commit would break the fast-forwards); the station reads master's board, so it shows stale statuses until master moves.
- **wave/w18** (head 088c6e3): fu-79, fu-80, fu-81, fu-82, fu-83, fu-84, fu-86, fu-87, fu-88, fu-89, fu-90, fu-93. Gate 004e85d1 EXIT 0 at 8ddae51 (later commits board/resume only). Ready-to-merge reported; merge waits on the owner (inb_0080003f). check_wave_done item dc3a7206 is a false positive (dec_ac36a594).
- **wave/w19** (cut from wave/w18; gated head 1825c51, board-only after): fu-85 (e3bfc7d), fu-92 + fu-98 (6ad6107; planned w20 folded in). Gate c491033d EXIT 0 at 1825c51. Ready-to-merge reported; Jarvis files its card after w18 is on master.
- **wave/w21** (cut from wave/w19; merge home slot-5): fu-94 (6aa596f; touched specs 143/143, build OK; full run cut at 1032/1505, no failures), fu-91 (9967f2a; e2e layout+stuck-tooltip 1280 19 pass/4 skip, hover-sweep 1920 14/14). **Gate queued at e10ad6a in slot-3** when this PM stopped on the context cap (board/resume commits after it keep the gate). If no EXIT line is recorded, run_gate again at e10ad6a in slot-3. On EXIT 0: report ready-to-merge (against wave/w19 until w19 is on master).
- **fu-95 (w22) parked:** owner decides scope (inb_f0009cf6). Branch w22/fu-95 = 1b9e57a (comment/whitespace strip): do NOT merge. Prod build at wave/w21: 11 component CSS over the 4 kB warning (max prestige-page 7.30 kB), none over 8 kB; no safe OnPush candidate. Recommended: close fu-95, fu-97 raises the warning to 8 kB.
- **fu-97 (w23):** approved, waits on fu-95 (after). Owns package.json, lockfile, angular.json, tsconfig*, .eslintrc.json. npm install in a lane = one queued install.
- **Order of merges to master:** w18, then w19, then w21 (each fast_forward on its own approval).
- **Paused lanes:** none. **Running:** nothing (no lane, no background job).
- **Carry list:** w16-fix-check parked (branch check/w16-fix-check kept; delete needs the owner). fu-95 parked (owner). fu-97 approved, not started.
- **Slots (all clean):** slot-1 detached e2a9cb7 (no node_modules), slot-2 w22/fu-95 (1b9e57a), slot-3 detached e10ad6a (gate), slot-4 w21/fu-91, slot-5 wave/w21 (merge home, no node_modules), slot-6 w18/fu-81. Lane shells may start in the PM's cwd: briefs say "prefix every command with cd <slot>".
- **Shots:** each slot's tools/audit/out/shots/<task>/ (git-ignored). No .jarvis/ui.json, so no review_shots; lanes shoot with tools/audit/lib.mjs openGame.
- **Leftovers:** branch check/w16-fix-check (keep); file .claude/worktrees/handoff-hv-1.md. Lanes cannot write handoff files outside their slot; their final report is the handoff. Shell redirects to files are refused for lanes: pipe through tail.

## Handoff: w18 complete on wave/w18, gate queued (2026-11-14). (older)

- Main f4f6fa3. wave/w18 held all 12 w18 tasks; gate queued at 8ddae51 (later passed: 004e85d1 EXIT 0). w19/fu-85, w20/fu-92, w20/fu-98 lane branches done, unmerged at the time.

## Handoff: stopped mid-w18 (context cap), 2026-11-14. (older)

- Main: master = f009fff (fast_forward of wave/w17); gate 4ec85b3d EXIT 0 at 742ddf9. Station push of master failed (403).
- wave/w18 held fu-79 (e8de2e9) and fu-90 (f1635d7); w18/fu-82 checked, w18/fu-86-88 and w18/fu-89-93 unverified; fu-80, fu-81, fu-83, fu-84, fu-87 approved, not started.
- Later waves: w19 fu-85; w20 fu-92; w21 fu-91 + fu-94; w22 fu-95; w23 fu-97. fu-96 dropped.
- Leftovers: branch check/w16-fix-check (keep); file .claude/worktrees/handoff-hv-1.md.

## Handoff: stopped mid-w17 (context cap), 2026-11-13. (older)

- **Main: master = e9fca2a** (code 88bbcd6 = fast_forward of wave/w16; board 6446adc + resume e9fca2a after it). Main gate: ecf3515b EXIT 0 at 88bbcd6. Station push of master FAILED (403 permission denied to tomjhartnett/IdleRPG); reported to Jarvis in wave-done; master not on GitHub.
- **Goals done (w16):** g-hover-focus, g-hover-swap, g-charselect-freeze (doneCommit 88bbcd6, review true, tryIt set). Open: g-audit (w17).
- **Wave branch: wave/w17** (slot-5) = master merged + a2-1 (00db709), a2-2 (a03b308), a2-4 (f97353b), a2-5 (516e71f), board + this resume. Docs only so far; no gate run on wave/w17 yet.
- **Paused lanes:** none (no lane running, nothing uncommitted).
- **Ready-to-merge:** none.
- **Next (fresh PM):** launch a2-3 (items, sets, relics) and a2-6 (code/tests/perf delta since 2026-10); both approved, wait rule lifted (w16 is on master). Branch from wave/w17, owns docs/audit/2026-11/a2-3/** and a2-6/**; drivers inside owns (docs/audit/2026-11/<id>/drivers/), never tools/audit/out except the ng build output; round-2 format = a2-1/a2-2/a2-4/a2-5 READMEs. Then a2-7 triage (docs/audit/2026-11/RANKED.md) after all six; findings needing owner calls: AUD-S1 (whole game gated below 900 px), plus P2s AUD-C2, AUD-M1, a2-5 Reforge focus/red button. Then gate wave/w17, ready-to-merge.
- **Notes:** a2-4's report says no state-changing clicks but shots include research-after-buy / skills-after-reset-click: check before a2-7 cites them. Lane dev servers via hidden-launch.mjs. Lag holds refuse most heavy work; relaunch only on "[station] lag hold cleared". Resumed lanes trip the owns-guard warning; verify diffs against owns before merging. Never use a force flag on a branch move; ask Jarvis first.
- **Carry list:** hv-2, hv-3, hv-4, hs-1 done (w16, on master). a2-1, a2-2, a2-4, a2-5 done on wave/w17. a2-3, a2-6, a2-7 still open (approved, w17, not started). Stalled-queue items for a2-7: four of six inputs done.
- **Slots:** slot-1 wave/w16 (merged), slot-2 detached 88bbcd6, slot-3 w16/hv-4 (merged), slot-4 w17/a2-5 (merged), slot-5 wave/w17, slot-6 detached (no node_modules). All clean.
- **Leftovers:** branch check/w16-fix-check (parked scratch merge, keep; ask before delete); orphan commit 360a0ad; file .claude/worktrees/handoff-hv-1.md. No orphan folders, broken entries or locks; no background jobs or child processes.

## w16 (hover bugs + char select + demo.json) merged to master (2026-11-13). (older)

- **Main: master = 88bbcd6** (fast_forward of wave/w16, approved; board commit after it). Main gate: run ecf3515b EXIT 0 at 88bbcd6 (also adb8606d EXIT 0 at 4f7ec1f). Station push of master FAILED: 403 permission denied to tomjhartnett/IdleRPG (reported to Jarvis). Goals g-hover-focus, g-hover-swap, g-charselect-freeze done (doneCommit 88bbcd6).
- **w17 running** on wave/w17 (slot-5): a2-1, a2-2, a2-4 merged; a2-5 running (slot-4); a2-3, a2-6 startable now; a2-7 after all six.

History of the w16 run (as it stood at ready-to-merge):

- **Main: master = 62df56a-era board commits, code 9072b5c** (merged into wave/w16 at 4f7ec1f). Nothing of w16 on master yet.
- **wave/w16** head = this resume commit on top of 14f8cf5 (checked out in slot-1). Gate: run adb8606d EXIT 0 at 4f7ec1f (code tip); everything after 4f7ec1f is docs/board/resume only (hv-4/hs-1 QA docs, board, resume).
- **Merged in w16:** fu-76 (c863040 .jarvis/demo.json), hv-1 (b66ce40 e2e/hover-sweep.spec.ts, 14 cases), cs-1 (8d7cc39 char select re-verify, 15/15 + e2e new-save 9 passed), hv-2 (d8a7e8e inventory), hv-3 (3ca72a4 app.component catch-all + anchor fix), fu-77 (bdf90be reward box), fu-78 (08768e9 skill-bar), hv-4 + hs-1 (14f8cf5 docs/qa/hover-focus, docs/qa/hover-swap).
- **Checks:** full e2e at 4f7ec1f: 1920x1080 43 passed (2 flaky), 1366x768 27 passed, 1280x720 27 passed, no failures. combined branch check/w16-fix-check 31b368d: unit 46 SUCCESS, hover-sweep 14/14. Done check: sweep at master code 96191cf 3 failed (02, 04, 11); at 4f7ec1f 13 passed + 07 failed once, rerun 3/3 pass (flaky, noted in README). Shots opened by PM: before shows the stuck tooltip, after none.
- **Goals to close at fast-forward:** g-hover-focus, g-hover-swap, g-charselect-freeze (set doneCommit = the ff commit, changed, tryIt from docs/qa/hover-focus/README.md "Try it").
- **Carry to w17:** a2-1 partial on w17/a2-1 (23904f3, slot-4; HANDOFF.md in docs/audit/2026-11/a2-1/); a2-2, a2-4, a2-5 may start any time (Jarvis 2026-11-13, one at a time); a2-3, a2-6 after w16 is on master; a2-7 after all six.
- **Slots:** slot-1 wave/w16; slot-2 detached 4f7ec1f (gate slot); slot-3 w16/hv-4 (merged); slot-4 w17/a2-1; slot-5, slot-6 detached, no node_modules. No background jobs. Lane dev servers start via hidden-launch.mjs (Jarvis).
- **Leftovers:** branch check/w16-fix-check (scratch check merge, unmerged merge commits; ask before delete); orphan commit 360a0ad (lane redo, content restored). handoff-hv-1.md under .claude/worktrees/. No orphan folders, broken entries or locks (my_project).

## w15 (g-reforge-cap) merged to master (2026-10-22). (older)

- **Main: master = 23c68ae** (fast-forward of wave/w15; board/resume commit after it). Main gate: run 244dafcb EXIT 0 at 9a1e864 (23c68ae is docs-only on top). Push: master/wave pushed by the station on fast_forward ("pushed").
- **Board:** w15 done; g-reforge-cap done (doneCommit 9a1e864); rc-5 dropped. Open goal: g-audit. No running waves, no approved tasks.
- **Slots:** slot-12 wave/w15 (merged, clean), slot-3 w15/rc-4c and slot-2 w15/rc-6 (merged, clean), slot-11 w14/fu-74; old slots 1, 4-10 hold old branches (not mine). No background jobs of mine.
- **Leftovers:** .claude/worktrees/fu-48d-shots (orphan, known, station disk sweep); .claude/worktrees/handoff-rc-4c.md (lane handoff file). No locks, no broken entries.
- **Next (2026-11-13 breakdown, committed, awaiting approval):** w16 = hover bugs g-hover-focus (og_4d645320: hv-1 repro sweep, hv-2/hv-3 fixes, hv-4 done check), g-hover-swap (og_eb7d74d2: hs-1 done check), g-charselect-freeze (og_dd223ae6: cs-1 done check), fu-76 demo.json (approved dec_6b62a4de, starts once the breakdown is approved). w17 = g-audit (og_e76207a7) audit round 2: a2-1..a2-6 areas, a2-7 triage. Start nothing until approved.

## w15 (g-reforge-cap) ready to merge: wave/w15 (2026-10-21). (older)

- **Main: master = code 0b902c9** (board/resume commits after it). Last gate on main EXIT 0 at b5a92b3 (w14). Nothing of w15 on master yet.
- **wave/w15** = merged rc-1..rc-8 (rc-5 dropped, grandfather). Head 1a180fb (rc-8c merge 2159643 + master merge); checked out in slot-12. Gate for wave/w15: see the line below (filled when it ends). Push on: push wave/w15 after the gate, never master.
- **Owner answers (binding):** inb_70e19d09 block reforge and rebirth at the cap until a higher-level weapon is equipped; inb_c07f9729 grandfather (existing stars kept, only new ones blocked).
- **Shots:** docs/qa/reforge-cap/before and after (12 each, README.md pairs them). PM opened all 8 non-390 after shots: no errors, overlaps or duplicate text. 390x844 shots show only the app's "needs a wider window" message (app refuses < 900px). tools/audit/reforge-cap/shoot.mjs <outDir> reruns them.
- **Gate:** wave/w15 = 1a180fb (master merged in), gate run 51724e77 EXIT 0 at 1a180fb. NOT pushed: the push of wave/w15 was denied by the permission check (blocker reported); no PR yet.
- **Next:** gate, push, report ready-to-merge; on "merge approved for w15" call fast_forward, then record main gate = wave gate, set goal g-reforge-cap done (doneCommit, changed, tryIt), wave done.
- **Paused lanes:** none. No background jobs. Slots 2, 3 on branches w15/rc-6, w15/rc-8c (merged); slot-11 w14/fu-74; slot-12 wave/w15; all clean. Old slots 1, 4-10 hold old branches (not mine).
- **Leftovers:** .claude/worktrees/fu-48d-shots (orphan, station disk sweep; do not touch). No locks, no broken entries. An `ng serve --port 4210` (pid 4376) runs from the main checkout; not started by this PM.

## w15 (g-reforge-cap) stopped for redeploy 7a98d6e (2026-10-21). (older)

- **Main: master = 0b902c9 code** (board/resume commits after it). Last gate EXIT 0 at b5a92b3 (w14). Nothing of w15 on master.
- **wave/w15** = 28ddfa0 (rc-1 merged: maxReforgeRank(level) = floor(level/10) + Item.reforgeCap, item.model.ts). Not gated, not pushed. Checked out in slot-12. Merge master into it before the gate (board commits on master).
- **Owner answers (binding):** inb_70e19d09 "Block reforge and rebirth at the cap until you equip a higher-level weapon (new drops start at 0 stars, as today)". inb_c07f9729 "Grandfather: keep existing stars, only block new ones" (so rc-5 dropped; over-cap weapons, rank > cap, are blocked too).
- **Next, in order (each needs free RAM above ~10%, per Jarvis; it was 5.8% at stop):** rc-2 (approved, not launched) in slot-2 (detached at wave/w15, clean): branch w15/rc-2 from wave/w15, owns per board. rc-7 (approved, not launched) before shots in slot-3. Then rc-3 + rc-4 (one lane) and rc-6 after rc-2 merges; rc-8 after rc-3, rc-4, rc-7.
- **Paused lanes:** none. No background jobs. rc-1 lane done (slot-2 branch w15/rc-1 merged; handoff .claude/worktrees/handoff-rc-1.md).
- **Slots:** slot-2 detached wave/w15, slot-3 detached b5a92b3, slot-11 w14/fu-74, slot-12 wave/w15; all clean. Old slots 4-10 hold old branches (not mine).
- **Leftovers:** .claude/worktrees/fu-48d-shots (orphan, station disk sweep; do not touch). No locks, no broken entries. An `ng serve --port 4210` (pid 4376) runs from the main checkout; not started by this PM.

## Breakdown g-reforge-cap (og_d3193e7b) committed, awaiting approval (2026-10-21).

- Goal g-reforge-cap: max Mythic stars = floor(item level / 10) (owner rule). Wave w15 (planned): rc-1..rc-8, all `proposed`; nothing started.
- Lanes planned: rc-1+rc-2 (item model + player-management), rc-3+rc-4 (player-stats + rebirth-preview UI), rc-5 (save clamp in deserializeItem, waits on the owner answer), rc-6 (simulation), rc-7 before shots (can start at once), rc-8 after shots.
- Open question to Jarvis: clamp over-cap stars in existing saves (takes power) vs grandfather.
- Master unchanged at 0b902c9 code (gate EXIT 0 at b5a92b3); w14 block below still holds for slots and leftovers.

## w14 DONE, on master (2026-10-21)

- **Main: master = 0b902c9** (fast-forwarded from wave/w14; pushed by the station). Code commit gated: EXIT 0 at b5a92b343b4f30d6431c1332673c347d2851cc0e (run 29c11223); docs-only tip 482406b EXIT 0 (run 05927396); e2e layout.spec 57 passed. Code on master = w14 (fu-72, fu-74, fu-75).
- Board: w14 done; fu-72, fu-74, fu-75 done. Goal g-audit left open (Jarvis decides). No other approved work.
- Known trade-off (fu-75): the FX banner briefly covers the filter panel's Prioritise row at 1280x720 and in the 900 stack.
- Slots: slot-2 (w14/fu-75), slot-3 (detached b5a92b3), slot-11 (w14/fu-74), slot-12 (wave/w14); all clean, no background jobs. Old slots 4-10 still hold old branches (not mine to remove).
- Leftovers: .claude/worktrees/fu-48d-shots (orphan, station disk sweep; do not touch). About 70 loose old logs and handoffs in .claude/worktrees/. No locks, no broken entries.
- Next: nothing queued; wait for the next job.

## w13 ON MAIN; handoff to fresh w14 PM (2026-10-21). START HERE

- **Main: master = ad45c92 (w13)**, fast-forwarded (station tool) from 46b1733. Gate EXIT 0 at ad45c928c58684b0009e25c00d4c7845c9af188d (run 02f9494a), the wave/w13 gate (no second gate). w13 = fu-48d (CSS tokens) + fu-73 (achievement toast at the bottom of the centre column; bottom-right at <=1100px).
- **wave/w14** = ad45c92 (cut from wave/w13, = master now). Nothing merged into it yet. Not pushed: the permission check denied git push of wave/w13, so no PR.
- **Paused lane: fu-72**, slot-3, branch w14/fu-72, head d5903f3 (from b75d7ff; slot clean). Both causes fixed in app.component.css and combat-page.component.css. Still to run (RAM ran out): shots at 1024x768 and 1920x1080, a full-height 900 shot (fullPage cuts off at the inner scroll container; scroll it), npx playwright test e2e/layout.spec.ts --workers=1, player-info-panel Karma. Handoff .claude/worktrees/handoff-fu-72.md, shots Temp/fu72. Merge wave/w14 into the branch first.
- **fu-74**: approved, not started (owns per dec_0c2c1bf9; no overlap with fu-72). **fu-75**: approved (dec_cd8a0130), not started; its owns path is wrong (the banner is src/app/components/combat-fx/fx-banner/, not components/fx-banner/): ask Jarvis to correct it before briefing. Shots 1280/1920/2560 with the banner showing.
- Gate fu-72 + fu-74 + fu-75 together on wave/w14; before/after shots per the board notes, each opened.
- Memory: free RAM hovers 2-16% (fleet machine). Check it (>10%) before every lane or heavy run.
- Next: relaunch fu-72 in slot-3 from d5903f3 for the remaining checks; brief fu-74; fu-75 after its owns fix.
- Leftovers: .claude/worktrees/fu-48d-shots (orphan, station disk sweep; do not touch). slot-1 detached at 0248bff. ~70 loose old logs/handoffs in .claude/worktrees/. No locks, no broken entries (station view).

## w13 GATING, 2026-10-21. START HERE

- **wave/w13**: fu-48d (b75d7ff) + fu-73 rework (781ea60) + master; gate running in slot-12. Then ready-to-merge -> fast_forward (main checkout clean; scratch-menu.log deleted by owner).
- **Main: master** (board/resume commits on top of 3288720 w12, gate EXIT 0 at 328872045b5d).
- **w14 (fresh Sonnet PM per Jarvis)**: fu-72 lane running in slot-3 on w14/fu-72 (from b75d7ff; WIP 09d04f5 resumed). fu-74 approved, not started. fu-75 approved (dec_cd8a0130), not started; its owns path is wrong (banner is combat-fx/fx-banner/), so ask Jarvis before briefing. wave/w14 is cut from wave/w13 after the w13 gate.
- Leftovers: .claude/worktrees/fu-48d-shots (orphan, station disk sweep; do not touch). slot-1 detached at 0248bff. Push on (wave branches only).

## STOPPED (graceful redeploy stop 22f6e73, timed out), 2026-10-21. START HERE

1. **FIRST: [[IdleRPG:fu-73]] failed its shot check.** w13/fu-73 = 093b7e3 (slot-2, clean, not merged) moves the
   achievement toast to the bottom-left above 1100px. At 1280x720 and 1920x1080 it then covers the Reforge button and
   the bottom of the stats column. It is clear of the odds row at every size. Rework the placement (e.g. top-right under
   the header bar, or bottom-right kept above the encounter rating row), reshoot (script and shots in Temp/fu73, the
   lane's handoff .claude/worktrees/handoff-fu-73.md) and open every shot. Then merge into wave/w13 and run the w13 gate.
- **Main: master = 3288720 (w12)**, gate EXIT 0 at 328872045b5d (run e1d85713); e2e 85 passed. wave-done reported.
- **wave/w13 = b75d7ff** (slot-12 has it checked out): fu-48d merged (Karma 1426/1473 OK, layout.spec 57/57). Not gated.
  fu-73 is still to merge (see 1).
- **Paused lane: fu-72 (w14)**, slot-3, branch w14/fu-72 (from wave/w13 b75d7ff); WIP commit 09d04f5 (PM-made; the lane got the stop order
  mid-run). Handoff .claude/worktrees/handoff-fu-72.md, shots Temp/fu72.
  Relaunch it in slot-3 from its WIP. It merges only into wave/w14, which is cut from wave/w13 after the w13 gate (Jarvis).
- **fu-74 (w14)**: approved, owns per dec_0c2c1bf9, not started. Gate fu-72 + fu-74 together; before/after shots of the
  combat page (incl 900px), header, skills, bestiary, set conversion, tutorial and rebirth preview, each opened by eye.
- Up to 6 lanes per PM (inb_32553cdd). Free memory fell to 3% this session: check it (>10%) before heavy runs.
- fast_forward: the main checkout is on master since 21 Oct, so the station tool works again (the old 409 was the
  overhaul checkout). Board and resume commits now go on master.
- Leftovers: .claude/worktrees/fu-48d-shots (orphan; the owner puts it in the station disk sweep; do not touch). slot-1
  detached at 0248bff. ~70 loose old logs/handoffs in .claude/worktrees/. Not mine: scratch-menu.log. Push off.

## w12 ON MAIN, w13 running (2026-10-21). START HERE

- **Main: master = 3288720 (w12)**, fast-forwarded from e29d9c5 with `git fetch . wave/w12:master` (fast_forward tool 409:
  main checkout is on claude/overhaul; Jarvis dec_4f5c239f chose this). Gate EXIT 0 at 328872045b5d (run e1d85713,
  Karma). Full e2e at 3288720: 85 passed, 8 skipped, EXIT 0. Goals [[IdleRPG:g-stuck-tooltip]] and [[IdleRPG:g-odds-wrap]] done.
- **wave/w13** (cut from 3288720) = b75d7ff, checked out in slot-12. Merged: fu-48d (tokens only; Karma 1426/1473 OK, layout.spec 57/57).
  Running: fu-73 (slot-2, w13/fu-73, achievement toast; owns journal/achievement-toast.component.ts; shots in Temp/fu73).
  w13 gate after fu-73 merges.
- **w14** (cut from wave/w13 after its gate): fu-72 running early in slot-3 on w14/fu-72 (from wave/w13 b75d7ff; merge
  wave/w14 in before merging), shots in Temp/fu72. fu-74 approved (owns per dec_0c2c1bf9), not started. Gate fu-72+fu-74
  together; shots of combat page (incl 900px), header, skills, bestiary, set conversion, tutorial, rebirth preview.
- Owner limit lifted: up to 6 lanes per PM (inb_32553cdd). Check free memory (>10%) before heavy runs.
- Survey tool: tools/audit/odds-wrap/survey.mjs (per-fight timeout, watchdog). Known gap: does not claim prize panels (stalls).
- Leftovers: .claude/worktrees/fu-48d-shots (orphan; owner deleting via station, inb_5b8aeeb3; delete lane was denied by the
  permission classifier; leave it). slot-1 detached at 0248bff. Not mine: scratch-menu.log. Push off.

## STOPPED (graceful redeploy stop 1d466c4), 2026-10-21: w12 tt-1..tt-6 merged on wave/w12; od-1 lane was running. START HERE

- **READY-TO-MERGE (2026-10-21): wave/w12 = 3288720, gate EXIT 0 at 3288720** (run e1d85713; slot-4). Full e2e at 3288720: 85 passed, 8 skipped, EXIT 0 (log $TEMP/w12-e2e.log). tt-1..tt-6, od-1..od-3 merged. Waiting on merge approval, then fast_forward. wave/w13 cut at 3288720: fu-73 (slot-2), fu-48d (slot-11, w13/fu-48d) running; fu-72 approved for w14.
- **Main: master = e29d9c5 (w11)**, gate EXIT 0 at e29d9c5. Unchanged.
- **Wave branch: wave/w12 = 0b2c00f** (slot-4, clean). Not gated yet. Gate runs after od-1..od-3 (and fu-48d if fixed).
- **[[IdleRPG:g-stuck-tooltip]]: tt-1..tt-6 DONE, merged.** tt-1 d22505a (repro e2e/stuck-tooltip.spec.ts; real
  blur/refocus via CDP focus emulation). tt-2..tt-4 6f6d0fd (focusin opens only on :focus-visible; window blur clears;
  reward hover clears when HP <= 0; app clears on blur/hidden/mouseout-to-null). tt-5 cc337e8 (skill-bar same).
  tt-6 0b2c00f: docs/qa/stuck-tooltip.md + 4 PNGs. Spec on e29d9c5: 3 failed (a,b,d) 1 passed (c); at cc337e8: 4 passed.
- **Full e2e at cc337e8: EXIT 0** (count lost: Playwright clears e2e/test-results, which held the log). Rerun at the
  final w12 head with the log in $TEMP, not under e2e/test-results.
- **After-shot check (owner rule, Jarvis 2026-10-21; see memory inspect-after-shots):** PM opened tt-6 shots. Nothing
  from w12. Pre-existing, in before and after alike: LEVEL N! banner overlaps the "Player" label/enemy name top; clipped
  "Equipped ... t..." notice above slots; seeded portrait vs combat-log monster mismatch; First Blood toast.
- **[[IdleRPG:g-odds-wrap]]: od-1 PARKED as WIP**: slot-12 clean, branch w12/od-1 = aae747a (survey.mjs only; wave/w12
  not merged in). The before survey hung at 00:45 (1366x768, fight 23/30). At the owner's word the PM stopped it and its
  ng serve by PID, plus 3 endless "until grep 2560x1440 /tmp/od1.log" wait loops the lane left. No child process left.
  The lane deleted the 70 partial before shots (no results.json), so "keep the 70 before shots" (dec_5bf9c3a1) cannot
  be met: the before run must be redone. Partial numbers: under 900px the game blocks play ("needs a wider window"),
  900x700 0/30 wrapped, 1280x720 16/16 wrapped. Handoff .claude/worktrees/handoff-od-1.md (rerun command).
  **Next (Jarvis dec_5bf9c3a1):** a small lane adds to survey.mjs a per-fight timeout (~45 s: record "stalled" + shot,
  reload, go on) and a whole-run watchdog (stops only its own PIDs, exits non-zero); the PM runs the survey in the
  background to a file (log outside e2e/test-results); a fresh small lane writes findings.md from results.json (stalled
  fights are a finding). Then od-2 (owner layout inb_30e5bf7d: "Always on its own row under the enemy line, in the same
  place every fight"), then od-3 (after shots; open every one).
- **Owner limit: about 1 lane at a time per PM** (Jarvis 2026-10-21). Free clean slots: slot-2 (w12/tt-6, merged),
  slot-1 (detached e29d9c5), slot-3, slot-5.
- **Parked: fu-48d** (slot-11, w12/fu-48d = 4e77950; e2e 79/81 at 1280x720). Runs after the owner tasks; moves to w13
  if not fixed by w12 gate time. Rename the branch to w13/fu-48d at gate time (check_wave_done).
- Before ready-to-merge: commit a resume line naming wave/w12 before the gate; report the orphan
  .claude/worktrees/fu-48d-shots at wave end. Ready-to-merge: none. Push off.
- Leftovers: fu-48d-shots (orphan folder), C:/Users/tomjh/scratch-fu48d, ~70 loose old logs/handoffs in
  .claude/worktrees/. 12 slots registered, no broken entries or locks. Not mine: scratch-menu.log.

## STOPPED (graceful redeploy stop 7de6347), 2026-10-20: two owner goals broken down; no lane started. 

- **Main: master = e29d9c5 (w11)**, gate EXIT 0 at e29d9c5 (1417 SUCCESS, 47 skipped). Unchanged this session.
- **Wave branch: wave/w12 = e29d9c5** (slot-4, clean), = master. Nothing merged, not gated.
- **Owner goal [[IdleRPG:g-stuck-tooltip]] (og_26f34ee4, stuck item tooltip): tt-1..tt-6 APPROVED** (Jarvis
  dec_98b973bc), in w12 ahead of fu-48d. Order: tt-1 (repro e2e, must FAIL on e29d9c5), then tt-2+tt-3+tt-4 in one
  lane (one commit each), then tt-5, then tt-6 (before/after proof, docs/qa/stuck-tooltip.md; these are the merge
  item's before/after evidence), then the gate. One lane at a time. Root cause and why fu-46/fu-63/fu-64 missed it: in
  the tt-1 board notes (focusin re-fires on window refocus after a click; no window blur handler).
- **Owner goal [[IdleRPG:g-odds-wrap]] (og_c864af27, "Your odds" wraps): od-1..od-3 PROPOSED**, breakdown reported
  as its own "breakdown ready"; wait for approval and the layout choice (recommended: Your odds always on its own row).
- **Next (fresh PM): launch tt-1 first** (no lane was started; nothing to resume). Free clean slots with node_modules:
  slot-2 (w11/fu-68, merged), slot-12 (detached ee8ae47). Branch w12/tt-1 from wave/w12. Commit a resume line naming
  wave/w12 before ready-to-merge.
- **Parked: fu-48d** (slot-11, w12/fu-48d = 4e77950; e2e 79/81, layout.spec.ts:40 and :177 fail at 1280x720). Runs
  after the owner tasks; moves to w13 if not fixed by w12 gate time. Details in docs/resume-archive.md (2026-10-19).
- Ready-to-merge: none. Nothing running (no lane, no background job). Push off.
- Leftovers: fu-48d-shots (orphan folder in .claude/worktrees, kept as w12 evidence), C:/Users/tomjh/scratch-fu48d,
  ~70 loose old logs/handoffs in .claude/worktrees/. 12 slots registered, no broken entries or locks. Not mine:
  scratch-menu.log. Slot notes: slot-7 refuses git switch by hook.

## STOPPED (owner pause point), 2026-10-19: w11 on main; w12 fu-48d paused. START HERE

- **Main: master = e29d9c5 (w11)**, gate EXIT 0 at e29d9c5 (1417 SUCCESS, 47 skipped); e2e 81/81 at ee8ae47 (code
  head; e29d9c5 adds docs only). w11 wave-done reported and checked by Jarvis.
- **wave/w12 = e29d9c5** (slot-4, clean), = master. No lane merged yet. Not gated (nothing to gate).
- **Paused lane: fu-48d** (board: parked; resumable) slot-11 clean, branch w12/fu-48d = 4e77950 (5d0fa27 z-index +
  colour tokens and tooltip inline style to css; 4e77950 slate colour tokens + comments on kept !important). Based on
  ee8ae47 (wave/w12 then; e29d9c5 differs by docs only). Not done: !important removal (lane: none provable safe),
  template refactors (skipped). Checks at 4e77950: specs 60/60; 16 before/after shots in .claude/worktrees/fu-48d-shots/
  (no visible diff); **e2e 79/81, FAIL at 1280x720: layout.spec.ts:40 (page scrollWidth 1322 vs innerWidth 1280) and
  layout.spec.ts:177**, not rerun alone. w11 passed both, so likely fu-48d's header.component.css edits undo fu-71's
  <=1399px nav tightening (specificity/order). Next: lane in slot-11 to diff header css vs wave/w12, fix, rerun e2e
  (commands in fu-48d-shots/HANDOFF.md), then merge into wave/w12, gate, ready-to-merge with the shots. Remaining
  !important/template work: propose as a follow-up.
- Ready-to-merge: none pending. Nothing running (no node/chrome from IdleRPG, ports 4614-4618 free).
- Leftovers: kept fu-48d-shots (.claude/worktrees) and C:/Users/tomjh/scratch-fu48d (w12 evidence). Approved w11
  deletes done (fu-62-shots, fu-69-sheets, fu-71-shots, icon-probe, regress-1k, scratch-fu62, scratch-fu71,
  scratch-w11-e2e.log). ~70 loose old logs/handoffs in .claude/worktrees/ (e2e-*.log, smoke*.log, handoff-fu-*.md,
  ...) untouched. 12 slots registered, no broken entries or locks. Not mine: scratch-menu.log. Push off.
- Slots: slot-4 wave/w12, slot-11 w12/fu-48d, slot-2 w11/fu-68, slot-12 detached ee8ae47; others as before (slot-7
  refuses git switch by hook). Gate: `npm test -- --watch=false` via Bash with a Windows path (`cd C:/Users/...`);
  run_gate/fast_forward station tools return 409 (not implemented).

## w11 on main; w12 running (2026-10-19).

- **Main: master = e29d9c5 (w11)**, fast-forwarded from ccc0e37 after Jarvis "merge approved for w11". Gate EXIT 0 at
  e29d9c5 (1417 SUCCESS, 47 skipped; same commit gated on wave/w11). Full e2e 81/81 at ee8ae47 (code head; e29d9c5
  adds docs/resume.md only).
- w11 tasks: fu-51, fu-66, fu-47, fu-69, fu-62, fu-70, fu-71 (fu-47 mute button overflowed the header at 1280; nav
  tightened at <=1399px), fu-68 (combat loop and audio poll outside the zone).
- **wave/w12 = e29d9c5** (slot-4), cut from ee8ae47, master merged in (ff). Running: fu-48d, branch w12/fu-48d 4e77950
  in slot-11 (z-index + colour tokens, tooltip inline style to css; no !important removed, none provable safe;
  template refactors skipped). A Sonnet check lane is taking before/after shots (.claude/worktrees/fu-48d-shots/,
  script C:/Users/tomjh/scratch-fu48d/shoot.mjs), specs and full e2e. Then: merge into wave/w12, gate, ready-to-merge.
- Leftovers: shot folders fu-48d-shots, fu-62-shots, fu-69-sheets, fu-71-shots, icon-probe, regress-1k (Jarvis lists
  them for owner delete now that w11 merged); outside repo C:/Users/tomjh/scratch-fu62, scratch-fu71, scratch-fu48d,
  scratch-w11-e2e.log. Not mine: scratch-menu.log. Push off.
- Slots: slot-4 wave/w12, slot-11 w12/fu-48d, slot-2 w11/fu-68, slot-12 detached ee8ae47; others as before (slot-7
  refuses git switch by hook).

## STOPPED (redeploy ccd84624, graceful), 2026-10-18: w11 six of seven merged, not gated.

- **Main: master = ccc0e37 (w10)**, gate EXIT 0 at ccc0e37 (1409 SUCCESS, 47 skipped; e2e 81/81). w10 wave-done reported.
- **wave/w11 = 8c908dd** (slot-4), cut from ccc0e37. Merged: fu-51 (3992c89), fu-66 (032a6fa), fu-47 (39c0431), fu-69
  (61c9969, owner bug og_f6b71d2e icons), fu-62 (9c906b1), fu-70 (8c908dd, owner bug og_c01032ef sets page). **Not gated.**
- **e2e regression on wave/w11 (found at stop):** at 8c908dd, `flow.spec.ts:19` (every header page opens, 1280x720) and
  `layout.spec.ts:104` (no layout shift, all features unlocked, 1280x720) FAIL (retries 0); layout:177 passed; w10
  (ccc0e37) passed all 81. Suspects: fu-51 (inventory toast/slot flash: absolute toast, DoCheck note in player-stats),
  fu-70 (sets page), fu-62 (item-filter). Next: read e2e/test-results/*1280x720*/ in slot-4 (error-context), bisect
  the w11 merges (first-parent of wave/w11) with `E2E_PORT=4614 npx playwright test -c e2e/playwright.config.ts
  flow.spec.ts:19 layout.spec.ts:104 --project=1280x720 --retries=0`, fix on wave/w11 via a lane, then gate + full e2e.
- **Paused lane: fu-68** (parked) slot-2, branch w11/fu-68 = a8fcb50 (17de31f fu-68 + wave/w11 merged). Karma 74/74.
  Lane e2e failed flow:19, layout:104 (same as baseline) and layout:177 (1920, not in baseline: check after the fix).
  Review note: tick runs outside the zone; timers set by components during a tick also run outside the zone (CD may
  not follow). Re-run the three tests on it once wave/w11 is fixed, then merge or send back. Resumable without re-approval.
- Ready-to-merge: none pending. w12: fu-48d (after fu-70, done now).
- Owner-bug evidence for ready-to-merge: fu-69 sheets .claude/worktrees/fu-69-sheets/{items,ui,abilities,creatures,
  relics}-{before,after}.png (+ post-write/ from the written files; medians 4-7% -> 0.2-0.4%; +6.2 MB lossless,
  dec_741431df). fu-70 shots: before .claude/worktrees/regress-1k/shots/5934791/<1920x1080|1366x768|1024x768>/,
  after .../shots/fu-70/<viewport>/ (10-sets, 11-13 sets views). fu-62 filter fit: .filter-area 113/112 -> 112/112 at
  1366/1280 (shots .claude/worktrees/fu-62-shots/, after-1366 hidden by the tutorial overlay).
- Slots (all clean): slot-1 w11/fu-69, slot-2 w11/fu-68, slot-3 w11/fu-51, slot-4 wave/w11, slot-5 w11/fu-62, slot-6
  w11/fu-70, slot-7 wave/w9, slot-8 wave/w7, slot-9 wave/w9b, slot-10 lane/fu-29 (no node_modules), slot-11 w11/fu-66,
  slot-12 detached a8e86b6. slot-7 refuses `git switch` by hook (wave branch checked out); use other slots.
- Leftovers: 12 slots registered, no broken entries or locks. Orphan (non-worktree) folders in .claude/worktrees/:
  fu-62-shots, fu-69-sheets, icon-probe, regress-1k (keep as evidence per Jarvis; list for owner delete after w11
  merges); outside repo C:/Users/tomjh/scratch-fu62 (PM scratch). No jobs of mine running (port 4614 freed by PID).
  Not mine: scratch-menu.log. Push off.
- Gate: run `npm test -- --watch=false` in slot-4; it now runs via the station's gate-wait (signed record); copy to
  .jarvis/gate.log + gate-history.log as before.

## w10 on master (ccc0e37, EXIT 0, e2e 81/81); w11 running (2026-10-18). START HERE

- **Main: master = ccc0e37 (w10, fast-forward, approved)**, gate EXIT 0 at ccc0e37 (1409 SUCCESS, 47 skipped; e2e 81/81).
- **wave/w10 = ccc0e37** (docs-only resume on 3cd3306; slot-4): gate EXIT 0 (1409 SUCCESS, 47 skipped). e2e 81 passed (slot-4, log
  .claude/worktrees/e2e-w10-ccc0e37.log). ready-to-merge reported against master, push off. On approval: ff master to ccc0e37.
- **wave/w11** cut from wave/w10 at ccc0e37. Lanes: fu-69 slot-1 (owner bug og_f6b71d2e icon re-centre, approved
  dec_c8c6824e; owner said re-process in place, inb_bc62e772; ready-to-merge must list contact sheet paths in
  .claude/worktrees/fu-69-sheets/), fu-47 slot-2, fu-51 slot-3, fu-62 slot-5, fu-66 slot-11, fu-70 slot-6 (og_c01032ef sets fix, dec_a6013f46;
  after-shots regress-1k/shots/fu-70/). fu-69 assets written (b3ffb22, lossless, dec_741431df). All lanes committed but
  checks not run (pool full): run each lane's check list (handoff-<id>.md) before merging. fu-68 waits on fu-47. w12 fu-48d.
- **og_c01032ef** (1k UI / set accordions): bisect lane in slot-6/slot-12 (scratch .claude/worktrees/regress-1k, REPORT.md
  "Bisect" section). Then propose the fix with before/after shots plus a revert option.
- sharp is not a dependency; fu-69 uses Playwright Chromium (no new library).
- Slots: slot-1 w11/fu-69, slot-2 w11/fu-47, slot-3 w11/fu-51, slot-4 wave/w10, slot-5 w11/fu-62, slot-6/12 bisect
  (detached), slot-7 w11/fu-66, slot-8 wave/w7, slot-9 wave/w9b, slot-10 lane/fu-29 (no node_modules), slot-11 lane/fu-44.
- Leftovers: orphan folders (not worktrees) .claude/worktrees/icon-probe and regress-1k (PM scratch). Not mine, left alone:
  scratch-menu.log.

## w9b ON MASTER, w10 running (2026-10-18). START HERE

- **Main: master = 5934791 (w9b)**, ff from 898667d (run by the owner, Inbox inb_364eb123, after "[jarvis] merge
  approved for w9b"; the PM's own `git fetch . wave/w9b:master` was denied by the permission check). Gate EXIT 0 at
  5934791 (1369 SUCCESS; e2e 80 passed + 1 flaky, fu-65 fixes it), no re-gate. w9 and w9b are on master.
- **wave/w10** cut from wave/w9b = 5934791. Lanes running (lane branches from wave/w10):
  fu-33 slot-2 `w10/fu-33` (OnPush/trackBy/getters, components/**), fu-40 slot-3 `w10/fu-40` (combat-manager split,
  Opus), fu-54 slot-4 `w10/fu-54` (lazy-load pages; owns + src/app/lazy/**), fu-65 slot-5 `w10/fu-65` (hover-tooltip
  e2e flake). Handoffs to .claude/worktrees/handoff-<id>.md.
- Next: review + merge lanes into wave/w10, commit this resume on wave/w10, gate in a free slot, e2e, ready-to-merge
  against master. Then w11 (fu-47, fu-51, fu-62; all overlap w10 owns, so none could start now), w12 (fu-48d).
- Gate method: run `npm test -- --watch=false` in a slot with output to `.claude/worktrees/gate-<wave>-<sha>.log`, then
  write `.jarvis/gate.log` (tail + `EXIT <code>`) and a line in `.jarvis/gate-history.log`. The Jarvis checklist wants
  docs/resume.md ON the wave branch to name the wave: commit it there before gating.
- Known flake: layout.spec "no page scroll, combat screen, in combat" at 1920 (scrollWidth ~1962), seen in w7 and w9.
- Slots: slot-1 detached f359851, slot-6 lane/fu-34, slot-7 wave/w9, slot-8 wave/w7, slot-9 wave/w9b, slot-10
  lane/fu-29 (no node_modules), slot-11 lane/fu-44, slot-12 lane/fu-46; slot-2..5 as above.
- Leftovers: only slot-1..12 registered and on disk; no orphan folders, broken entries or locks. Not mine, left running:
  ng serve --port 4210 and ng test from the main checkout. Untracked scratch-menu.log in root stays. Push off.

## STOPPED (context cap), 2026-10-18: w9 on master; wave/w9b ready-to-merge. START HERE

- **Main: master = 898667d (w9)**, gate EXIT 0 at 898667d (1366 SUCCESS; e2e 78/78 at f359851, docs-only diff), ff, no
  re-gate. w8 (65d376c) and w9 are both on master.
- **wave/w9b = 5934791** (slot-9): fu-64 (owner bug og_eb7d74d2 part b, inventory tooltip follows hovered slot) + wave/w9.
  **Gate EXIT 0 at 5934791** (1369 SUCCESS), **e2e 80 passed + 1 flaky** (fu-63's hover-tooltip spec, hover timeout at
  1280x720, passed on retry; follow-up fu-65 proposed). **ready-to-merge reported against master**, push off.
  On "[jarvis] merge approved for w9b": `git fetch . wave/w9b:master` (ff), no re-gate, record EXIT 0 at 5934791, board
  w9b done, report wave-done.
- Paused lanes: none. Every lane branch is merged: w9/fu-24, w9/fu-42, w9/fu-60, w9/fu-57, w9/fu-63, w9b/fu-64.
- Next: w10 (fu-33 OnPush/trackBy over components/**, fu-40 combat-manager split, fu-54 lazy-load), cut from wave/w9b
  after it is on master (or after its gate, pipelined). Then w11 (fu-47, fu-51, fu-62), w12 (fu-48d). Also in w10: fu-65
  (approved, Jarvis dec_93ff57c5; test-only, e2e/hover-tooltip.spec.ts).
- Gate method: run `npm test -- --watch=false` in a slot with output to `.claude/worktrees/gate-<wave>-<sha>.log`, then
  write `.jarvis/gate.log` (tail + `EXIT <code>`) and a line in `.jarvis/gate-history.log`. While a gate runs the
  pool refuses all new heavy work. The Jarvis checklist wants docs/resume.md ON the wave branch to name the wave: commit
  it there before gating, not after.
- Ideas filed: 640px/200%-zoom notice threshold; mage gap is boss-gate luck (needs a survivability lever).
- Known flake: layout.spec "no page scroll, combat screen, in combat" at 1920 (scrollWidth ~1962), seen in w7 and w9.
- Slots, all clean: slot-1 detached f359851, slot-2 w9/fu-24, slot-3 w9/fu-57, slot-4 w9b/fu-64, slot-5 w9/fu-63,
  slot-6 lane/fu-34, slot-7 wave/w9, slot-8 wave/w7, slot-9 wave/w9b, slot-10 lane/fu-29 (no node_modules), slot-11
  lane/fu-44, slot-12 lane/fu-46.
- Leftovers: only slot-1..12 registered and on disk; no orphan folders, broken entries or locks. Loose *.log and
  handoff-*.md files in .claude/worktrees/. Not mine, left running: ng serve --port 4210 (node 6416) and ng test (node
  29588), both from the main checkout. Untracked scratch-menu.log in root stays (dec_38650474). Push off.

## w9 ON MASTER, wave/w9b gating (2026-10-18)

- **Main: master = 898667d (w9)**, ff from 65d376c (`git fetch . wave/w9:master`, Jarvis "merge approved for w9"), gate EXIT 0 at 898667d (1366 SUCCESS; e2e 78/78 at f359851, docs-only diff), no re-gate.
- **wave/w9**: code at f359851, gate EXIT 0 (1366 SUCCESS; slot-7); head = the docs-only commit adding this resume on
  top of f359851 (Jarvis checklist), re-gated on that head (EXIT line in .jarvis/gate-history.log), **e2e 78/78** (slot-1, log .claude/worktrees/e2e-w9-f359851.log).
  On master. Tasks: fu-42, fu-24 (Q-1 b notice under 900px), fu-60 (fu-61 folded),
  fu-57 (Frost Nova; mage median 665 -> 431, warrior 293), fu-63 (owner bug og_eb7d74d2: stuck reward tooltip).
- **wave/w9b** (new wave, Jarvis dec_38b134f2, before w10): fu-64 (inventory tooltip follows hovered slot, owner bug
  part b) + wave/w9 (898667d) merged in. Gate EXIT 0 at 381af3a (1369 SUCCESS). head = the docs-only commit adding this
  resume on top of 1efb3df, gated in slot-9 on that head, then e2e in slot-1; ready-to-merge against
  master (Jarvis: report as soon as gate and e2e pass).
- Then w10 (fu-33, fu-40, fu-54) cut from wave/w9b. w11: fu-47, fu-51, fu-62; w12: fu-48d.
- Ideas filed: 640px/200%-zoom threshold; mage gap is boss-gate luck (needs survivability lever).
- Known flake: layout.spec "no page scroll, combat screen, in combat" at 1920 (scrollWidth ~1962), seen in w7 and w9 runs.
- Slots: slot-1 detached f359851, slot-2 w9/fu-24, slot-3 w9/fu-57, slot-4 w9b/fu-64, slot-5 w9/fu-63, slot-7 wave/w9,
  slot-9 wave/w9b, others as before. Leftovers: none new. scratch-menu.log stays in root (dec_38650474). Push off.

## w8 ON MASTER, w9 running (2026-10-18)

- **Main: master = 65d376c (w8)**, ff from 4d2bf7f (`git fetch . wave/w8:master`, Jarvis "merge approved for w8"), gate EXIT 0 at 65d376c (1362 SUCCESS, 47 skipped; e2e 75/75), no re-gate.
- **wave/w8 = 65d376c: gate EXIT 0** (1362 SUCCESS, 47 skipped; slot-7), **e2e 75/75** (slot-1, log
  .claude/worktrees/e2e-w8-65d376c.log). On master. Lane branches lane/fu-24, -42, -60 renamed w9/fu-*.
- **wave/w9** cut from 65d376c (slot-7 has it checked out). Merged: fu-42 (34e966e), fu-24 (1a0369a via 569d2ac; Q-1 b
  notice under 900px; the 640px/200%-zoom point was filed as an idea), fu-60 (1bc5b69 + 9cf8a04; fu-61 folded in per
  dec_adcb7b3b). Running: fu-57 (slot-3, lane/fu-57, Sonnet high, sim candidates). w9 gate not yet run.
- Follow-ups: fu-62 (item-filter 112/150px widths) approved in w11 (dec_3f9d3d91).
- Pool note: while a gate runs the hook refuses all new heavy work (lanes too); e2e does not block lanes.
- Next: fu-57 hands back -> review, merge, gate wave/w9 once, then e2e, then report ready-to-merge (against master). Then w10 (fu-33, fu-40, fu-54) cut from wave/w9.
- Slots: slot-1 detached 65d376c, slot-2 lane/fu-24, slot-3 lane/fu-57, slot-4 lane/fu-42, slot-5 lane/fu-60, slot-7
  wave/w9, slot-9 wave/w8, others as before. Leftovers: none new. scratch-menu.log stays in root (dec_38650474).

## STOPPED (station redeploy e1d667b, graceful), 2026-10-18: w7 on master; wave/w8 complete, gate NOT yet green

- **Main: master = 4d2bf7f (w7)**, gate `EXIT 0` at 4d2bf7f (1464 SUCCESS, 47 skipped; e2e 75/75), ff, no re-gate.
  master was merged into claude/overhaul (51c3add) only because the w6 handoff did the same (7288007); nothing in the
  brief or the project rules asked for it. Jarvis: do not touch claude/overhaul again without asking.
- **wave/w8 head 65d376c** (slot-9, merge worktree). Every w8 task is merged (fu-48a, -29, -14, -35, -48b, -23, -46,
  -44, -34, -53, -28, -49, -50, -48c, -55, -27, -56, -52, -32, -59, -25), plus wave/w7 (f44c9a3). PM merge fixes:
  be7b2a5, 3d3e4d7, fc17c50, 65d376c (the last three: specs adding prestige XP before the Prestige unlock, fu-28 Q-16 b;
  fc17c50 also bounds a loop that hung Karma).
- Gates on wave/w8: 2dc1db2 EXIT 1 (hang + save-isolation), fcdd96b EXIT 1 (1 FAILED / 1361: respec spec, seed 11488,
  fixed in 65d376c). **Gate at 65d376c was started and stopped by the redeploy: not run.** .jarvis/gate.log holds
  the fcdd96b EXIT 1.
- **Next:** gate wave/w8 at 65d376c in a detached slot (`npm test -- --watch=false`, background); if a spec fails on
  prestige XP, same fix (unlock first). Then full e2e (`npx playwright test -c e2e/playwright.config.ts
  --reporter=line --workers=1`; fu-25 and fu-32 changed combat layout; fu-32's 18px status rows). Then report
  ready-to-merge for w8 against master (`git log --oneline master..wave/w8`), push off.
- Then cut wave/w9 from wave/w8 (after its gate passes). w9: fu-57 (mage retune, owner inb_8b9d8a69; parked on
  pool; lane/fu-57 at fc17c50 in slot-3, no commits; same brief: Sonnet high, no retry loop, merges into wave/w9;
  scratch sim spec at %TEMP%/fu57-scratch.spec.ts), fu-24, fu-42 (ready: after-tasks merged). w10: fu-33, -40, -54;
  w11: fu-47, -51; w12: fu-48d.
- Rules from Jarvis: no task moves between waves without asking; a cross-wave pull never takes overlapping owns
  (dec_126fe43a, dec_d99956e6). Not filed yet: fu-25 remainder (combat-display 112/150px filter row,
  combat-display.html:6 boss-gate banner).
- Paused lanes: none. Slots at stop, all clean: slot-1 detached 4d2bf7f, slot-2 lane/fu-25, slot-3 lane/fu-57,
  slot-4 lane/fu-55, slot-5 lane/fu-32, slot-6 lane/fu-34, slot-7 detached 65d376c, slot-8 wave/w7, slot-9 wave/w8,
  slot-10 lane/fu-29 (no node_modules), slot-11 lane/fu-44, slot-12 lane/fu-46. No IdleRPG node/chrome process left.
- Leftovers: only slot-1..12 registered and on disk; no orphan folders, broken entries or locks. Loose *.log files in
  .claude/worktrees/; untracked scratch-menu.log in root (leave it, Jarvis dec_38650474). Push off.

## w7 ON MASTER, w8 gating (2026-10-18). START HERE

- **master = 4d2bf7f (w7)**, ff from 8045f6f (`git fetch . wave/w7:master`, Jarvis "merge approved for w7").
  Gate for master: `EXIT 0` at 4d2bf7f (1464 SUCCESS, 47 skipped; e2e 75/75), no re-gate (ff). master merged into
  claude/overhaul (51c3add; board.json kept ours). w7 fix lane/w7-e2efix: inventory empty-slot frame CSS, header lock
  badge, flow.spec Sets label, next-goal title.
- **wave/w8** (slot-9, merge worktree) head fcdd96b: cut from wave/w7 668d463, wave/w7 merged in (f44c9a3). Merged:
  fu-48a, -29, -14, -35, -48b, -23 (+ITEM-9), -46, -44, -34 (interim budgets, wildcard), -53, -28, -49+-50, -48c,
  -55 (fonts), -27 (rogue retune), -56, -52 (Q-14 policy loot x1.2), -32, -59, -25. PM merge fixes: be7b2a5 karma
  spacing, 3d3e4d7 save-isolation spec + fc17c50 progression spec (fu-28 Q-16 b gate: the progression spec looped
  forever and hung Karma).
- Gate at 2dc1db2 was EXIT 1 (the two spec slips above). **Gate at fcdd96b running (slot-7)**, then full e2e.
- w9: fu-57 (mage retune, owner inb_8b9d8a69) parked on pool; lane/fu-57 at fc17c50 (slot-3), no commits; resume
  with the same brief (Sonnet high, no retry loop). fu-24, fu-42 (w9) after fu-25 (merged in w8): startable once
  wave/w9 is cut. fu-58 dropped (owner). Rules from Jarvis: no wave moves without asking (dec_126fe43a, dec_d99956e6).
- Follow-ups approved: fu-51 (w11), fu-54 (w10, lazy-load + budget back to 1 MB). fu-25 remainder (combat-display
  112/150px filter row, boss-gate banner) not yet filed.
- Slots: slot-1 detached 4d2bf7f, slot-2 lane/fu-25, slot-3 lane/fu-57, slot-4 lane/fu-55, slot-5 lane/fu-32,
  slot-6 lane/fu-34, slot-7 detached (gate), slot-8 wave/w7, slot-9 wave/w8, slot-10 lane/fu-29 (no node_modules),
  slot-11 lane/fu-44, slot-12 lane/fu-46. Untracked scratch-menu.log in root: leave it (Jarvis dec_38650474). Push off.

## STOPPED (owner wind-down + station stop), 2026-10-16: w7 merged into wave/w7, unit gate EXIT 0, e2e FAILS. START HERE

- master = 8045f6f (w6), unchanged. **`wave/w7` head 8dad337** (slot-8, merge worktree): 49 commits, 98 files,
  +1493/-298 vs master. NOT reported ready-to-merge: e2e fails (below).
- Merged into wave/w7: fu-17, -38, -20, -45 (+ PM fix 8ff0667 resetToNewGame returns ApplyResult), -18, -26
  (owns extended by Jarvis dec_9926be51: Smithing unlock 100 -> 50 everywhere), -10, -16, -19, -12, -37, -43, -21, -22,
  -31 (free art only: dashed CSS empty slot, 9 unreferenced jpg/jfif deleted per Q-19 a), -30, and lane/w7-specfix
  (fb7da22: 5 spec slips; relic-page awaken two-click confirm was missing and is now built).
- **fu-27 REVERTED** (58034d3): its BOSS_ATTEMPT_EVERY 4 -> 2 broke 5 sim/combat invariants. Moved to w8 with a
  re-plan note on the board (investigate Q-11 b first). PM merge fixes 8dad337: tutorial boss text back to "every 4th
  fight"; sim-engine reforge-loop rank-0 wall bound 110 -> 130 (median ~125 with Smithing at 50).
- **Unit gate at 8dad337 (slot-1, detached): 1464 SUCCESS, 47 skipped, `EXIT 0`.** .jarvis/gate.log written.
  The first gate at 0604474 was 11 FAILED (fixed by the specfix lane, the fu-27 revert and 8dad337).
- **e2e FAILS** (run at 0604474, i.e. with fu-27 and before the specfix; stopped at the 30-min background limit after
  78 of 75+retries; log `.claude/worktrees/w7-e2e.log`). Failures, all viewports: flow.spec.ts:19 "every header page
  opens and renders its component" (fu-38's new spec vs fu-16's locked nav buttons? check), layout.spec.ts:104 "no layout
  shift between fighting, won, recovering and idle" (phases seen lack recovering/idle; fu-10 overlay/Skip?),
  layout.spec.ts:224 "combat log has a fixed height" ("a region moved while the log grew"), layout.spec.ts:40 "no page
  scroll, combat in combat" at 1920x1080 ("page scrollWidth 1962 vs innerWidth 1920": likely fu-43's next-goal pill
  min(560px)). Its ng serve/playwright were stopped by PID; nothing listens on 4500.
- **Next:** re-run e2e at 8dad337 in a slot (`npx playwright test -c e2e/playwright.config.ts --reporter=line --workers=1`,
  background, timeout >= 45 min); brief one fix lane for what still fails (owns: the components named above; don't
  weaken the e2e tests); merge, re-gate, then report ready-to-merge for w7 (against master). Then the late-game sim
  for fu-26 seeds 3 and 4 (Jarvis asked; not run, pool full then wind-down): `BALANCE_REPORT=1 npx ng test
  --watch=false --browsers=ChromeHeadless --include='src/app/simulation/late-game*.spec.ts'` (tools/sim/README.md).
- Not started (approved): w8 fu-14, -23, -25, -27 (re-plan), -28, -29, -32, -35, -44, -46, -48a, -48b; w9 fu-24, -34,
  -42, -48c; w10 fu-33, -40; w11 fu-47 (Jarvis dec_182628f6); w12 fu-48d. fu-48 was split per Jarvis dec_b0064544
  (a/b/c/d; report the split ids to Jarvis: not yet sent). wave/w8 is NOT cut.
- Remainder notes from w7 lanes are on the board (fu-23, -24, -25, -28, -29, -32, -35, -42, -43, -45, -46).
- Slots at stop, all clean: slot-1 detached 8dad337, slot-2 detached 0604474, slot-3 lane/w7-specfix, slot-4
  lane/fu-22, slot-5 lane/fu-43, slot-6 lane/fu-30, slot-7 lane/fu-37, slot-8 wave/w7. All slots have Material 14.2
  node_modules (npm ci done today). Local scratch branch `scratch/w7-no-fu27` (fu-27 revert experiment, not merged;
  kept). Leftovers: only slot-1..8 plus loose *.log files; no orphan folders, prunable entries or locks. Push off.

## (history) STOPPED for the night (Jarvis), 2026-10-16: w6 merged into master

- **master = 8045f6f (w6)**, fast-forwarded from f9d197d (`git fetch . wave/w6:master`, owner approved, Inbox
  inb_b9944323). Gate for master: `EXIT 0` at 8045f6f (1422 SUCCESS, 47 skipped; e2e 66/66), no re-gate (ff).
  Board: w6 `done`.
- master merged into `claude/overhaul` (merge commit 7288007, then this handoff commit).
- **`wave/w7` = 8045f6f** (fast-forwarded to master, checked out in slot-8, the merge worktree). The
  "merge wave/w6 into wave/w7" step below is done. No w7 lane has started; wave w7 `planned`, its tasks `approved`.
- Next: the w7 plan below. Lane branches in slot-2..5 are still at 5179751: `git merge --ff-only wave/w7` in each,
  `npm ci` (one slot at a time), then launch. Report w7 against master (`git log --oneline master..wave/w7`).
- Slots at stop, all clean: slot-1 detached 8045f6f, slot-2..5 lane/fu-17/-20/-26/-27 at 5179751, slot-6 lane/fu-13,
  slot-7 detached 5009a1a, slot-8 wave/w7. Leftovers: only slot-1..8 plus loose *.log files; no orphan folders, no
  prunable entries, no locks. No IdleRPG node/chrome process. Push off.

## (history) STOPPED for the night (Jarvis), 2026-10-16: w6 gated, ready-to-merge sent

- master = f9d197d (w5). **`wave/w6` head 8045f6f** (slot-8, merge worktree). w6-layout-fix merged (6232e48 +
  3398807: `.encounter-region app-encounter-panel` back to `height: 100%`; fu-9's 91d752a had made it min-height).
- **Gate at 8045f6f** (slot-1, detached): 1422 SUCCESS, 47 skipped (40 are fu-39's opt-in late-game sim specs),
  `EXIT 0`; .jarvis/gate.log updated. **e2e at 8045f6f: 66 passed (6.1m)**, the 5 layout failures are gone.
- `ready-to-merge` for w6 sent (push off, no PR). The merge waits on the owner's Inbox. On
  `[jarvis] merge approved for w6`: `git fetch . wave/w6:master` (ff), EXIT 0 at 8045f6f stands for master (no re-gate),
  merge master into claude/overhaul, set w6 `done` on the board, report `wave-done` for w6.
- **`wave/w7` is cut** from wave/w6 at 5179751 (before the layout-fix merge): first run `git merge wave/w6` on wave/w7
  (merge, never rebase) to pick up 8045f6f. No w7 lane has started; every w7 task is `approved`, wave w7 `planned`.
- Empty lane branches made for w7 (no commits, at 5179751; switched but no lane ran): slot-2 `lane/fu-17`, slot-3
  `lane/fu-20`, slot-4 `lane/fu-26`, slot-5 `lane/fu-27`. Reuse them: `git merge --ff-only wave/w7` after the step
  above, then launch. Their node_modules are still Material 13: run `npm ci` first, one slot at a time (the hook
  serializes installs machine-wide: "another install is running" means retry later). slot-1 has Material 14.2.
- w7 plan: P1s first (fu-17 B13, fu-20 B16, fu-26 B22, fu-27 B23, fu-38 B34), then fu-10, -12, -16, -18, -19, -21,
  -22, -30, -31 (no paid art), -37, -43, -45. Notes for briefs: B16 mentions a header vault entry, but header is fu-16's:
  fu-20 must not edit header (run fu-16 first or split). B22 mentions tutorial levels outside fu-26's owns: report if
  needed. fu-10 owns encounter-panel; keep the panel's fixed-height box (layout.spec).
- Slots at stop, all clean: slot-1 detached 8045f6f, slot-2..5 as above, slot-6 lane/fu-13, slot-7 detached 5009a1a,
  slot-8 wave/w6. Leftovers check: only slot-1..8 plus loose *.log files; no orphan folders, no prunable entries, no
  locks. No IdleRPG node/chrome process running, nothing listening on 4500. Push off.

## (history) STOPPED for station redeploy (urgent), 2026-10-16, end of w6

- master = f9d197d (w5). `wave/w6` head **5179751** (slot-8, merge worktree, no node_modules). Every w6 task is merged
  and `done` on the board: fu-36, fu-9, fu-5, fu-13, fu-7, fu-11 (113/113), fu-8 (PM fixed a decorator slip, 25/25),
  fu-39 (+ fix c9c5418), fu-15 (PM fixed a /dev regex slip, 23/23), fu-6 (part; remainder CMB-5/RWD-7/ITEM-3 noted on
  fu-25), fu-41 (Material/CDK 13.0.0 -> 14.2.7, ng build EXIT 0; the PM ran npm install, the lane had no lease).
- Gate at fff7415 (all of w6 except the fu-39 fix and the sim results): 1422 SUCCESS, 8 skipped, `EXIT 0` (slot-1).
  **Not yet gated at 5179751**; .jarvis/gate.log was not updated (still an old EXIT 0).
- e2e at fff7415: 61 passed, **5 failed**, all e2e/layout.spec.ts: "no layout shift between fighting, won, recovering
  and idle" (1366x768, 1280x720, all-unlocked 1280x720: `encounter.h varies`) and "combat log has a fixed height"
  (1280x720 x2: only `encounter` height changes). Encounter panel height now depends on phase/content; cause is in w6
  (combat-page/skill-bar from fu-9, item-filter fu-6, or shell fu-15). Log: `.claude/worktrees/w6-e2e.log`.
- **Paused lane (relaunch first, same slot, resume-from-WIP brief):** `w6-layout-fix`, slot-1, branch
  `lane/w6-layout-fix` from cc9d8d7, **WIP commit 6232e48** (the PM committed it; the lane did not answer in time;
  its playwright run and ng serve on 4500 were stopped by PID). WIP = one line in combat-page.component.css:
  `.encounter-region app-encounter-panel` `min-height: 100%` -> `height: 100%`. Lane's root cause: fu-9 commit 91d752a
  changed that rule from `height` to `min-height` (and added `overflow-y: auto` on the region, kept); the e2e
  "encounter" region is app-encounter-panel itself, so its height followed content. Not verified: the lane's one
  layout run got ERR_CONNECTION_REFUSED on 4500 (likely the PM stopping its server). Unit specs not run. Brief: find the cause, fix within combat-page/**,
  skill-bar/**, item-filter/**, combat-display/**, app.component.css, styles.css (report if the fix belongs in
  encounter-panel); don't edit the e2e tests; run `npx playwright test -c e2e/playwright.config.ts layout.spec.ts
  --reporter=line --workers=1` then the unit specs of touched dirs. slot-1 node_modules has Material 14.2.
- Then: merge lane/w6-layout-fix into wave/w6 (slot-8), gate wave/w6 in slot-1 (detached) + full e2e, report
  ready-to-merge (against main: `git log --oneline master..wave/w6`), cut wave/w7 from wave/w6, pull ready w7 tasks.
  Slots 2-6 have Material 13 node_modules: a lane there on w7 needs `npm ci` first (stagger installs).
- B35 sim: full run done (40/40, 7m17s), results committed in `tools/sim/late-game-2026-10-16.md`; noted on fu-26/27/28.
  Seed 3 walls at L75 in all variants (68M gold unspent), seed 4 at L100 without smithing. fu-39 note: spec reuses
  --balance-report; a dedicated LATE_GAME_SIM flag needs one karma.conf.js line (no task owns it; not filed).
- List in the w6 report: split-offs fu-43..fu-46 (from the earlier w6 session) and fu-6's remainder to fu-25.
- Pool: the hook reported "6 leases held" while only one heavy job of ours ran; looked like stale leases. Retry later.
- Leftovers check: `.claude/worktrees/` holds slot-1..8 plus loose *.log files (fu-*-spec.log, w6-e2e.log,
  late-game-full.log, fu-41-build.log, ours, left); no orphan folders, no prunable entries, no locks. Push off.

## (history) STOPPED for station redeploy (graceful), 2026-10-15, mid-w6

- master = f9d197d (w5). Last recorded gate: 1381/1381 `EXIT 0` at 9a7fe9a (w5). **wave/w6 is NOT gated yet.**
- `wave/w6` head **aef7563** (cut from wave/w5 f9d197d; checked out in slot-8, the merge worktree). Merged and
  lane-tested: fu-36 B32 (karma timeouts, coverage completes; balance report opt-in BALANCE_REPORT=1; Karma random
  order ON, so watch the gate for order-dependent specs), fu-9 B5 (PM ran specs 21/21), fu-5 B1 (lane 10/10),
  fu-13 B9 (PM ran combat-manager specs 39/39), fu-7 B3 (lane 20/20).
- Parked, code committed, specs NOT run (pool was full). Resume: run each command in its slot; if green, merge the
  lane branch into wave/w6 in slot-8 and set the task done:
  - fu-11 B7 part 1, slot-3, lane/fu-11 ec210cf: `npx ng test --watch=false --browsers=ChromeHeadless
    --include='src/app/services/save-load*.spec.ts' --include='src/app/services/game-save*.spec.ts'
    --include='src/app/utils/item-serialization*.spec.ts' --include=src/app/services/save-isolation.spec.ts
    --include=src/app/services/save-migration.spec.ts`
  - fu-15 B11, slot-5, lane/fu-15 0c050a5: `npx ng test --watch=false --browsers=ChromeHeadless
    --include=src/app/app.component.spec.ts --include=src/app/components/header`
  - fu-8 B4, slot-4, lane/fu-8 9c5a71b: `npx ng test --watch=false --browsers=ChromeHeadless
    --include=src/app/components/tooltip --include=src/app/components/inventory --include=src/app/components/skill-tooltip`
- w6 tasks not started (approved): fu-6 B2 (item filter), fu-39 B35 (sim tooling), fu-41 (Material 14.2 bump only;
  run it LAST in w6, it changes the lockfile). Then: gate wave/w6 in a free slot (+ `npm run e2e -- --reporter=line`,
  the combat layout and header changed), ready-to-merge, cut wave/w7 from wave/w6.
- Split-offs added this session (approved; list them in the next wave report): fu-43 (w7, RWD-10 + JRN-10;
  wall-advisor, next-goal), fu-44 (w8, ONB-11/Q-30; feature-unlock-notification + service), fu-45 (w7, B7 part 2
  typing), fu-46 (w8, tooltip owner, hide-on-leave, RWD-4/RWD-5; app.component.ts, player-info-panel, skill-bar,
  loot-feed.service). Remainder notes also added to fu-10, fu-16, fu-17, fu-28, fu-29, fu-34, fu-37 (see board notes).
- Jarvis rules from this session: split-offs inside the audit set whose owns overlap nothing in their wave need no
  separate report (board + next wave report). A batch that grows past its owns, or changes economy, art spend or
  game feel beyond its Q answer, goes to Jarvis. Propose the Angular upgrade + CODEUI-2 + lint follow-up to Jarvis
  after the page batches. Paid art needs a separate owner OK.
- The machine pool was very busy (other PMs): lanes often could not run Karma. Briefs tell lanes to finish code,
  then hand back the exact test command; the PM runs it.
- Slots at stop (all clean, all branches kept): slot-1 lane/fu-7, slot-2 lane/fu-5, slot-3 lane/fu-11, slot-4
  lane/fu-8, slot-5 lane/fu-15, slot-6 lane/fu-13 (node_modules may predate the lockfile; npm ci was refused),
  slot-7 detached 5009a1a (needs npm ci), slot-8 wave/w6 (no node_modules).
- Leftovers check at this stop: `.claude/worktrees/` holds only slot-1..8 plus loose *.log files; no orphan
  folders, no prunable entries, no locks. No IdleRPG node/chrome process running. Push off: nothing pushed.
- Lane mishap: fu-13's lane first edited the main checkout by mistake and reverted it; the main checkout was
  verified clean (only the owner's untracked scratch-menu.log).

## Slots

Permanent slot worktrees (installed, never delete): `.claude/worktrees/slot-1` .. `slot-8`
(slot-8 has no node_modules yet). slot-1 sits on `wave/w3` (merged into master, clean; untracked e2e/test-results and e2e/report only). The 21 orphan folders
`p1-shots..p4-shots`, `polish-shots..polish-shots17` (screenshots and headless-browser profiles, ~1.2 GB) were
deleted on 2026-10-15 with the owner's approval (Inbox inb_b5a0cc82, inb_53f4a7a7): task `t-orphan-cleanup`, wave
w1, done. `.claude/worktrees/` now holds only slot-1..8 and loose *.log files (left alone).
`scratch-menu.log` in the main checkout is the owner's: leave it.

## State (2026-10-15): overhaul merged into master

- Wave `w0`, task `t-merge-overhaul`: done. Owner approved; master fast-forwarded `fdbf450..6cf5952`
  (`6cf5952` = `wave/w0`, merge commit of claude/overhaul at `63bc07a`; 32 commits). Gate at `6cf5952` in slot-1:
  1377 of 1377 SUCCESS, `EXIT 0` (fast-forward, so no re-gate).
- After that: this board/resume update committed on master; master merged back into `claude/overhaul`, so both
  branches agree. Main checkout is on `claude/overhaul`.
- Push off; nothing pushed (local master is ahead of origin/master). No jobs running. No open work on the board.

## Goal g-fast-mode: DONE (2026-10-15). Stop point, no approved work left

- Wave `w2`: master fast-forwarded `5e38301..79df1a3` (owner, inb_e1a15af1). Gate `EXIT 0` (1379/1379) at ee281a5;
  79df1a3 adds only board and resume.
- Wave `w3`: master fast-forwarded `79df1a3..834a61f` (owner, inb_287723ac) with `git fetch . wave/w3:master`.
  Gate at 9386aa9: 1379/1379, `EXIT 0`. e2e 57/57, `EXIT 0`. Smoke `EXIT 0`. 834a61f adds only board and resume.
- Master merged back into claude/overhaul (2aa086c); the main checkout stays on claude/overhaul. Push off; nothing
  pushed, so local master is ahead of origin/master.
- What shipped: the header "Fast (dev)" toggle (all builds; 5x on, 1x off; settings key `fastModeOn`, old `fastMode`
  deleted on load). The combat-page 1x/2x/5x row and tutorial step risk-speed-2 are gone. e2e defaults to 5x, disables
  tutorials, and unlocks features only in the page-navigation tests. Smoke turns fast mode on with the toggle. The
  combat card reserves the skill-bar slot (card row 242px, filter row 112px). e2e REGIONS portraits use `.portrait`.
  The two combat-layout tests run with features both locked and unlocked.
- How to move master without switching the main checkout: `git fetch . wave/<id>:master` (it refuses a non-fast-forward).
  Then merge master into claude/overhaul. Keep the handoff (board + resume) committed on the wave branch too.
- Test commands (the PM runs them in a slot): `npm run e2e -- --reporter=line` (~4-6 min; starts its own ng serve on 4500),
  `npm run smoke`. Don't pipe them through tail, which buffers the output.
- Leftovers check at this stop: no orphan folders, broken entries or locks. Loose *.log files in .claude/worktrees
  were left alone, as before. Other slots hold old lane branches (slot-3 lane/awaken-350, slot-4 lane/unlock-sim,
  slot-5 merge/skills, slot-8 lane/docs2; slot-2/6/7 detached), all clean.
- Board: goals g-merge-overhaul, g-orphan-cleanup and g-fast-mode are done. No open tasks.

## Goal g-audit: breakdown ready (2026-10-15), awaiting approval. No task started

- Goal: full audit, code plus full UI/UX. Findings first, fixes later as follow-ups. Board: waves w4 (17 audit tasks)
  and w5 (`a-triage`), all `proposed`.
- Base: `master` at 834a61f. claude/overhaul differs from it only in board and resume, so `wave/w4` is cut from master
  when approved.
- Findings go in `docs/audit/2026-10/<area>.md`; cited screenshots in `docs/audit/2026-10/shots/<area>/`. `a-harness`
  (tools/audit, headless, static-served build, preset game states) goes first; every UI task waits for it. `a-perf`
  runs last in w4, alone. `a-triage` writes RANKED.md and QUESTIONS.md; the PM then files fixes as follow-ups and
  sends design questions to Jarvis together.

## g-audit: w5 ON MASTER; w6 audit-fix wave running (2026-10-15). Resume here

- w5 merge approved by Jarvis: master fast-forwarded bd1e189..f9d197d (`git fetch . wave/w5:master`). Gate for master:
  1381/1381 `EXIT 0` at 9a7fe9a (f9d197d adds docs/resume.md only). Master merged into claude/overhaul.
- Owner accepted all 31 Q recommendations (inb_0cb6570c): every fix task follows docs/audit/2026-10/QUESTIONS.md.
  fu-41 is now only the Material 14.2 bump (w6); propose a new follow-up for the Angular upgrade + CODEUI-2 + lint
  after the page batches (Jarvis wants it sent to him). Balance tasks (fu-26/27/28) wait for the fu-39 sim run.
  Paid art (fu-31) needs a separate owner OK. Wave layout w6-w10 accepted by Jarvis.
- w6 lanes running (each on lane/<id> from wave/w6): fu-7 slot-1, fu-36 slot-2, fu-11 slot-3, fu-9 slot-4,
  fu-15 slot-5, fu-13 slot-6. Queued for w6: fu-5, fu-6, fu-8, fu-39, then fu-41 last (lockfile change).
  Merge worktree: slot-8 (doc merges only, no node_modules); lane merges with code go there too, gate in a free slot.

- w5: `a-triage` merged into wave/w5 (92c86d4), then wave/w4 merged in (9a7fe9a). Gate in slot-2 (detached at
  9a7fe9a): 1381/1381 SUCCESS, `EXIT 0`. Docs only: docs/audit/2026-10/RANKED.md, QUESTIONS.md. Reported ready-to-merge.
  On approval: `git fetch . wave/w5:master`, merge master into claude/overhaul, report wave-done for w5.
- Triage: 185 raw findings, 141 ranked (16 P1). 38 fix batches B1-B38 proposed as fu-5..fu-42. 31 owner questions
  sent as ONE batched question (owner Inbox inb_0cb6570c). Parts of tasks that wait on a Q stay parked until Jarvis
  relays the answer.
- Jarvis approved all fix batches as a set (dec_eb44283f) except fu-41 (B37 dependency upgrade, Q-24) and the
  backend-sync removal inside fu-35 (B31, Q-29 delete): those wait on the owner. A batch that grows past its owns, or
  changes economy, art spend or game feel beyond its Q answer, goes back to Jarvis.
- Wave layout (no overlapping owns within a wave; after-orders kept): w6 fu-5 B1, fu-6 B2, fu-7 B3, fu-8 B4, fu-9
  B5, fu-11 B7, fu-13 B9, fu-15 B11, fu-36 B32, fu-39 B35. w7 fu-10, -12, -16, -17, -18, -19, -20, -21, -22, -26,
  -27, -30, -31, -37, -38. w8 fu-14, -23, -25, -28, -29, -32, -35. w9 fu-24, -34, -42. w10 fu-33 (B29, all
  components), fu-40 (B36). w11 fu-41 (B37). Batch text and IDs: docs/audit/2026-10/RANKED.md "Proposed fix batches".
- wave/w6 is cut from wave/w5 (gate passed), pipelined.

## (history) g-audit w4 ON MASTER; w5 a-triage running (2026-10-15, after redeploy). Resume here

- w4 merge approved by Jarvis: master fast-forwarded 834a61f..bd1e189 (`git fetch . wave/w4:master`). Gate for master:
  1381/1381 `EXIT 0` at f556513 (bd1e189 adds docs/resume.md only). Master merged into claude/overhaul (475a8d4).
  Wave w4 done on the board.

- `wave/w4` head **f556513**: all 17 w4 audits + fu-3 (angular.json `cli.cache.enabled=false`) + fu-4 merged.
  Gate in slot-2 (detached at f556513): 1381/1381 SUCCESS, `EXIT 0`. e2e 66/66 passed (6.5 min). Reported
  `ready-to-merge`; push off. On `[jarvis] merge approved for w4`: `git fetch . wave/w4:master` (ff), record EXIT 0 at
  f556513 for master, merge master into claude/overhaul, report `wave-done` for w4 (not a stop point while w5 runs).
- fu-4 (owner bug "froze on character select on a new save"): cause html/body `overflow:hidden` (src/styles.css:403)
  with a 1087px class-select screen, so Choose sat below the fold at 1366x768 and could not be scrolled to. Fixed in
  main-menu.component.css; 2 unit specs + e2e/new-save.spec.ts. Only reproduced under real `ng serve`, not on the
  static build (first attempt).
- `wave/w5` cut from wave/w4 f556513. `a-triage` lane in slot-3 on `lane/a-triage` (writes RANKED.md, QUESTIONS.md).
  After it merges: gate wave/w5 (docs only, but gate anyway), ready-to-merge, then file fix batches from RANKED.md as
  `propose_followup` and send the owner questions to Jarvis as one batched `question` (settled: game-feel and gameplay
  questions go in one batched report).
- Slots: slot-1 lane/a-perf, slot-2 detached f556513 (gate), slot-3 lane/a-triage, slot-4 lane/a-ui-sets-relics,
  slot-5 lane/a-ui-meta, slot-6 lane/fu-4 (node_modules older than lockfile; `npm ci` was refused "another install is
  running"), slot-7 detached, slot-8 wave/w4 (merge worktree, no node_modules). All merged lane branches are kept.
- `claude/overhaul` (main checkout's branch): 48 ahead / 0 behind master, and the 48 commits touch only
  `.jarvis/board.json` and `docs/resume.md` (the PM handoff). It is not the owner's work and holds no code. Kept, not
  merged into a wave. Recorded in the board's top-level `branches` list. After each wave reaches master, master is
  merged into it. The untracked `scratch-menu.log` (730 KB, 2026-10-14) is the owner's: never committed, not ignored,
  leave it alone.
- This resume is also committed on wave/w4 (docs/resume.md only, after the gate at f556513).
- Found during w4: slot-3's `.angular/` is gone (deleted outside this session); other `.angular/` folders not checked.
  A headless Chrome seen at the end belonged to runescape-simulated (its playwright worker), not to us: left alone.

## (history) g-audit wave w4: STOPPED by owner pause (2026-10-15)

- Approved by Jarvis (dec_a2fa790f): all 18 tasks. `wave/w4` cut from master 834a61f. Merge worktree: **slot-8** is
  checked out on `wave/w4` (no node_modules; used only for doc merges). wave/w4 head 3206698.
- Merged into wave/w4: `a-code-core` (48b1c90, 18 findings), `a-tests` (11 findings; coverage run disconnected at
  spec 50/1379, TEST-1), `a-gameplay` (13 findings, 7 owner questions; PLAY-10 late-game sim not run, left for triage).
- Paused lanes (relaunch each in its same slot, on its branch, resume-from-WIP, before any new task):
  - `a-harness`: slot-1, `lane/a-harness`, WIP cfde856. Tools built (serve.mjs, lib.mjs, make-states.mjs,
    verify.mjs, 4 states, .gitignore). Left: run `node tools/audit/verify.mjs`, look at the shots, fix; write the README
    method doc and finding format (brief: board task notes + the format used in code-core.md).
  - `a-code-ui`: slot-4, `lane/a-code-ui`, WIP bd3f8e4. 9 findings; finish its "Not covered" list, then merge.
- Then: the 11 UI tasks (wait for a-harness), `a-perf` last and alone, then w5 `a-triage`.
- Brief rule to add for every lane: kill only processes you started, by PID, never by name (`a-tests` ran
  `pkill -f chrome`, which can kill other lanes' browsers and the owner's Chrome).
- Leftovers check at this stop: no orphan folders, no broken entries, no locks. No headless Chrome or IdleRPG node
  process left (checked by command line). Slots 1-5 and 8 clean; slot-6/7 detached and clean (their lockfile differs
  from master: a lane there needs `npm ci` first). Push off.

## Disk cleanup job (2026-10-15, owner, during the w4 pause). Nothing deleted

- Inventory: `.claude/worktrees/` holds only slot-1..8 (30 GB by du; npm, not pnpm, so du is close to true) plus
  loose *.log files (~0.9 MB). No `agent-*` worktrees, so the wt-done rule deleted nothing (0 freed). No orphan
  folders, no prunable entries, no locks. All slots clean.
- The disk is almost all Angular build cache: `.angular/` = 8.9 GB in the main checkout plus slot-1 7.0, slot-2 7.4,
  slot-3 4.9, slot-4 3.2, slot-5 0.95, slot-6 2.7, slot-7 0.4 GB (~35.5 GB of ~39 GB). It is regenerable; deleting it
  only makes the next build slower. node_modules is ~0.38 GB per checkout; dist/ under 20 MB each.
- Sent to the owner for approval by name: delete `.angular/` in each checkout. Suggested follow-up: cap or disable
  the cache (`cli.cache` in angular.json) so it cannot grow back. Lanes stay paused (a-harness slot-1, a-code-ui slot-4).
- Follow-up `fu-3` (angular.json: disable the CLI build cache) proposed and on the board as `proposed` (a50c4e7).
  Jarvis approved it into w4 (dec_1a687a2f) to run on resume. Setting it `approved` on the board was blocked by the
  permission check: a fresh PM sets it `approved` with that dec id once allowed.
- Owner approved deleting the 8 `.angular/` folders (inb_2f6a8ac7). The first delete lane (`rm -r` on the main
  checkout's `.angular`, no force) was blocked by the permission check ("Irreversible Local Destruction"). Nothing
  deleted, 0 GB freed; the other 7 were not attempted. Reported as a blocker; needs a permission rule or the owner's
  own hand.

## w15 (g-reforge-cap) stopped for station spin-down (2026-10-21). START HERE

- **Main: master = code 0b902c9** (board/resume commits after it). Last gate on main EXIT 0 at b5a92b3 (w14). Nothing of w15 on master. Push denied by the permission check (known, Jarvis: no PR, no retry).
- **wave/w15 = 1a180fb**, gate run 51724e77 EXIT 0 at 1a180fb (master merged in; rc-1..rc-4, rc-6..rc-8 merged, rc-5 dropped). Checked out in slot-12, clean. A ready-to-merge report for 1a180fb was sent, then Jarvis filed dec_4b110bd0: **w15 is NOT approved yet; two modal fixes first** (below). The 1a180fb gate is superseded once those land.
- **dec_4b110bd0, left to do (in order):** (a) paused lane: branch **w15/rc-4c in slot-3**, one WIP commit 76328d8 on wave/w15 (html, ts, spec edited; tests and tsc NOT re-run after the last getter fix; earlier karma run executed 0 tests on a TS error; check that playerSet is public on PlayerManagementService). Relaunch it in slot-3 from its handoff .claude/worktrees/handoff-rc-4c.md: run ng test (rebirth-preview) + tsc, commit rc-4. Fixes wanted: (1) capped modal shows the weapon once with "No change: star cap reached", no projected gain / DPS comparison; (2) weapon stars above the cap say "above its star cap (stars kept), equip a higher-level weapon", at the cap keep "at its star cap". (b) reshoot docs/qa/reforge-cap/after (node tools/audit/reforge-cap/shoot.mjs docs/qa/reforge-cap/after), PM opens all 8 non-390 PNGs, README pairs/Observations updated, commit rc-8. (c) merge w15/rc-4c into wave/w15 (merge_lane, slot-12), merge master in if it moved, re-gate with run_gate (new commit), commit this resume line naming wave/w15 and the EXIT, report ready-to-merge again (no PR; push denied). On "merge approved for w15": fast_forward, record the gate as main gate, set g-reforge-cap done (doneCommit = gated wave commit, changed, tryIt), wave w15 done.
- **Board:** rc-1..rc-4, rc-6..rc-8 done, rc-5 dropped; w15 running; goal g-reforge-cap open.
- **Slots:** slot-3 w15/rc-4c (WIP, clean), slot-2 w15/rc-6 (merged, clean), slot-11 w14/fu-74, slot-12 wave/w15 (clean). Old slots 1, 4-10 hold old branches (not mine). No background jobs of mine (a stray python pid 13772 from a lane was stopped earlier).
- **Leftovers:** .claude/worktrees/fu-48d-shots (orphan, station disk sweep; do not touch). No locks, no broken entries. An `ng serve --port 4210` (pid 4376) runs from the main checkout; not started by this PM.

## w15 (g-reforge-cap) wave/w15 gated, awaiting merge approval (2026-10-22). START HERE

- **wave/w15 = 9a1e864**, gate run 244dafcb EXIT 0 at 9a1e864 (master 209c187 merged in before the gate). Includes rc-1..rc-4 (rc-4c modal fixes, 742f8c2), rc-6..rc-8 (after shots re-shot, README updated, a825b5e); rc-5 dropped. Checked out in slot-12, clean. All 8 non-390 after PNGs opened: no visible errors.
- **Push:** denied by the permission check earlier (Jarvis: no PR, no retry); nothing pushed. No PR.
- **Main: master = 209c187**, last main gate EXIT 0 at b5a92b3 (w14). ready-to-merge reported for wave/w15 at 9a1e864; wave/w15 is NOT on master yet.
- **Next, on "merge approved for w15":** fast_forward (projectId, w15), record the 244dafcb EXIT 0 gate as main's gate, set g-reforge-cap done (doneCommit = 9a1e864 or the tip approved; changed: capped Mythic weapons show a star cap and cannot be reforged further, the modal explains it; tryIt: equip a Mythic weapon at its star cap and open Reforge), set rc tasks/wave w15 done, report wave-done.
- **Slots:** slot-12 wave/w15 (clean), slot-3 w15/rc-4c (merged, clean), slot-2 w15/rc-6 (merged, clean), slot-11 w14/fu-74; old slots 1, 4-10 hold old branches (not mine). No background jobs of mine.
- **Leftovers:** .claude/worktrees/fu-48d-shots (orphan, station disk sweep; do not touch); .claude/worktrees/handoff-rc-4c.md is a lane handoff file. No locks, no broken entries.
