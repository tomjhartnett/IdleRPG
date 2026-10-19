# Resume (PM handoff)

Read this first. Project: IdleRPG (Angular 14). Main branch: `master`. Work branch: `claude/overhaul`.
Gate: `npm test -- --watch=false` (Karma, ChromeHeadless, singleRun), run only in a slot worktree. It writes no log
itself: the PM copies its output to `.jarvis/gate.log` ending `EXIT <code>` and appends a line to
`.jarvis/gate-history.log` (both git-ignored).## STOPPED (redeploy af29082, graceful), 2026-10-18: w10 mid-wave, owner bugs first. START HERE

- **Main: master = 5934791 (w9b)**, gate EXIT 0 at 5934791 (1369 SUCCESS; e2e 80 + 1 flaky). w9b wave-done reported.
- **wave/w10 = d08a25d** (checked out in slot-4): fu-54 (lazy pages; owns + src/app/lazy/**, dec_63914570), fu-33
  (trackBy, stable template lists, OnPush on 5 leaves; component specs 210/210, flow e2e 3/3), fu-40 (combat-manager
  split; services + sim-engine specs 573/573), fu-67 (40 specs for the new services). **Not gated yet.** Before gating:
  commit this resume onto wave/w10 (the Jarvis checklist), then gate in slot-4, then full e2e.
- **fu-65 (parked by the redeploy; resumable)**: slot-5, branch `w10/fu-65` (989269b, toPass hover + 360s timeout, 14/15
  on repeat). One failure: the box stayed visible 120s after hover (next fight never started; suspect awaitingLoot manual
  decision). The lane was reworking it when stopped (the uncommitted e2e/hover-tooltip.spec.ts edit, if still there,
  is its WIP; see .claude/worktrees/handoff-fu-65.md). Relaunch it in slot-5 from that state.
- **Owner bugs first (Jarvis: ahead of w10's remaining work):**
  - og_c01032ef "UI for 1k greatly decreased, set accordions bad": shots in .claude/worktrees/regress-1k/shots/<sha>/
    (4d2bf7f, 65d376c, 5934791 at 1920x1080/1366x768/1024x768; 8045f6f and a8e86b6 without sets views). Finding: the sets
    page looks the same (bad) at 4d2bf7f and 5934791, so it predates w8 (not fu-24/42/55/60). set-conversion and
    loadout-manager files are identical 4d2bf7f..5934791. Next: give shoot.mjs the older sets tab label, reshoot
    8045f6f and a8e86b6, bisect 8045f6f..4d2bf7f (suspects: a8e86b6 B16 collapsible sets/vault tab; f0f2113 one-screen fit),
    report to Jarvis with shot paths, then propose the fix (narrow widths kept) with before/after shots, plus a revert option.
    Details: .claude/worktrees/regress-1k/REPORT.md (static findings + PM addendum). Runner: regress-1k/run-commit.mjs.
  - og_f6b71d2e off-centre icons: measured (regress-1k/icons-worst.txt): subjects sit off-centre inside the generated WebP
    cells, mostly up-left. Median offset: items 4.4%, ui 7.4%, abilities 6.9%, creatures 5.3%; the worst are acc3_/acc5_
    accessories (up to 17%). CSS is fine. The fix is re-processing the art (trim + re-centre the existing files, no paid
    generation): that changes the art, so ask the owner via Jarvis first; then propose the follow-up with before/after shots.
- Board: w10 running; fu-33/40/54/67 done; fu-65 running->parked; w11 approved: fu-47, fu-51, fu-62, fu-66, fu-68 (after
  fu-40, fu-47); w12 fu-48d. Idea filed: service change events so the remaining components can go OnPush.
- Pool: the jarvis project's gate (scripts/gate.mjs) blocked heavy work for long stretches ("pool full: a gate is
  running"); Jarvis asked it to pause 20 min for the owner bugs.
- Slots (all clean except slot-5): slot-1 detached 4d2bf7f, slot-2 detached 3e6c039, slot-3 w10/fu-67, slot-4
  wave/w10, slot-5 w10/fu-65, slot-6 detached 8045f6f, slot-7 wave/w9, slot-8 wave/w7, slot-9 wave/w9b, slot-10
  lane/fu-29 (no node_modules), slot-11 lane/fu-44, slot-12 detached a8e86b6.
- Leftovers: only slot-1..12 registered and on disk; no orphans, broken entries or locks. Not mine, left alone:
  ng serve 4210 and ng test from the main checkout; scratch-menu.log. Push off.
