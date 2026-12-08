# Resume (PM handoff)

Read this first. Project: IdleRPG (Angular 22 on master since w23). Main branch: `master`; the main checkout stays on it (owner, 21 Oct).
Gate: `npm test -- --watch=false` (Karma, ChromeHeadless, singleRun), run only via run_gate in a slot worktree whose node_modules match the commit (gate does not install).

## w26 + w27 gated, one batched merge card (dec_86f31653), 2026-12-08. START HERE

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
