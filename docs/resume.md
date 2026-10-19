# Resume (PM handoff)

Read this first. Project: IdleRPG (Angular 14). Main branch: `master`. Work branch: `claude/overhaul`.
Gate: `npm test -- --watch=false` (Karma, ChromeHeadless, singleRun), run only in a slot worktree. It writes no log
itself: the PM copies its output to `.jarvis/gate.log` ending `EXIT <code>` and appends a line to
`.jarvis/gate-history.log` (both git-ignored).

## wave/w9 READY-TO-MERGE (awaiting owner, inb_ba7346c8), wave/w9b gating (2026-10-18). START HERE

- **Main: master = 65d376c (w8)**, gate EXIT 0 at 65d376c (1362 SUCCESS; e2e 75/75).
- **wave/w9**: code at f359851, gate EXIT 0 (1366 SUCCESS; slot-7); head = the docs-only commit adding this resume on
  top of f359851 (Jarvis checklist), re-gated on that head (EXIT line in .jarvis/gate-history.log), **e2e 78/78** (slot-1, log .claude/worktrees/e2e-w9-f359851.log).
  ready-to-merge reported against master, push off. Tasks: fu-42, fu-24 (Q-1 b notice under 900px), fu-60 (fu-61 folded),
  fu-57 (Frost Nova; mage median 665 -> 431, warrior 293), fu-63 (owner bug og_eb7d74d2: stuck reward tooltip).
  On "merge approved for w9": `git fetch . wave/w9:master`, no re-gate, board w9 done, report wave-done.
- **wave/w9b** (new wave, Jarvis dec_38b134f2, before w10): fu-64 (inventory tooltip follows hovered slot, owner bug
  part b) + wave/w9 (898667d) merged in. Gate EXIT 0 at 381af3a (1369 SUCCESS). head = the docs-only commit adding this
  resume on top of 1efb3df, gated in slot-9 on that head, then e2e in slot-1; ready-to-merge against wave/w9 until w9 is on
  master (Jarvis: report as soon as gate and e2e pass).
- Then w10 (fu-33, fu-40, fu-54) cut from wave/w9b. w11: fu-47, fu-51, fu-62; w12: fu-48d.
- Ideas filed: 640px/200%-zoom threshold; mage gap is boss-gate luck (needs survivability lever).
- Known flake: layout.spec "no page scroll, combat screen, in combat" at 1920 (scrollWidth ~1962), seen in w7 and w9 runs.
- Slots: slot-1 detached f359851, slot-2 w9/fu-24, slot-3 w9/fu-57, slot-4 w9b/fu-64, slot-5 w9/fu-63, slot-7 wave/w9,
  slot-9 wave/w9b, others as before. Leftovers: none new. scratch-menu.log stays in root (dec_38650474). Push off.
