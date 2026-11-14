# Audit round 2: combat and rewards (a2-2)
- Scope: combat screen, encounter panel, skill bar, banners, prize panel, loot feed, next goal, wall advisor, reforge modal.
- Method: dev build of wave/w17; headless Chrome via tools/audit/lib.mjs; drivers in drivers/a.mjs (layout probe, early and late presets, 1280x720, 1366x768, 1920x1080, 2560x1440) and drivers/b.mjs (prize panel with auto-handling off, equip click, reforge modal, Esc). 390x844 not tested: AUD-S1 gate (a2-1) covers it.
- Base commit: wave/w17 (8c80f3e), merged into w17/a2-2.
- Counts: P0 0, P1 0, P2 1, P3 3 (4 findings). Console errors: none in any run.

## Part 1: RANKED.md rows in this area
| Row | Verdict | Evidence |
|---|---|---|
| #4 RWD-1 prize buttons below fold | fixed | Equip and Discard sit inside the viewport at 1280x720 (y 357/384 of 720), 1366, 1920, 2560; shots/prize-1366.png |
| #5 RWD-2/RWD-4 prize for auto-discarded; feed stuck "Waiting" | partly | panel shows "Auto-handled ... Nothing to decide" in source; after clicking Equip the feed row read "Equipped" (not stuck). Auto-discard case not triggered |
| #23 RWD-3 "Discarded: worse" beside positive delta | fixed (late preset) | feed row shows "-324" with "Discarded: worse", consistent (combat-late-1366.png); positive-delta main-hand case not reproduced |
| #34 ONB-8/RWD-9/A11Y-3 rebirth modal | fixed | modal has role=dialog, Esc closes it, combat is paused while open, footer buttons inside the viewport at 1280, 1366, 1920 (shots/reforge-modal-1366.png) |
| #2 JRN-2 reforge says gold lost | fixed | modal "You keep / You lose" lists; gold not listed under lose (lower part of list scrolled, not fully read) |
| #42 CMB-5/RWD-7 item filter clipped | partly | filter panel now fully visible with Prioritise row at 1280 and 1366 (item-filter 82 px tall); but a "LEVEL N!" banner still covers it (AUD-S2, a2-1) |
| #43 CMB-6 encounter panel clipped | fixed at 1366 | panel 488-752 of 768, both affixes and odds visible |
| #44 CMB-7 death two messages | not checked | death state not reached |
| #107 CMB-8 floating text over monster name | not checked | |
| #129 RWD-10 boss banner/advisor/pill/next goal | still open in part | header pill truncated to "Boss ..." / "Clai..." (AUD-C1); advisor not triggered |
| #52 JRN-5/JRN-13 reforge toast and button | partly | button reads "Reforge -> Epic" with a coloured tag at late level; toast after reforge not tried |
| #87 A11Y-2 live regions | not checked | |

## Part 2: Findings
### AUD-C1 Header pill (boss / next goal) is truncated to three characters
- Severity: P3
- Category: ui
- Evidence: shots/combat-late-1366.png "Boss ..." and shots/prize-1366.png "Clai..." in the header at 1366x768 (next-goal 84 px wide). Wider at 1920 (386 px) so only below about 1500 px.
- Suggestion: let the pill shrink the gold and research counters first, or show an icon with a tooltip.
- Size: S
- Owner question: no

### AUD-C2 Prize panel hides the current item and stat changes behind the pinned buttons
- Severity: P2 (the comparison the player needs before Equip is cut off at 1366x768 and 1280x720)
- Category: ux
- Evidence: shots/prize-1366.png: "Current item" box is cut after its header; "Stat Changes" are not visible without scrolling the panel. Steps: early preset, auto-discard and auto-equip off, wait for a win.
- Suggestion: make the two item boxes side by side, or collapse the item art to a row so the stat summary fits.
- Size: M
- Owner question: no

### AUD-C3 Long monster names truncated in combat card and odds row
- Severity: P3
- Category: ui
- Evidence: shots/combat-late-1366.png "Frostbitten Manticore of..." (card) and "Frostbitten Manticore of Endura..." (encounter row); the full name is not available.
- Suggestion: allow two lines in the row, or a title tooltip.
- Size: S
- Owner question: no

### AUD-C4 Player stats panel cuts a line in half at the bottom
- Severity: P3
- Category: ui
- Evidence: shots/combat-late-1366.png and combat-early-1280.png: the inner scroll ends mid-line under "Mana"; no scroll cue. The Undo bar (early-1280) sits tight against the panel.
- Suggestion: fade edge or scrollbar always visible.
- Size: S
- Owner question: no

Also seen once: document scrollWidth 1412 > 1366 (and 1289 > 1280) on the late preset right after load; not reproduced in the later run (no element beyond the viewport). Noted, not filed.

## Part 3: Not covered
Death and recovery screen, skill bar use (empty at early preset; icons visible at late), wall advisor, boss banner, FX, floating text, live regions, reforge confirm and the post-reforge toast, 390x844 (gate), auto-discard prize case, hover issues (covered by w16 g-hover-focus).
