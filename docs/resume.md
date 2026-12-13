# Resume (PM handoff)

Read this first. Project: IdleRPG (Angular 22 on master since w23). Main branch: `master`; the main checkout stays on it (owner, 21 Oct).
Gate: `npm run gate` since w59 (pregate `ng lint`, then Karma ChromeHeadless, `ng build`, `node tools/smoke/run.mjs` which builds its own dev bundle into dist/smoke), run only via run_gate (projectId 5f728de4-0d87-4abc-b49f-7c83d5d8ddc2) in a slot worktree whose node_modules match the commit (gate does not install).
## master = d72ac93 (w66..w72 all on master). 2026-12-13. START HERE

- **Main: master = d72ac93** (w72, pushed by the station). Gate for master: 8bb0abd98135254e32a525c457c74f48 EXIT 0 at 78ea5f8 (d72ac93 adds only resume docs); review rev_bf8fd3319513 pass 97.
- **Merged to master today, in order (all fast-forward, all pushed):** w67 (w66+w67) ef01470, gate 2dcc3beb EXIT 0 at afdb0f5; w68 1bb4217, gate ad6898cc EXIT 0 at 67b0746; w69 89f3ac7, gate 461808d6 EXIT 0 at d4a0260; w70 abf3ddc, gate b559a9c0 EXIT 0 at e2b0485; w71 f20438f, gate c662b028 EXIT 0 at b9dc108; w72 d72ac93, gate 8bb0abd9 EXIT 0 at 78ea5f8. Board: w66..w72 done.
- **Wave branch:** none running. No ready-to-merge waiting. No paused lanes.
- **Open goal:** g-backlog-dec (og_7beb7e9d) stays open: its only unfinished tasks are parked.
- **Approved, not started:** none.
- **Parked:** fu-246 (w68; dec_7d047d03, quiet-machine measurement; ask Jarvis for a quiet window). fu-160 (w48; waits on the owner's OK for major upgrades). Kept scratch/walk branches (no work to merge): check/* branches, walk-doc branches w48..w56, w58/fu-244-walk .. w71/fu-284-walk, w32/fu-138-fix3; empty w59/fu-254.
- **Next:** wait for Jarvis (new breakdown or wave). fu-274's "unmerged" carry flag is a checker false alarm (dec_8829917c; it is on master).
- **Slots:** slot-1 w70/fu-282 (merged; untracked `.claude/pm-scratch/backlog-2026-12-11.md`, kept); slot-2 frozen (wave/w32); slot-3 dirty by design (w28/fu-108); slot-4 w72/fu-286 (merged, clean); slot-5 wave/w72; slot-6 wave/w69.
- **Leftovers:** station check: no orphan folders, broken entries or locks.
- **Lessons:** lanes' shells start in the PM's cwd: give every write an absolute slot path. Under lag holds the PM runs specs/build/bites itself on "run it now". Chrome serialises `calc(13px + (100vw - 1760px) * 0.0025)` as `8.6px + 0.25vw`: stylesheet specs must read both forms. combat-display.component.css is at its 8 kB budget: rules go in combat-display.log.css. Text replies do not reach Jarvis: answer heartbeats with `report`.
- **Push:** the station pushes master after fast_forward; no wave branches pushed.
