# Browser walk (fu-106), 2026-12

Status: items 1-10 recorded. Headless Chromium (chrome-headless-shell, --mute-audio), dev server on :4300, fresh save slot 1 (Warrior), 1366x768 unless noted. Shots in docs/audit/2026-12/shots/. Console errors during every walk: none. Items 3 and 6 were checked on a save with no skills equipped (see "Not done").

## Item 1: #3 coverage run (TEST-1, TEST-11)
- Row: coverage run disconnects; gate time unmeasured.
- What was done: fu-101 ran `npm run test:coverage`.
- Saw: completed with no disconnect in 396 s; 1483 passed, 47 skipped; coverage statements 85.12, branches 74.35, functions 82.72, lines 87.49.
- Verdict: fixed. Screenshot: none (not a browser item).

## Item 2: #39 PERF-2 main-thread busy
- Did: no DevTools trace (not practical headless); CDP `Performance.getMetrics` sampled for 15 s at 1x then 5x on the combat screen, early game (level ~25 wall).
- Saw: 1x: task time 12.3% of wall (script 2.9%, layout 1.2%), DOM nodes 816 to 927, JS heap 12.3 to 12.8 MB. 5x: task 42.9% (script 7.2%, layout 5.4%), nodes 904 to 1469 in 15 s, heap 13.6 to 13.9 MB.
- Verdict: partly. 1x is well under the old 24-40%; 5x is still at the old top end, and node count grows by about 560 in 15 s at 5x (check it plateaus; a longer sample is needed). Shot: none.

## Item 3: #41 CMB-2, #107 CMB-8
- Did: combat at 1366x768 for 10 s sampling the floating-text elements against `.monster-name` every 100 ms (263 text samples).
- Saw: floating numbers never overlapped the monster name (0 of 263). Skill bar had zero width on this save (no skills equipped), so clipping was not testable; the empty skill slot is clipped by its own `.skill-slot` (overflow hidden) with no clipping by ancestors.
- Verdict: #107 fixed. #41 open (not decided: needs 3+ skills equipped). Shot: docs/audit/2026-12/shots/combat-1366.png.

## Item 4: #51 JRN-4
- Did: new game, slot 1, no input except clicking Next for 50 s at 2x.
- Saw: "Welcome to Combat!" at 1.6 s, "Health & Mana" at 2.7 s, "Risk Policy" at 9.3 s, "Bestiary" tutorial at 29.9 s. A "You Got an Item!" tutorial did not appear in the window, though items dropped (loot feed showed drops).
- Verdict: partly. Welcome fixed; "You Got an Item!" not seen (may be retired or only fires on a manual prize). Shot: docs/audit/2026-12/shots/i51-a1.png.

## Item 5: #52 JRN-5, JRN-13
- Did: read the Reforge button.
- Saw: ready state: label "Reforge -> Uncommon", title "Reforge your weapon to Uncommon and restart the run", class `reforge-button ready`, shown in the left stats column. Capped and locked states and the record line after a reforge were not exercised.
- Verdict: partly. Shot: docs/audit/2026-12/shots/i124-sets.png (button visible bottom left).

## Item 6: #53 JRN-11
- Did: combat screen at level 25 (boss gate) at 1366x768.
- Saw: nothing clipped by the page (doc height equals viewport 768). But overlays collide: the boss-gate banner sits over the top of the log and monster name; the "Stuck on level 25?" advisor covers the Risk policy panel; a "NEW FEATURE UNLOCKED" toast covers the enemy-level row and odds chip.
- Verdict: partly (crowded, with overlap). Shot: docs/audit/2026-12/shots/i141-items.png.

## Item 7: #84 RWD-5
- Did: auto-equip upgrades off, waited for a prize, clicked Equip, compared before/after.
- Saw: the feed row changed from Waiting to Equipped and the pending "Drop: ... pending" notice stayed in a live region; skill points unchanged (25, Equip does not give any); no toast and no flashing element. A discard-for-skill was not exercised.
- Verdict: partly (row updates, no slot flash or toast). Shots: i84-prize.png and i84-after-equip.png in the shots folder (not opened).

## Item 8: #109 SHELL-7
- Did: sampled header buttons every 100 ms for the `flash` class while levelling at 5x to level 25.
- Saw: Relics unlocked at 19.7 s but its `flash` class was never seen (also none for Sets or Bestiary); only a toast, "NEW FEATURE UNLOCKED". CSS (header css:119-120) is 1.5 s x 3 = 4.5 s when it does flash.
- Verdict: still open (no nav flash seen on unlock; the toast does the job). Shot: docs/audit/2026-12/shots/i109-header.png (not opened).

## Item 9: #124 SETS-10
- Did: Sets page at 1366x768.
- Saw: "How it works" is collapsed by default; each set card shows a row of 6 empty boxes at top right plus "Collected 0 / 6", "Equipped 0 / 6", "Next: 2-piece: +50 Strength". Token shortfall line "Need 15 tokens, have 0 (15 more)" is red and visible. The dashed missing tile and rarity frame were not visible on the collapsed cards.
- Verdict: partly (help is hidden until expanded; cards match the bonus-tier words). Shot: docs/audit/2026-12/shots/i124-sets.png.

## Item 10: #141 ART-5
- Did: item grid of a level 25 save (equipped slots).
- Saw: icons are distinct per slot; rarity shows as border colour plus a corner glyph (diamond, circle, triangle, star, bracket), so it is readable without colour. Repeats: two grey-bordered items share a glyph, which is fine.
- Verdict: fixed for glyph legibility; icon repetition not judged beyond this save. Shot: docs/audit/2026-12/shots/i141-items.png.

## Not done
Skill bar with 3+ skills equipped (item 3 clipping), reforge capped state, discard feedback, You Got an Item. A final run was blocked by a guard refusal (see handoff).
