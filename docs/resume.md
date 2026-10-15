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

## Next: goal g-fast-mode (breakdown ready 2026-10-15, awaiting owner approval)

Wave `w2` (planned): `t-fast-toggle` (header toggle, combat-page speed row removed, legacy setting ignored), then
`t-fast-tests` (e2e/smoke default to fast; branches from the t-fast-toggle lane after its gate). Cut `wave/w2` from
`master`. Findings behind it: speed defaults to 1x; 1x/2x/5x buttons on the combat page are open to every player in
every build; startup applies saved `settings.fastMode` (5x), and pre-fix saves stored that field inverted with no
migration, so an old "fast off" save starts at 5x. Nothing in the UI sets fastMode now (`toggleFastMode` has no
callers). 1000x Turbo is dev-only.
