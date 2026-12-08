# Resume (PM handoff)

Read this first. Project: IdleRPG (Angular 22 on master since w23). Main branch: `master`; the main checkout stays on it (owner, 21 Oct).
Gate: `npm test -- --watch=false` (Karma, ChromeHeadless, singleRun), run only via run_gate in a slot worktree whose node_modules match the commit (gate does not install).

## w30 gated; w26+w27 (inb_74069110), w28 and w29 wait on the owner; w31 running, 2026-12-08. START HERE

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
