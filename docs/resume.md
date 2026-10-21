# Resume (PM handoff)

Read this first. Project: IdleRPG (Angular 14). Main branch: `master`. Work branch: `claude/overhaul`.
Gate: `npm test -- --watch=false` (Karma, ChromeHeadless, singleRun), run only in a slot worktree. It writes no log
itself: the PM copies its output to `.jarvis/gate.log` ending `EXIT <code>` and appends a line to
`.jarvis/gate-history.log` (both git-ignored).

## STOPPED (graceful redeploy stop 1d466c4), 2026-10-21: w12 tt-1..tt-6 merged on wave/w12; od-1 lane was running. START HERE

- **READY-TO-MERGE (2026-10-21): wave/w12 = 3288720, gate EXIT 0 at 3288720** (run e1d85713; slot-4). Full e2e at 3288720: 85 passed, 8 skipped, EXIT 0 (log $TEMP/w12-e2e.log). tt-1..tt-6, od-1..od-3 merged. Waiting on merge approval, then fast_forward. wave/w13 cut at 3288720: fu-73 (slot-2), fu-48d (slot-11, w13/fu-48d) running; fu-72 approved for w14.
- **Main: master = e29d9c5 (w11)**, gate EXIT 0 at e29d9c5. Unchanged.
- **Wave branch: wave/w12 = 0b2c00f** (slot-4, clean). Not gated yet. Gate runs after od-1..od-3 (and fu-48d if fixed).
- **[[IdleRPG:g-stuck-tooltip]]: tt-1..tt-6 DONE, merged.** tt-1 d22505a (repro e2e/stuck-tooltip.spec.ts; real
  blur/refocus via CDP focus emulation). tt-2..tt-4 6f6d0fd (focusin opens only on :focus-visible; window blur clears;
  reward hover clears when HP <= 0; app clears on blur/hidden/mouseout-to-null). tt-5 cc337e8 (skill-bar same).
  tt-6 0b2c00f: docs/qa/stuck-tooltip.md + 4 PNGs. Spec on e29d9c5: 3 failed (a,b,d) 1 passed (c); at cc337e8: 4 passed.
- **Full e2e at cc337e8: EXIT 0** (count lost: Playwright clears e2e/test-results, which held the log). Rerun at the
  final w12 head with the log in $TEMP, not under e2e/test-results.
- **After-shot check (owner rule, Jarvis 2026-10-21; see memory inspect-after-shots):** PM opened tt-6 shots. Nothing
  from w12. Pre-existing, in before and after alike: LEVEL N! banner overlaps the "Player" label/enemy name top; clipped
  "Equipped ... t..." notice above slots; seeded portrait vs combat-log monster mismatch; First Blood toast.
- **[[IdleRPG:g-odds-wrap]]: od-1 PARKED as WIP**: slot-12 clean, branch w12/od-1 = aae747a (survey.mjs only; wave/w12
  not merged in). The before survey hung at 00:45 (1366x768, fight 23/30). At the owner's word the PM stopped it and its
  ng serve by PID, plus 3 endless "until grep 2560x1440 /tmp/od1.log" wait loops the lane left. No child process left.
  The lane deleted the 70 partial before shots (no results.json), so "keep the 70 before shots" (dec_5bf9c3a1) cannot
  be met: the before run must be redone. Partial numbers: under 900px the game blocks play ("needs a wider window"),
  900x700 0/30 wrapped, 1280x720 16/16 wrapped. Handoff .claude/worktrees/handoff-od-1.md (rerun command).
  **Next (Jarvis dec_5bf9c3a1):** a small lane adds to survey.mjs a per-fight timeout (~45 s: record "stalled" + shot,
  reload, go on) and a whole-run watchdog (stops only its own PIDs, exits non-zero); the PM runs the survey in the
  background to a file (log outside e2e/test-results); a fresh small lane writes findings.md from results.json (stalled
  fights are a finding). Then od-2 (owner layout inb_30e5bf7d: "Always on its own row under the enemy line, in the same
  place every fight"), then od-3 (after shots; open every one).
- **Owner limit: about 1 lane at a time per PM** (Jarvis 2026-10-21). Free clean slots: slot-2 (w12/tt-6, merged),
  slot-1 (detached e29d9c5), slot-3, slot-5.
- **Parked: fu-48d** (slot-11, w12/fu-48d = 4e77950; e2e 79/81 at 1280x720). Runs after the owner tasks; moves to w13
  if not fixed by w12 gate time. Rename the branch to w13/fu-48d at gate time (check_wave_done).
- Before ready-to-merge: commit a resume line naming wave/w12 before the gate; report the orphan
  .claude/worktrees/fu-48d-shots at wave end. Ready-to-merge: none. Push off.
- Leftovers: fu-48d-shots (orphan folder), C:/Users/tomjh/scratch-fu48d, ~70 loose old logs/handoffs in
  .claude/worktrees/. 12 slots registered, no broken entries or locks. Not mine: scratch-menu.log.
