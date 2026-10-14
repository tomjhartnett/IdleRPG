# W2-F polish handoff (branch lane/polish)

Built (CSS plus small header TS/HTML; verified by headless screenshots at 1400 and 400 wide):
1. Header nav: buttons were fixed 44px so label sat on icon. Now auto width (icon + label, nowrap); at <=1100px icon only (tooltip via title). Before: "Com[icon]Bestiary". After: clean.
2. Combat page at 1400: loot panel narrowed to 250px, right panel min-width 0, page height no longer fixed/clipped. Names 16px, 2-line clamp (boss plate 14px). Before: right column clipped. After: fits, scrollWidth 1392 of 1400.
3. Combat log now full width under player+monster portraits (max 180px, scrolls).
4. Reforge and Rebirth: full panel width, wraps, margin; no longer overhanging.
5. 400px: columns stack below 1100px with combat first (.rest order -1), stats then inventory; inventory slots flow in rows. Before scrollWidth 582; after 400 x 400.
6. Loot panel was only ever rendered by combat-page, so it is already combat-only; added "Loot waiting" badge on the Combat nav button when a reward is pending and page is not combat (header lootWaiting getter). Header currentPage now starts as 'home'.
7. Checked Bestiary, Journal, Sets, Research at 1400 and Bestiary/Journal at 400: no overlaps seen after layout fix. Relics not unlocked in test run, not checked. Not reviewed in detail: j/s/r/relic pages beyond a glance.

Issues:
- Clicking the tutorial "Skip All"/Shift+Esc during an early pending-loot state hung the headless page (the screenshot driver stalled after it). Not reproduced in a real browser; may be worth a look in tutorial-overlay/service (outside my paths). I removed the overlay element in screenshots instead.
- Badge text is tiny (10px) on the Combat button.

Files touched outside my paths: none.
Not done: Relics/Prestige/Smithing page screenshots; contrast review.
Test state: ng test 1203 of 1203 SUCCESS; ng build passes (only existing bundle budget warning).
