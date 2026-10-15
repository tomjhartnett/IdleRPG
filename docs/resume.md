# Resume (PM handoff)

Read this first. Project: IdleRPG (Angular 14). Main branch: `master`. Work branch: `claude/overhaul`.
Gate: `npm test -- --watch=false` (Karma, ChromeHeadless, singleRun), run only in a slot worktree. It writes no log
itself: the PM copies its output to `.jarvis/gate.log` ending `EXIT <code>` and appends a line to
`.jarvis/gate-history.log` (both git-ignored).

## Slots

Permanent slot worktrees (installed, never delete): `.claude/worktrees/slot-1` .. `slot-8`
(slot-8 has no node_modules yet). Leave the 21 orphan folders `p1-shots..p4-shots`, `polish-shots..polish-shots17`
in `.claude/worktrees/` alone (owner, 2026-10-15). `scratch-menu.log` in the main checkout is the owner's: leave it.

## Current job (2026-10-15): merge claude/overhaul into master

- Wave `w0`, task `t-merge-overhaul`. Divergence: claude/overhaul had 31 commits not on master (71 files,
  +1985/-361); master has 2 (`ec583fc`, `fdbf450`, earlier merges of claude/overhaul, tree-identical to merge base
  `0a4cc13`). So a merge commit, not a fast-forward.
- Proven: `wave/w0` = `6cf5952` in `slot-1` (cut from master `fdbf450`, `git merge --no-ff claude/overhaul` at
  `876023e`, no conflicts, tree identical to `876023e`). Gate there: 1377 of 1377 SUCCESS, `EXIT 0`.
- State: waiting on the owner's merge approval. Master NOT moved. Push off. No jobs running.
- On `[jarvis] merge approved for w0`: in the main checkout, `git switch master` (main checkout must be clean apart
  from `scratch-menu.log`), `git merge --ff-only wave/w0`; record gate `EXIT 0` at `6cf5952` for master (no re-gate,
  it is a fast-forward); set wave w0 and the task `done`, goal `done`; commit board + this file on master; switch the
  main checkout back to `claude/overhaul` and merge master into it so the branches agree. Commit `63bc07a`+ on
  claude/overhaul (board/resume only) after `876023e` are docs, not part of the proven tree's code.
