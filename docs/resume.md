# Resume (PM handoff)

Read this first. Project: IdleRPG (Angular 22 on master since w23). Main branch: `master`; the main checkout stays on it (owner, 21 Oct).
Gate: `npm test -- --watch=false` (Karma, ChromeHeadless, singleRun; since dc-9 its `pretest` runs `ng lint` first), run only via run_gate (projectId 5f728de4-0d87-4abc-b49f-7c83d5d8ddc2) in a slot worktree whose node_modules match the commit (gate does not install). When fu-254 lands Jarvis sets it to `npm run gate`.

## w58 on master (02774ef, gate 8dd93927 EXIT 0 at 6b06469); wave/w59 running. 2026-12-12. START HERE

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
