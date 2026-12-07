# Resume (PM handoff)

Read this first. Project: IdleRPG (Angular 22 on master since w23). Main branch: `master`; the main checkout stays on it (owner, 21 Oct).
Gate: `npm test -- --watch=false` (Karma, ChromeHeadless, singleRun), run only via run_gate in a slot worktree whose node_modules match the commit (gate does not install).

## STOPPED (context cap) mid-w26, 2026-12-07. START HERE

- **Main: master = 1a425bc**, gate 9f9649d8 EXIT 0 at 94e6745 (w25, fast-forwarded and pushed). w25 is done.
- **Wave branch: wave/w26 at this commit** (cut from wave/w25). Merged in: dc-11 (e0e6f96), fu-117 (dc6b1df) and dc-10 v1. Check gate 11b02d8a passed on an earlier tip. Review rev_5fb62d737bf8: **block, score 48** (dc-10 card keyboard bugs). fu-119 folded into dc-10 (dec_0794c581). The 5 minors are fu-120 (w27).
- **dc-10 fix-up, gated but NOT merged:** w26/dc-10 at 6c005d5, gate 7286c706 EXIT 0 (slot-4). Card key handlers use `cond ? ACT : null; true` (Enter) and a guarded preventDefault for Space, never returning false. 6 new inner-button specs in relic-page, prestige-page, set-conversion and rebirth-preview.
- **Interrupted gate:** a proof gate on scratch check/dc10-old-templates 4d09d37 (the new specs on the pre-fix templates; expected EXIT 1 on those specs) left the queue on the stop request and never ran. It is optional proof that the specs bite. Rerun it in slot-4 at 4d09d37 if wanted. check/dc10-old-templates is scratch: never merge.
- **Next (in order):**
  1. merge_lane w26/dc-10 into wave/w26 (slot-2) and set dc-10 done.
  2. request_review w26, then run_gate on the wave/w26 tip in an Angular 22 slot (4, 5 or 6; never slot-2).
  3. Production build (budget 1.20 MB; w25 was 1.17 MB), then resume naming w26, then ready-to-merge (after w25, which is already on master).
  4. Then w27, the UI wave: fu-113, fu-114, fu-115, fu-120. Its merge card needs a walk at 1366x768 and 1920x1080 plus a critique.
  5. Then w28: fu-118 (karma timeout, BALANCE_REPORT only, fits the 580 s per-call cap), then the fu-109 → fu-110 → fu-111 chain, one sim at a time, via `hidden-launch --wait --timeout 580`, when Jarvis says the machine is quiet. Then fu-108 (waits on the lockfile guard fix; no major bumps) and dc-9 (lint in the gate, after fu-108).
- **Paused lanes:** none (no lane running at the stop).
- **Slots:**

  | Slot | Branch | Commit | State |
  | --- | --- | --- | --- |
  | slot-1 | w26/dc-11 | e0e6f96 | clean (merged) |
  | slot-2 | wave/w26 | this tip | clean; merge only (stale Angular 14 node_modules) |
  | slot-3 | w28/fu-108 | f870e54 | **dirty by design**: the uncommitted plain audit-fix lockfile, held for fu-108; do not restore |
  | slot-4 | check/dc10-old-templates | 4d09d37 | clean, Angular 22 |
  | slot-5 | w28/fu-109 | 87571e3 | clean, Angular 22 |
  | slot-6 | w26/fu-117 | dc6b1df | clean (merged), Angular 22 |

- **Leftovers:** a stray file `.claude/worktrees/handoff-hv-1.md`, not a worktree; left in place for the owner. No orphan folders, no prunable or locked worktrees. No background jobs or child processes.
- **Carry:**
  - dc-6: done in w25.
  - dc-9: in w28, after fu-108.
  - fu-108: in w28, parked on the guard fix (slot-3 held).
  - w16-fix-check: parked (check/w16-fix-check 31b368d kept).
  - fu-97-a22-wip: parked (check/fu-97-a22-wip a0761d0 kept).
  - w22/fu-95 1b9e57a: kept.
  - Branch deletes are the owner's call.
- **Push:** the station pushes master after fast_forward. No wave branches are pushed.

