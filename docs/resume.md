# Resume (PM handoff)

Read this first. Project: IdleRPG (Angular 14). Main branch: `master`. Work branch: `claude/overhaul`.
Gate: `npm test -- --watch=false` (Karma, ChromeHeadless, singleRun), run only in a slot worktree. It writes no log
itself: the PM copies its output to `.jarvis/gate.log` ending `EXIT <code>` and appends a line to
`.jarvis/gate-history.log` (both git-ignored).

## STOPPED (context cap), 2026-10-18: w9 on master; wave/w9b ready-to-merge. START HERE

- **Main: master = 898667d (w9)**, gate EXIT 0 at 898667d (1366 SUCCESS; e2e 78/78 at f359851, docs-only diff), ff, no
  re-gate. w8 (65d376c) and w9 are both on master.
- **wave/w9b = 5934791** (slot-9): fu-64 (owner bug og_eb7d74d2 part b, inventory tooltip follows hovered slot) + wave/w9.
  **Gate EXIT 0 at 5934791** (1369 SUCCESS), **e2e 80 passed + 1 flaky** (fu-63's hover-tooltip spec, hover timeout at
  1280x720, passed on retry; follow-up fu-65 proposed). **ready-to-merge reported against master**, push off.
  On "[jarvis] merge approved for w9b": `git fetch . wave/w9b:master` (ff), no re-gate, record EXIT 0 at 5934791, board
  w9b done, report wave-done.
- Paused lanes: none. Every lane branch is merged: w9/fu-24, w9/fu-42, w9/fu-60, w9/fu-57, w9/fu-63, w9b/fu-64.
- Next: w10 (fu-33 OnPush/trackBy over components/**, fu-40 combat-manager split, fu-54 lazy-load), cut from wave/w9b
  after it is on master (or after its gate, pipelined). Then w11 (fu-47, fu-51, fu-62), w12 (fu-48d). Also in w10: fu-65
  (approved, Jarvis dec_93ff57c5; test-only, e2e/hover-tooltip.spec.ts).
- Gate method: run `npm test -- --watch=false` in a slot with output to `.claude/worktrees/gate-<wave>-<sha>.log`, then
  write `.jarvis/gate.log` (tail + `EXIT <code>`) and a line in `.jarvis/gate-history.log`. While a gate runs the
  pool refuses all new heavy work. The Jarvis checklist wants docs/resume.md ON the wave branch to name the wave: commit
  it there before gating, not after.
- Ideas filed: 640px/200%-zoom notice threshold; mage gap is boss-gate luck (needs a survivability lever).
- Known flake: layout.spec "no page scroll, combat screen, in combat" at 1920 (scrollWidth ~1962), seen in w7 and w9.
- Slots, all clean: slot-1 detached f359851, slot-2 w9/fu-24, slot-3 w9/fu-57, slot-4 w9b/fu-64, slot-5 w9/fu-63,
  slot-6 lane/fu-34, slot-7 wave/w9, slot-8 wave/w7, slot-9 wave/w9b, slot-10 lane/fu-29 (no node_modules), slot-11
  lane/fu-44, slot-12 lane/fu-46.
- Leftovers: only slot-1..12 registered and on disk; no orphan folders, broken entries or locks. Loose *.log and
  handoff-*.md files in .claude/worktrees/. Not mine, left running: ng serve --port 4210 (node 6416) and ng test (node
  29588), both from the main checkout. Untracked scratch-menu.log in root stays (dec_38650474). Push off.
