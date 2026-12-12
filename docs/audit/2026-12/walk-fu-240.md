# fu-240 walk: item tutorial and Reforge capped/locked states

Scripts: tmp/w58a.mjs (new game), tmp/w58b.mjs (Reforge states). Headless Chrome, dev server on port 4358, 1366x768 and 1920x1080 (Reforge only).

## 1. "You Got an Item!" tutorial (BROWSER.md item 4)
Steps: cleared localStorage, New Game slot 1, chose Warrior, clicked Next on each tutorial step.
- Welcome to Combat! at 1.0 s, Health & Mana at 1.3 s, "You Got an Item!" at 6.5 s (step 1 / 2, text "Items make you stronger. Click Equip ...", anchored to the prize card with Equip / Discard buttons).
- Shot: docs/audit/2026-12/shots/fu-240-item-tutorial-1366.png (.review.png looked at). Zero page errors.
- Verdict: OK. It appears on the first drop of a fresh save (the earlier "not seen" came from not choosing a class / the overlay needing the Next click).

## 2. Reforge button states (BROWSER.md item 5), level 420 late save, main-hand item mutated in memory
- Ready: weapon lvl 408 Rare, "Reforge -> Epic", class `ready`, 300x33 at the panel bottom; no overflow. Shot: fu-240-reforge-ready-{1366,1920}.png.
- Locked: weapon lvl 500 Epic, text "Reforge at level 500", title "Reach level 500 to reforge (80 to go)", class `locked`. Dashed, dulled, text fits at 1366. Shot: fu-240-reforge-locked-{1366,1920}.png. Verdict: OK.
- Capped: lvl 25 Mythic rank 2, text "Star cap reached (Mythic 2 stars)", title "Item level 25 allows at most 2 stars; equip a level 30+ weapon to reforge further", class `locked capped`. Text fits on one line at 1366. Clicking it opened no preview (no modal text). Shot: fu-240-reforge-capped-{1366,1920}.png (+ -clicked). Verdict: OK.
- Not opened: the 1920 .review.png copies (same layout values, no overflow reported at 300 px width).
- Note: my box probe returned 0x0 for locked/capped right after the mutation (re-render timing); the screenshots show the button visible, so no issue.

## Proposals
None (no bugs found). LOW: the capped label could say "Star cap reached" with the level hint only in the title; hint is hover-only, so it is invisible on touch. Fix: show "equip a level 30+ weapon" as a second line.
