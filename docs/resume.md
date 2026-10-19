# Resume (PM handoff)

Read this first. Project: IdleRPG (Angular 14). Main branch: `master`. Work branch: `claude/overhaul`.
Gate: `npm test -- --watch=false` (Karma, ChromeHeadless, singleRun), run only in a slot worktree. It writes no log
itself: the PM copies its output to `.jarvis/gate.log` ending `EXIT <code>` and appends a line to
`.jarvis/gate-history.log` (both git-ignored).
## w9b ON MASTER, w10 running (2026-10-18). START HERE

- **Main: master = 5934791 (w9b)**, ff from 898667d (run by the owner, Inbox inb_364eb123, after "[jarvis] merge
  approved for w9b"; the PM's own `git fetch . wave/w9b:master` was denied by the permission check). Gate EXIT 0 at
  5934791 (1369 SUCCESS; e2e 80 passed + 1 flaky, fu-65 fixes it), no re-gate. w9 and w9b are on master.
- **wave/w10** cut from wave/w9b = 5934791. Lanes running (lane branches from wave/w10):
  fu-33 slot-2 `w10/fu-33` (OnPush/trackBy/getters, components/**), fu-40 slot-3 `w10/fu-40` (combat-manager split,
  Opus), fu-54 slot-4 `w10/fu-54` (lazy-load pages; owns + src/app/lazy/**), fu-65 slot-5 `w10/fu-65` (hover-tooltip
  e2e flake). Handoffs to .claude/worktrees/handoff-<id>.md.
- Next: review + merge lanes into wave/w10, commit this resume on wave/w10, gate in a free slot, e2e, ready-to-merge
  against master. Then w11 (fu-47, fu-51, fu-62; all overlap w10 owns, so none could start now), w12 (fu-48d).
- Gate method: run `npm test -- --watch=false` in a slot with output to `.claude/worktrees/gate-<wave>-<sha>.log`, then
  write `.jarvis/gate.log` (tail + `EXIT <code>`) and a line in `.jarvis/gate-history.log`. The Jarvis checklist wants
  docs/resume.md ON the wave branch to name the wave: commit it there before gating.
- Known flake: layout.spec "no page scroll, combat screen, in combat" at 1920 (scrollWidth ~1962), seen in w7 and w9.
- Slots: slot-1 detached f359851, slot-6 lane/fu-34, slot-7 wave/w9, slot-8 wave/w7, slot-9 wave/w9b, slot-10
  lane/fu-29 (no node_modules), slot-11 lane/fu-44, slot-12 lane/fu-46; slot-2..5 as above.
- Leftovers: only slot-1..12 registered and on disk; no orphan folders, broken entries or locks. Not mine, left running:
  ng serve --port 4210 and ng test from the main checkout. Untracked scratch-menu.log in root stays. Push off.
