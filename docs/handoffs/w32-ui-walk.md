# w32 UI walk (fu-141, fu-138) at wave/w32 b062a78 (merged into w32/walk), slot-6, Chrome headless, 1366x768, 1920x1080, 1024x768 (item 1)

Shots: docs/audit/2026-12/shots/w32-<item>-<width>.png (+ .review.png). Script slot-6/tmp/w32walk/walk.mjs (gitignored). No source changes. Karma and the gate not run. Dev server stopped by pid. Log text measured by its visible part (line rect clipped to the log box).

## Verdicts
1. fu-141 log vs banners: PARTLY.
 - Gate alone, gate + level-up, level-up alone: WORKS at 1024, 1366, 1920. No visible log line and no player/enemy name under any banner. 1366 gate 882,122-1324,156; gate level-up banner 1060,157-1146,181 over nothing (log 1018,201-1188,389). 1920 gate 1159,122-1601,156, banner 1326,158-1434,190, log from 211.
 - Zone and boss at 1366: FAILS by a sliver. The banner is two lines (zone 1014,122-1192,172; boss 1032,123-1174,179) and the log box starts at y=165, so the top (newest) line (1018,165-1188,203) sits 7px (zone) to 14px (boss) under the banner; the top of its glyphs is clipped (shot w32-log-zone-1366). Names are clear (x 906-950 and 1214-1341, banner never reaches them). 1920 and 1024 zone/boss: clear.
 - Panel row vs item filter: never overlap. Gap combat container to filter area is 8px in all 18 cases (1366: 360 to 368 no gate, 398 to 406 with gate).
 - Filter height is the same with and without the gate: 112 (1366), 150 (1920), 44 (1024).
2. fu-138:
 - Relics step 1: PARTLY. 1366: tooltip 463,59-923,248, cards from 269, none covered. 1920: two runs differed; run 1 tooltip 627,59-1087,248 (touching card tops at 248, none covered), run 2 (the shot kept) 630,73-1090,262, covering the top 14px of cards 0-2 (cards 612,248-1116,450). The tooltip y varies between runs at 1920.
 - Relics step 2: WORKS. Arrow 657,477-689,505 (1366) and 676,456-708,484 (1920) on the first card (593,269-753,471 / 612,248-772,450); tooltip below the row (625,491-1085,680 / 644,470-1104,659); covered cards are lower rows only (4-6 / 7-9). Steps 3 and 4 spotlight the whole list, tooltip at the left, nothing covered.
 - Risk Policy tab + Space: WORKS. 1366 open: spotlight 869,497-1337,596 on .risk-section, tooltip 429,417-889,631. After Tab to Research Bank + Space the page switches, spotlight is hidden (gone), tooltip re-centres (453,277-913,491 at 1366; 730,433-1190,647 at 1920). Never left at the old place. The tutorial stays open on the new page with a centred card and no highlight.
 - Mouse click on a header tab (Research Bank at 452,9-542,53): WORKS. Backdrop blocks it; page, spotlight and tooltip unchanged at both widths.
3. Regression: PARTLY.
 - Skip link, no tutorial: WORKS. First Tab = "Skip to content" 8,8-138,48; Enter focuses MAIN#main-content (520,80-1350,752 at 1366; 520,80-1904,1064 at 1920).
 - Skip link with a tutorial open: first Tab lands on the tutorial's "Skip Tutorial" button (610,551-713,578 at 1366), not the skip link; Enter ends the tutorial and focus falls to BODY, then Tab goes to Combat. By focus-trap design but the skip link is unreachable first.
 - Header, research (no horizontal overflow), rebirth panel (403,46-963,722 at 1366; 680,145-1240,935 at 1920, "Not yet" / "Reforge"): WORKS. Shots taken.
 - Toast at 1024: toast 716,72-1016,190 covers the enemy name ("Venomous Timber Wolf the ..." 745,114-975,132), same as w31 (owner decision pending).
 - Console and page errors: none.
 - Smoothness with a tutorial open: frames steady (4 s: p50 18 ms, max 20-21 ms, 0 frames over 50 ms at both widths). But combat does not run: in 6 s with the tutorial open the log and monster HP showed 1 distinct state versus 7 without it. This is the CombatManagerService pause on tutorial start (by design, fast mode pause/resume); not a stutter.

## Critique (ranked)
1. Zone/boss banners at 1366 wrap to two lines and tuck over the newest log line's top 7-14px. Fix: keep the banner single-line (shorter text or white-space nowrap with ellipsis) or push the log box top to the banner bottom plus 4px while a banner shows.
2. Relics step 1 at 1920 can overlap the first card row by 14px (tooltip y varies 59 vs 73). Fix: place the step 1 tooltip with a fixed 24px gap below the tab and cap its bottom at the list top minus 8px, or choose placement 'bottom' with the same offset as step 2.
3. Skip-to-content link is unreachable first while a tutorial is open. Fix: make the tutorial overlay's first stop the page skip link, or add a visible "Skip to content" inside the trap.
4. After a page switch the tutorial stays on a centred card with no target. Fix: end the step (or show "Go back to Combat" with a button) when the target page is left.
5. Toast at 1024 covers the enemy name (carried from w31). Fix: compact toast or a rail below the enemy card.

Not done: the tutorial pause on combat was inferred from the logged states plus the code comment, not tested at 1024.
