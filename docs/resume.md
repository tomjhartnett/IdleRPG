# Resume (PM handoff)

Read this first. Project: IdleRPG (Angular 14). Main branch: `master`. Work branch: `claude/overhaul`.
Gate: `npm test -- --watch=false` (Karma, ChromeHeadless, singleRun), run only in a slot worktree. It writes no log
itself: the PM copies its output to `.jarvis/gate.log` ending `EXIT <code>` and appends a line to
`.jarvis/gate-history.log` (both git-ignored).

## Slots

Permanent slot worktrees (installed, never delete): `.claude/worktrees/slot-1` .. `slot-8`
(slot-8 has no node_modules yet). slot-1 sits on `wave/w0` (merged, clean). The 21 orphan folders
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

## Goal g-fast-mode (2026-10-15)

- Wave `w2` (t-fast-toggle, t-fast-tests; fu-1 folded in): `wave/w2` at `ee281a5`, cut from master `5e38301`.
  Gate in slot-1 at ee281a5: 1379/1379, `EXIT 0`. e2e: 50/51, `E2E_EXIT 1`; the one failure is the long-bounty test at
  1920x1080, which then passed 12 of 12 on repeat. Smoke: PASSED, `EXIT 0`. Reported ready-to-merge; waiting for the owner's merge approval.
  On approval: `git merge --ff-only wave/w2` on master, record the gate at ee281a5 for master, report wave-done.
- Wave `w3` (fu-2, approved): combat-layout app fix (portrait collapse at 5x; shift when features are unlocked).
  Owns combat-display/**, combat-page/**, e2e/layout.spec.ts, e2e/helpers.ts. Cut `wave/w3` from `wave/w2`.
- Decisions so far: Fast (dev) toggle in all builds, 2x dropped, new settings key `fastModeOn`, tutorial step
  risk-speed-2 dropped, e2e unlocks features only in the page-navigation tests.
- Test commands (PM runs them, in a slot): `npm run e2e -- --reporter=line` (~4 min, starts its own ng serve on 4500),
  `npm run smoke`. Don't pipe through tail (that buffers all output until the end).
