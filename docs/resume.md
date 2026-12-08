# Resume (PM handoff)

Read this first. Project: IdleRPG (Angular 22 on master since w23). Main branch: `master`; the main checkout stays on it (owner, 21 Oct).
Gate: `npm test -- --watch=false` (Karma, ChromeHeadless, singleRun), run only via run_gate in a slot worktree whose node_modules match the commit (gate does not install).

## w32 gated; w26+w27 (inb_74069110), w28, w29, w30 and w31 wait on the owner; w33 next, 2026-12-08. START HERE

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
