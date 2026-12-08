# Resume (PM handoff)

Read this first. Project: IdleRPG (Angular 22 on master since w23). Main branch: `master`; the main checkout stays on it (owner, 21 Oct).
Gate: `npm test -- --watch=false` (Karma, ChromeHeadless, singleRun), run only via run_gate in a slot worktree whose node_modules match the commit (gate does not install).

## w31 gated (re-gated after the w30 merge); w26+w27 (inb_74069110), w28, w29 and w30 wait on the owner; w32 running, 2026-12-08. START HERE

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
