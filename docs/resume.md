# Resume (PM handoff)

Read this first. Project: IdleRPG (Angular 14). Main branch: `master`. Work branch: `claude/overhaul`.
Gate: `npm test -- --watch=false` (Karma, ChromeHeadless, singleRun), run only in a slot worktree. It writes no log
itself: the PM copies its output to `.jarvis/gate.log` ending `EXIT <code>` and appends a line to
`.jarvis/gate-history.log` (both git-ignored).

## wave/w10 gating (2026-10-18). START HERE

- **Main: master = 5934791 (w9b)**, gate EXIT 0 at 5934791 (1369 SUCCESS; e2e 80 + 1 flaky).
- **wave/w10**: code at 3cd3306 (every w10 task merged): fu-54 (lazy pages; owns + src/app/lazy/**, dec_63914570),
  fu-33 (trackBy, stable template lists, OnPush on 5 leaves), fu-40 (combat-manager split), fu-67 (40 specs for the
  new services), fu-65 (hover-tooltip spec settles a pending manual prize). head = the docs-only commit adding this
  resume on top of 3cd3306 (Jarvis checklist), gated in slot-4 on that head (EXIT line in .jarvis/gate-history.log),
  then full e2e. ready-to-merge against master, push off.
- On "merge approved for w10": fast-forward master to wave/w10, no re-gate, board w10 done, report wave-done.
- Then w11 (fu-47, fu-51, fu-62, fu-66, fu-68) cut from wave/w10 after its gate; w12 fu-48d.
- Owner bugs og_c01032ef (1k UI / set accordions) and og_f6b71d2e (off-centre icons): see the PM resume on
  claude/overhaul.
- Known flake: layout.spec "no page scroll, combat screen, in combat" at 1920 (scrollWidth ~1962). Push off.
