# Resume (PM handoff)

Read this first. Project: IdleRPG (Angular 22 on master since w23). Main branch: `master`; the main checkout stays on it (owner, 21 Oct).
Gate: `npm run gate` since w59 (pregate `ng lint`, then Karma ChromeHeadless, `ng build`, `node tools/smoke/run.mjs` which builds its own dev bundle into dist/smoke), run only via run_gate (projectId 5f728de4-0d87-4abc-b49f-7c83d5d8ddc2) in a slot worktree whose node_modules match the commit (gate does not install).
## wave/w80 running (fu-297, fu-313); w79 on master. 2026-12-14. START HERE

- **Main: master = 9df54d4** (= wave/w79 tip), fast-forwarded on merge approval inb_16816e38 and pushed by the station. Gate for master: 7876bcdd EXIT 0 at 9df54d4 (station). Earlier: w78 87bf925 (gate 422049a6 EXIT 0 at 4a13ba7).
- **w79 done:** fu-310 with fu-311, fu-312, fu-314, fu-315 folded (Sets roll line: Roll again only after the toolbar Roll scrolls out; toolbar fades). Review rev_3d4b2fcd637e pass 89. Walk parked w79/fu-310-walk 90db132.
- **wave/w80** (slot-1): cut from wave/w79 9df54d4; board commit 26927c8 (fu-297, fu-313 running) and this resume commit on top.
- **Lanes:** fu-297 in slot-6 on w80/fu-297 (WIP 0c26164 + merge of wave/w80; Open button on unlock toasts, wired via `(navigate)="goToPage($event)"` in app.component.html). fu-313 in slot-4 on w80/fu-313 (at 26927c8): queued by the station's lag hold; launch on "[station] lag hold cleared".
- **Wave plan:** merge both lanes, check lane writes real results into fu-297.md and fu-313.md, walk + expert UI/UX critique on a parked branch (w80/fu-313-walk) before the gate, request_review, run_gate in slot-1, report ready-to-merge (main..wave/w80). Keep the 8 kB CSS budget.
- **Owner goals:** og_7beb7e9d (g-backlog-dec) open.
- **Parked (carry, unchanged):** fu-246 (quiet window), fu-160 (owner OK on majors); scratch/walk branches check/w16-fix-check, check/fu-97-a22-wip, check/combined-dc10-fu117, check/dc10-old-templates, w29/walk, w32/fu-138-fix3, check/w48-all, w48/fu-183-walk, check/w49-all, check/w49-all2, w49/fu-203-walk, check/w50-all(+2), w50/fu-207-walk, walk branches w51..w71, w73/fu-287-walk, w74/fu-290-walk, w75/fu-299-walk, w76/fu-304-walk, w77/fu-307-walk, w78/fu-308-walk, w79/fu-310-walk; scratch check/w73-all, check/w73-shots: kept, never merged. Merged lane heads kept: w79/fu-310, w79/fu-310-r2, w79/fu-310-r3 (and earlier ones in the archive).
- **Slots:** slot-1 wave/w80 (gate slot); slot-4 w80/fu-313; slot-6 w80/fu-297; slot-5 wave/w79 (on master, free); slot-2 frozen (wave/w32); slot-3 dirty by design (w28/fu-108).
- **Leftovers:** none at the last check (folders match git worktree list; no locks, no prunable); stray file `.claude/worktrees/handoff-hv-1.md` (old, left as is).
- **Lessons:** lanes cannot redirect shell output to files (hook): briefs pipe to tail/grep. Handoffs: a check section is rewritten from real results (Jarvis). The PM cannot run scripts that read docs/resume-archive.md (file guard): edit it with Edit.
- **Push:** the station pushes master after fast_forward; no wave branches pushed.
