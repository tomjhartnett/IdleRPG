# Resume (PM handoff)

Read this first. Project: IdleRPG (Angular 14). Main branch: `master`. Work branch: `claude/overhaul`.
Gate: `npm test -- --watch=false` (Karma, ChromeHeadless, singleRun), run only in a slot worktree. It writes no log
itself: the PM copies its output to `.jarvis/gate.log` ending `EXIT <code>` and appends a line to
`.jarvis/gate-history.log` (both git-ignored).


## w7 ON MASTER, w8 gating (2026-10-18). START HERE

- **master = 4d2bf7f (w7)**, ff from 8045f6f (`git fetch . wave/w7:master`, Jarvis "merge approved for w7").
  Gate for master: `EXIT 0` at 4d2bf7f (1464 SUCCESS, 47 skipped; e2e 75/75), no re-gate (ff). master merged into
  claude/overhaul (51c3add; board.json kept ours). w7 fix lane/w7-e2efix: inventory empty-slot frame CSS, header lock
  badge, flow.spec Sets label, next-goal title.
- **wave/w8** (slot-9, merge worktree) head fcdd96b: cut from wave/w7 668d463, wave/w7 merged in (f44c9a3). Merged:
  fu-48a, -29, -14, -35, -48b, -23 (+ITEM-9), -46, -44, -34 (interim budgets, wildcard), -53, -28, -49+-50, -48c,
  -55 (fonts), -27 (rogue retune), -56, -52 (Q-14 policy loot x1.2), -32, -59, -25. PM merge fixes: be7b2a5 karma
  spacing, 3d3e4d7 save-isolation spec + fc17c50 progression spec (fu-28 Q-16 b gate: the progression spec looped
  forever and hung Karma).
- Gate at 2dc1db2 was EXIT 1 (the two spec slips above). **Gate at fcdd96b running (slot-7)**, then full e2e.
- w9: fu-57 (mage retune, owner inb_8b9d8a69) parked on pool; lane/fu-57 at fc17c50 (slot-3), no commits; resume
  with the same brief (Sonnet high, no retry loop). fu-24, fu-42 (w9) after fu-25 (merged in w8): startable once
  wave/w9 is cut. fu-58 dropped (owner). Rules from Jarvis: no wave moves without asking (dec_126fe43a, dec_d99956e6).
- Follow-ups approved: fu-51 (w11), fu-54 (w10, lazy-load + budget back to 1 MB). fu-25 remainder (combat-display
  112/150px filter row, boss-gate banner) not yet filed.
- Slots: slot-1 detached 4d2bf7f, slot-2 lane/fu-25, slot-3 lane/fu-57, slot-4 lane/fu-55, slot-5 lane/fu-32,
  slot-6 lane/fu-34, slot-7 detached (gate), slot-8 wave/w7, slot-9 wave/w8, slot-10 lane/fu-29 (no node_modules),
  slot-11 lane/fu-44, slot-12 lane/fu-46. Untracked scratch-menu.log in root: leave it (Jarvis dec_38650474). Push off.

