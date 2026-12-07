# Resume (PM handoff)

Read this first. Project: IdleRPG (Angular 22 on master since w23). Main branch: `master`; the main checkout stays on it (owner, 21 Oct).
Gate: `npm test -- --watch=false` (Karma, ChromeHeadless, singleRun), run only via run_gate in a slot worktree whose node_modules match the commit (gate does not install).

## w25 in progress (goal g-backlog-dec, og_7beb7e9d), 2026-12-07. START HERE

- **Main: master = 47012ff** (gate eb82f819 EXIT 0 at 01f7ebe still covers it). Nothing of w25 on master.
- **Wave branch: wave/w25.** Merged and done: dc-1, dc-5, dc-7, dc-8, fu-107, dc-3 part 1, dc-6 (off_tome.webp deleted, owner inb_f690eb2b), dc-2, dc-4, fu-100, fu-102, fu-103, fu-104; fu-101 merged except its coverage floor. fu-105 done with no code change.
- **Combined check:** scratch check/w25-all-3 a674e87 (wave/w25 + the 7 lane branches after the fix round) gate 8478d9ab EXIT 0; lint 0, tsc spec 0. Wave tip code is identical to it. Fix round causes: dc-2 page tutorial waiting 800 ms was neither current nor queued (724307a); dc-4 OnPush dismiss() lacked markForCheck (b0ec87a); fu-101 dev-page spec installed the jasmine clock twice (35e4f1b). Earlier scratch check/w25-all-2 gate d8517ce3 EXIT 1 (6 failed). check/w25-all, -2, -3 are scratch: never merge.
- **Still to do in w25 (in order):** dc-3 sim runs 1 and 3 (lane, slot-6, w25/dc-3); fu-101 coverage floor (karma.conf.js, slot-5, w25/fu-101: set up, waiting on the pool); fu-106 browser walk + the UI flow walk and UI/UX critique for dc-2, fu-102, fu-103 and a lazily loaded tutorial step (Chromium --mute-audio, dev server via hidden-launch); dev + prod build on the wave tip; request_review w25; run_gate; resume names w25; ready-to-merge.
- **Moved to w26:** fu-108 (npm audit fix, no majors; owner inb_20e1bf04), then dc-9 (lint in the gate, owner inb_8a512710; after fu-108, both own package.json). w26 also: dc-10, dc-11.
- **fu-108 state:** plain `npm audit fix` changes 34 versions (prod 0 advisories before and after, dev 30 to 11) but bumps minimatch 10.2.6 to 11.0.10 via @typescript-eslint 8.72.2 to 8.74.0: not taken (no majors). The narrowed update was refused by the file guard (no lockfile reads); Jarvis is asking for a guard fix. **slot-3 is dirty and held for fu-108:** branch w25/fu-108 (= f870e54, no commits) with the uncommitted plain audit-fix lockfile. Do not restore or clean it; fu-108 resumes there in w26 once the guard fix is live.
- **Slots:** slot-1 w25/dc-6 (merged, clean, no node_modules), slot-2 wave/w25 (merge slot), slot-3 held for fu-108 (dirty, see above), slot-4 check/w25-all-3 (clean, Angular 22), slot-5 w25/fu-101 (Angular 22), slot-6 w25/dc-3 (Angular 22, installed 2026-12-07).
- **Leftover processes:** none (slot-5 ng lint pids 12212, 16068 were gone on 2026-12-07).
- **Carry:** w16-fix-check parked (check/w16-fix-check 31b368d kept); fu-97-a22-wip parked (check/fu-97-a22-wip a0761d0 kept); w22/fu-95 1b9e57a kept. Branch deletes are the owner's call.
