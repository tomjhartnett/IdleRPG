# Resume (PM handoff)

Read this first. Project: IdleRPG (Angular 22 on master since w23). Main branch: `master`; the main checkout stays on it (owner, 21 Oct).
Gate: `npm test -- --watch=false` (Karma, ChromeHeadless, singleRun), run only via run_gate in a slot worktree whose node_modules match the commit (gate does not install).

## w33 gated; w26+w27 (inb_74069110), w28, w29, w30, w31 and w32 wait on the owner; w34 next, 2026-12-08. START HERE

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
