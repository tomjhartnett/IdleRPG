# Resume (PM handoff)

Read this first. Project: IdleRPG (Angular 14). Main branch: `master`. Work branch: `claude/overhaul`.
Gate: `npm test -- --watch=false` (Karma, ChromeHeadless, singleRun), run only in a slot worktree. It writes no log
itself: the PM copies its output to `.jarvis/gate.log` ending `EXIT <code>` and appends a line to
`.jarvis/gate-history.log` (both git-ignored).

## STOPPED (redeploy ccd84624, graceful), 2026-10-18: w11 six of seven merged, not gated. START HERE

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
