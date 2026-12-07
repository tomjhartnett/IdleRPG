# Resume (PM handoff)

Read this first. Project: IdleRPG (Angular 22 on master since w23). Main branch: `master`; the main checkout stays on it (owner, 21 Oct).
Gate: `npm test -- --watch=false` (Karma, ChromeHeadless, singleRun), run only via run_gate in a slot worktree whose node_modules match the commit (gate does not install).

## STOPPED (graceful redeploy 0aeb5435) mid-w26, 2026-12-07. START HERE

- **Main: master = 1a425bc**, gate 9f9649d8 EXIT 0 at 94e6745 (w25, on master and pushed). Unchanged this session.
- **Wave branch: wave/w26 at this commit.** dc-10 fix-up merged (d653091; lane gate 7286c706 EXIT 0 at 6c005d5); dc-10 done. Merged so far: dc-10, dc-11, fu-117. **Not gated at the tip.**
- **Review rev_8fe12df3a4e1 (tip 4e56a8d): block, score 84.** One major (-1: prestige option cards' Enter/Space have no spec) = **fu-121**, approved in w26 (Jarvis dec_9082882c: specs first, template only if a spec shows a real bug; then re-review and gate). Six minors (-2..-7) were fu-122, **folded into fu-120** (w27, owns widened; no overlap with fu-113/114/115). Tell Jarvis in the w26 ready-to-merge detail that fu-122 was folded (Jarvis asked "tell me which").
- **fu-121 not started:** every launch refused by the lag hold (CPU 99%). Brief: slot-6, `git switch -c w26/fu-121 <wave/w26 tip>`, owns prestige-page.component.spec.ts (+ .html/.ts only on a real bug) and docs/handoffs/fu-121.md; check `npx ng test --watch=false --browsers=ChromeHeadless --include=src/app/components/prestige-page` + `npx ng lint`; prove the specs bite.
- **Next (in order):**
  1. Launch fu-121 (slot-6). Merge it into wave/w26 (slot-2), then request_review w26, then run_gate on the tip in an Angular 22 slot (4, 5 or 6; never slot-2).
  2. Production build (budget 1.20 MB; w25 was 1.17 MB), resume naming w26, then ready-to-merge.
  3. w27 (UI): cut wave/w27 from the gated wave/w26 tip. **fu-113+fu-114 are committed on w27/fu-113 at 5562f4c (slot-4)** but NOT checked: lint and tests were refused by the pool. Needs a check lane (slot-4): `npx ng lint`; `npx ng test --watch=false --browsers=ChromeHeadless --include=src/app/components/header --include=src/app/components/tutorial-overlay`; then full unit run. Note fu-114 now ignores each step's `position` (always beside the target: right, left, bottom, top). Handoff docs/handoffs/fu-113-fu-114.md (outside owns by brief; the guard warned, allowed). Then fu-115 (not started; brief: feature-unlock-notification/ + combat-page css/html) and fu-120 (with fu-122). Merge card: real-browser walk at 1366x768 and 1920x1080 + UI/UX critique covering the role=button and tab-stop changes; Chromium --mute-audio (w25 walk: Playwright's chromium path was refused by the file guard once).
  4. w28 only when Jarvis says the machine is quiet: fu-118, fu-109 -> fu-110 -> fu-111, then fu-108, dc-9.
- **Paused lanes:** none (no lane running at the stop).
- **Slots:**

  | Slot | Branch | Commit | State |
  | --- | --- | --- | --- |
  | slot-1 | w26/dc-11 | e0e6f96 | clean (merged), no node_modules |
  | slot-2 | wave/w26 | this tip | clean; merge only (stale Angular 14 node_modules) |
  | slot-3 | w28/fu-108 | f870e54 | **dirty by design**: uncommitted plain audit-fix lockfile, held for fu-108; do not restore |
  | slot-4 | w27/fu-113 | 5562f4c | clean, Angular 22; fu-113+fu-114 unchecked |
  | slot-5 | w28/fu-109 | 87571e3 | clean, Angular 22 |
  | slot-6 | w26/fu-117 | dc6b1df | clean (merged), Angular 22 |

- **Dropped:** the optional proof gate on scratch check/dc10-old-templates 4d09d37 (the review accepted the dc-10 specs; not rerun). check/dc10-old-templates is scratch: never merge.
- **Leftovers:** stray file `.claude/worktrees/handoff-hv-1.md` (not a worktree; left for the owner). my_project: no orphan folders, broken entries or locks. No background jobs or child processes. Main checkout: untracked `.claude/` (expected).
- **Carry:**
  - fu-108: w28, parked on the guard fix (slot-3 held).
  - dc-9: w28, after fu-108.
  - w16-fix-check: parked (check/w16-fix-check 31b368d kept).
  - fu-97-a22-wip: parked (check/fu-97-a22-wip a0761d0 kept).
  - w22/fu-95 1b9e57a: kept.
  - Approved, not started: fu-121 (w26); fu-113, fu-114 (committed, unchecked), fu-115, fu-120 (w27); fu-118, fu-109, fu-110, fu-111 (w28).
  - Branch deletes are the owner's call.
- **Push:** the station pushes master after fast_forward. No wave branches are pushed.
