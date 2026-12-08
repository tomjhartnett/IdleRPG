# Resume (PM handoff)

Read this first. Project: IdleRPG (Angular 22 on master since w23). Main branch: `master`; the main checkout stays on it (owner, 21 Oct).
Gate: `npm test -- --watch=false` (Karma, ChromeHeadless, singleRun), run only via run_gate in a slot worktree whose node_modules match the commit (gate does not install).

## w26 gated, waiting for merge approval (goal g-backlog-dec, og_7beb7e9d), 2026-12-08. START HERE

- **Main: master = 1a425bc** (gate 9f9649d8 EXIT 0 at 94e6745, w25). Nothing of w26 on master yet.
- **Wave branch: wave/w26, gated tip 72cc67d: gate 9ec67ffb EXIT 0** (slot-6, detached). Review rev_92c840349e0e: pass, score 87 (on the fu-121 tip). Production build at 72cc67d: initial 1.17 MB (budget 1.20 MB). Board/resume commits after 72cc67d keep the gate.
- **w26 tasks done:** dc-10, dc-11, fu-117, fu-121 (merged 0ffca82: 8 prestige option-card keyboard specs, no template bug). fu-122 folded into fu-120 (dec_9082882c); fu-123 (rev_92c840349e0e-1..9 minors) folded into fu-120 (dec_44a596a6), dropped.
- **Next:** on "merge approved for w26": fast_forward w26; record gate 9ec67ffb EXIT 0 at 72cc67d for master; board w26 done (on wave/w27), report wave-done.
- **w27 (UI), cut from the w26 tip:** all four tasks committed and checked on lane branches, not yet merged:
  - w27/fu-113 b63c222 (fu-113 + fu-114; header + tutorial-overlay 41/41, lint clean; full run before the spec fix was 1507/1 fail, the fail fixed).
  - w27/fu-115 f8dfeed (toast + .banner-stack compact rules, app.component.css owned per dec_998d46cf; lint, 28/28).
  - w27/fu-120 0e1e801 (rev_92c840349e0e-1..9, dec_099f4140; relic and prestige path card split, dec_415d7285; lint, 84/84 then prestige 18/18). NG0955 duplicate track key warning seen in a prestige spec run: check.
  - Then: merge all into wave/w27, request_review, gate, production build, real-browser walk at 1366x768 and 1920x1080 + UI/UX critique (role=button/tab stops; screen-reader view of relic and prestige cards: role, name, no nested button; toast and banner clear of the combat panels at 1366). Chromium --mute-audio.
- **w28** only when Jarvis says the machine is quiet: fu-118, fu-109 -> fu-110 -> fu-111, then fu-108, dc-9.
- **Slots:** slot-1 w26/dc-11 (no node_modules); slot-2 wave/w26 merge only (stale Angular 14 node_modules, never gate); slot-3 w28/fu-108 dirty by design (audit-fix lockfile, do not restore); slot-4 w27/fu-120; slot-5 w27/fu-115; slot-6 detached 72cc67d. Angular 22 in 4, 5, 6.
- **Owns guard note:** the station's file guard reads master's board, so w27 owns widenings (fu-115, fu-120) warn until w26/w27 reach master.
- **Leftovers:** stray `.claude/worktrees/handoff-hv-1.md` (not a worktree). No background jobs.
- **Carry:** fu-108 (w28, parked on the guard fix, slot-3 held); dc-9 (w28, after fu-108); w16-fix-check parked (check/w16-fix-check 31b368d kept); fu-97-a22-wip parked (check/fu-97-a22-wip a0761d0 kept); w22/fu-95 1b9e57a kept; approved not started: fu-118, fu-109, fu-110, fu-111 (w28). Branch deletes are the owner's call.
- **Push:** the station pushes master after fast_forward. No wave branches are pushed.
