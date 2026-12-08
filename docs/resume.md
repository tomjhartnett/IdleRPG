# Resume (PM handoff)

Read this first. Project: IdleRPG (Angular 22 on master since w23). Main branch: `master`; the main checkout stays on it (owner, 21 Oct).
Gate: `npm test -- --watch=false` (Karma, ChromeHeadless, singleRun), run only via run_gate in a slot worktree whose node_modules match the commit (gate does not install).

## w28 gated; w26+w27 wait on the owner (inb_74069110), 2026-12-08. START HERE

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
