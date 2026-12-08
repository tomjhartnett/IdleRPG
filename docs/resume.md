# Resume (PM handoff)

Read this first. Project: IdleRPG (Angular 22 on master since w23). Main branch: `master`; the main checkout stays on it (owner, 21 Oct).
Gate: `npm test -- --watch=false` (Karma, ChromeHeadless, singleRun), run only via run_gate in a slot worktree whose node_modules match the commit (gate does not install).

## w29 gated; w26+w27 wait on the owner (inb_74069110), w28 ready, 2026-12-08. START HERE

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
