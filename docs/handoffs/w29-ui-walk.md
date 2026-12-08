# w29 UI walk (fu-130, fu-131, fu-132) at fc597ad, slot-5, Chrome headless, 1366x768 and 1920x1080

Shots: docs/audit/2026-12/shots/w29-<item>-<1366|1920>.png (+ .review.png). Scripts in slot-5/tmp/w29walk (gitignored). No source changes.

## Verdicts
1. Skip link: PARTLY. Fresh reload of #/game/0, one Tab: "Skip to content" visible and focused (white on #1e40af, white 3px ring, box 8,8-138,48). Enter moves focus to main and the URL stays #/game/0, next Tab goes into the page (item list / first control), NOT back through the header: seen when no tutorial is active (skipAllTutorials first, both sizes). With a fresh-game tutorial running, Enter left focus on the skip link in 4 of 4 runs (2 sizes x 2 runs), and the next Tab went to the Combat header button (or the tutorial's Previous button), so the skip is defeated. Shots w29-skip-fresh-*, w29-skip-focus-*.
2. Toast (feature unlock, forced): WORKS. Box 528,642-828,760 (1366), 1508,920-1908,1068 (1920); zero page text under it; close X is a white square, dark glyph, clearly visible.
3. Relics tutorial s0-s1 (and s2 checked in fu-130): WORKS. Card never overlaps the spotlight; s1 card at left, 460px wide.
4. Research: WORKS. Disabled Upgrade is #f1f5f9 on #475569 (opacity 1), border #94a3b8; tutorial buttons all share one top y (one row) at 1366 and 1920.
5. Focus rings: WORKS for relic (16 tabs), path (2 tabs), set toggle: 3px white, offset 2px, at both sizes. `.option` ring NOT verified: 60 Tabs on the Prestige page never reached an `.option` (tabindex=0 div; likely tier options are further than 60 tabs or the page needs a chosen path). Relic hover: at 1920 lifts 3px, bg #2f3b4c (WORKS); at 1366 the hover step timed out (element not hoverable at that scroll position, probably the tutorial/spotlight layer or off-screen; fu-130 probed hover at both sizes), so 1366 hover is unverified.
6. fu-131 gate + level-up: WORKS. 1366: gate 882,122-1324,156, fx 1050,160-1156,190; 1920: gate 1159,122-1601,156, fx 1312,160-1448,200; no overlap, fx opacity 1.
7. fu-132 rebirth preview (available): WORKS. Buttons "Not yet","Reforge"; Tab cycles Reforge, Not yet, Reforge...; Shift+Tab cycles back; never leaves the panel.
8. Console/page errors: none across all runs (both sizes).

## Critique (ranked)
1. Skip link loses to the tutorial: with a tutorial active, Enter on the link does not move focus. Fix: when a tutorial is active, have skipToMain also focus main after the tutorial's focus management (or have the tutorial not re-take focus on keyboard focus changes elsewhere); add a spec with a tutorial active.
2. The tutorial's initial focus order puts the first Tab on the Combat header button, so keyboard users never see the skip link on a fresh game. Fix: tutorial overlay should leave focus alone until the first Tab, or place its controls after the skip link in tab order.
3. Relics tutorial s1 spotlights the whole relic grid plus the rest of the page (536,80-1326,768), which dims little and points at nothing in particular. Fix: spotlight the slot bar / first relic card for "Equip a Relic".
4. Toast at 1366 sits at the bottom of the middle column over the empty area; fine now, but it is fixed at left 528px and would hit text if that column fills. Fix: anchor it to the column element, not a pixel offset.
5. Disabled Upgrade buttons are readable but look as strong as enabled ones (same weight). Fix: add a lock icon or "Need N credits" label rather than relying on color.
6. `.option` (prestige tier choices) is far down the tab order. Fix: confirm with a tab-order probe and consider a skip-to-options or per-tier roving tabindex.

Not done: `.option` ring check, 1366 relic hover. Karma and the gate not run.
