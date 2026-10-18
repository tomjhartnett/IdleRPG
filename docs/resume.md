# Resume (PM handoff)

Read this first. Project: IdleRPG (Angular 14). Main branch: `master`. Work branch: `claude/overhaul`.
Gate: `npm test -- --watch=false` (Karma, ChromeHeadless, singleRun), run only in a slot worktree. It writes no log
itself: the PM copies its output to `.jarvis/gate.log` ending `EXIT <code>` and appends a line to
`.jarvis/gate-history.log` (both git-ignored).



## STOPPED (station redeploy e1d667b, graceful), 2026-10-18: w7 on master; wave/w8 complete, gate NOT yet green. START HERE

- **Main: master = 4d2bf7f (w7)**, gate `EXIT 0` at 4d2bf7f (1464 SUCCESS, 47 skipped; e2e 75/75), ff, no re-gate.
  master was merged into claude/overhaul (51c3add) only because the w6 handoff did the same (7288007); nothing in the
  brief or the project rules asked for it. Jarvis: do not touch claude/overhaul again without asking.
- **wave/w8 head 65d376c** (slot-9, merge worktree). Every w8 task is merged (fu-48a, -29, -14, -35, -48b, -23, -46,
  -44, -34, -53, -28, -49, -50, -48c, -55, -27, -56, -52, -32, -59, -25), plus wave/w7 (f44c9a3). PM merge fixes:
  be7b2a5, 3d3e4d7, fc17c50, 65d376c (the last three: specs adding prestige XP before the Prestige unlock, fu-28 Q-16 b;
  fc17c50 also bounds a loop that hung Karma).
- Gates on wave/w8: 2dc1db2 EXIT 1 (hang + save-isolation), fcdd96b EXIT 1 (1 FAILED / 1361: respec spec, seed 11488,
  fixed in 65d376c). **Gate at 65d376c was started and stopped by the redeploy: not run.** .jarvis/gate.log holds
  the fcdd96b EXIT 1.
- **Next:** gate wave/w8 at 65d376c in a detached slot (`npm test -- --watch=false`, background); if a spec fails on
  prestige XP, same fix (unlock first). Then full e2e (`npx playwright test -c e2e/playwright.config.ts
  --reporter=line --workers=1`; fu-25 and fu-32 changed combat layout; fu-32's 18px status rows). Then report
  ready-to-merge for w8 against master (`git log --oneline master..wave/w8`), push off.
- Then cut wave/w9 from wave/w8 (after its gate passes). w9: fu-57 (mage retune, owner inb_8b9d8a69; parked on
  pool; lane/fu-57 at fc17c50 in slot-3, no commits; same brief: Sonnet high, no retry loop, merges into wave/w9;
  scratch sim spec at %TEMP%/fu57-scratch.spec.ts), fu-24, fu-42 (ready: after-tasks merged). w10: fu-33, -40, -54;
  w11: fu-47, -51; w12: fu-48d.
- Rules from Jarvis: no task moves between waves without asking; a cross-wave pull never takes overlapping owns
  (dec_126fe43a, dec_d99956e6). Not filed yet: fu-25 remainder (combat-display 112/150px filter row,
  combat-display.html:6 boss-gate banner).
- Paused lanes: none. Slots at stop, all clean: slot-1 detached 4d2bf7f, slot-2 lane/fu-25, slot-3 lane/fu-57,
  slot-4 lane/fu-55, slot-5 lane/fu-32, slot-6 lane/fu-34, slot-7 detached 65d376c, slot-8 wave/w7, slot-9 wave/w8,
  slot-10 lane/fu-29 (no node_modules), slot-11 lane/fu-44, slot-12 lane/fu-46. No IdleRPG node/chrome process left.
- Leftovers: only slot-1..12 registered and on disk; no orphan folders, broken entries or locks. Loose *.log files in
  .claude/worktrees/; untracked scratch-menu.log in root (leave it, Jarvis dec_38650474). Push off.

