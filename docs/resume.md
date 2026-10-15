# Resume (PM handoff)

Read this first. Project: IdleRPG (Angular 14). Main branch: `master`. Work branch: `claude/overhaul`.
Gate: `npm test -- --watch=false` (Karma, ChromeHeadless, singleRun), run only in a slot worktree.

## Slots

Permanent slot worktrees (installed, never delete): `.claude/worktrees/slot-1` .. `slot-8`
(slot-8 has no node_modules yet). Leave the 21 orphan folders `p1-shots..p4-shots`, `polish-shots..polish-shots17`
in `.claude/worktrees/` alone (owner, 2026-10-15). `scratch-menu.log` in the main checkout is the owner's: leave it.

## Current job (2026-10-15): merge claude/overhaul into master

- Wave `w0`, task `t-merge-overhaul`. Divergence: claude/overhaul has 31 commits not on master; master has 2
  (`ec583fc`, `fdbf450`, earlier merges of claude/overhaul, tree-identical to merge base `0a4cc13`). So a merge commit,
  not a fast-forward.
- Proof: branch `wave/w0` cut from master in `slot-1`, `git merge --no-ff claude/overhaul`, gate there.
- State: in progress. Master not moved. Push off.
